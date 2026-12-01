/* Dầu khí · Tài chính ngành › 02 Doanh nghiệp niêm yết (01/12/2026, người dùng chốt ba mục đích của tab Tài chính ngành):
   01 cộng gộp theo khâu / cả ngành (oil-finance.js) · 02 so sánh TỪNG DOANH NGHIỆP với nhau bằng bộ chỉ tiêu đặc trưng của ngành
   (tiền ròng, ROE, biên, tồn kho, khách trả trước…; KHÔNG có định giá) · 03 chỉ định giá (peer-valuation.js).
   Khối này thay bảng "So sánh tài chính & định giá" (financial-comparison.js, 6 mã Stock Analysis) và khối "Đối đầu" (30/11, bị lặp).
   Số từ window.OIL_FIN qua IndustryFin: TTM cho số phát sinh, cuối quý cho số dư, mẫu số bình quân đầu–cuối 4 quý cho ROE, ROCE.
   01/12/2026 (người dùng: không muốn bảng, muốn chart): mỗi chỉ tiêu một chart, 2 chart mỗi hàng. Mặc định "Xếp hạng" = cột ngang theo khâu
   (cột = số mới nhất, vạch đen = trung vị 5 năm của chính mã, tốt nhất trong khâu tô đậm); "Xu hướng" = đường theo quý có nút 1N/3N/5N/Toàn bộ. Không ô diễn giải.
   02/12/2026 (người dùng: "customize theo khâu, không một bộ chung cho 12 mã"): MA TRẬN chỉ tiêu theo khâu — mục "Lõi chung" 5 chỉ tiêu cho mọi mã,
   rồi mỗi khâu một mục 4–5 chỉ tiêu riêng chỉ vẽ mã của khâu đó (c.g = danh sách khâu). Khâu chỉ có 1 mã (lọc dầu) mặc định xem "Xu hướng". */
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
// g: 'all' = lõi chung cho mọi mã; hoặc danh sách khâu (D.groups id) dùng chỉ tiêu này.
const C = [
  // Lõi chung
  {k: 'roe', g: 'all', t: 'ROE', u: '%', num: ['npat_parent'], den: ['equity'], mode: 'ttm', avg: true, scale: 100, dir: 'up'},
  {k: 'ebitdam', g: 'all', t: 'Biên EBITDA', u: '%', num: ['ebitda'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  {k: 'nde', g: 'all', t: 'Tiền ròng / vốn chủ', u: '%', num: ['net_debt'], den: ['equity'], mode: 'q', scale: -100, dir: 'up', note: 'tiền + đầu tư ngắn hạn − nợ vay; âm = nợ ròng'},
  {k: 'cfonp', g: 'all', t: 'CFO / LNST', u: 'lần', num: ['cfo'], den: ['npat'], mode: 'ttm', scale: 1, dir: 'up', d: 2, note: 'lợi nhuận chuyển thành tiền đến đâu, 4 quý'},
  {k: 'div', g: 'all', t: 'Cổ tức tiền / LNST', u: '%', num: ['dividends'], den: ['npat'], mode: 'ttm', scale: 100, dir: 'up', note: 'cổ tức đã trả 4 quý ÷ LNST 4 quý'},
  // Dịch vụ thượng nguồn (PVS, PVD, PVB): tiền khách ứng trên backlog, cường độ tài sản, lãi liên doanh FSO/FPSO, lãi tiền gửi
  {k: 'adv', g: ['upstream'], t: 'Khách trả trước / DT', u: '%', num: ['adv_customers'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up', stockNum: true, note: 'người mua trả tiền trước cuối quý ÷ doanh thu 4 quý (tiền đã nhận trên backlog)'},
  {k: 'darev', g: ['upstream', 'shipping'], t: 'Khấu hao / DT', u: '%', num: ['da'], den: ['revenue'], mode: 'ttm', scale: 100, dir: null, note: 'cường độ tài sản: giàn, tàu, kho nổi'},
  {k: 'assoc', g: ['upstream'], t: 'Lãi liên doanh / LNTT', u: '%', num: ['assoc'], den: ['pbt'], mode: 'ttm', scale: 100, dir: null, note: 'FSO/FPSO của PVS nằm ở liên doanh, không vào doanh thu'},
  {k: 'finpbt', g: ['upstream', 'gas'], t: 'Thu nhập tài chính / LNTT', u: '%', num: ['fin_income'], den: ['pbt'], mode: 'ttm', scale: 100, dir: null, note: 'lãi tiền gửi, chênh lệch tỷ giá ÷ LNTT 4 quý'},
  {k: 'dso', g: ['upstream', 'gas', 'other'], t: 'Ngày phải thu', u: 'ngày', num: ['receivables'], den: ['revenue'], mode: 'ttm', scale: 365, dir: 'down', stockNum: true, d: 0},
  // Khí (GAS, CNG): biên theo công thức giá, vòng quay phải thu (điện, đạm), chu kỳ đầu tư LNG
  {k: 'gm', g: ['gas', 'refining', 'distribution', 'other'], t: 'Biên gộp', u: '%', num: ['gross'], den: ['revenue'], mode: 'ttm', scale: 100, dir: 'up'},
  {k: 'capexda', g: ['gas', 'shipping'], t: 'CAPEX / khấu hao', u: 'lần', num: ['capex'], den: ['da'], mode: 'ttm', scale: 1, dir: null, d: 2, note: '> 1 đang mở rộng (kho LNG, tàu mới), < 1 đang thu hoạch'},
  // Vận tải (PVT, PVP): đòn bẩy trên EBITDA, tuổi đội tàu theo sổ sách, lãi bán tàu
  {k: 'ndebitda', g: ['shipping'], t: 'Nợ vay ròng / EBITDA', u: 'lần', num: ['net_debt'], den: ['ebitda'], mode: 'ttm', scale: 1, dir: 'down', stockNum: true, d: 2, note: 'âm = tiền ròng'},
  {k: 'dep', g: ['shipping'], t: 'Đã khấu hao', u: '%', num: ['ppe_accdep'], den: ['ppe_gross'], mode: 'q', scale: 100, dir: null, d: 0, note: 'hao mòn lũy kế ÷ nguyên giá TSCĐ hữu hình; càng cao đội tàu càng cũ theo sổ sách'},
  {k: 'other', g: ['shipping'], t: 'LN khác / LNTT', u: '%', num: ['other'], den: ['pbt'], mode: 'ttm', scale: 100, dir: null, note: 'gồm lãi thanh lý tàu cũ, không lặp lại'},
  // Lọc dầu (BSR), phân phối (PLX, OIL): tồn kho là biến quyết định lợi nhuận quý khi giá dầu đổi chiều; vốn chiếm dụng từ người bán
  {k: 'dio', g: ['refining', 'distribution'], t: 'Ngày tồn kho', u: 'ngày', num: ['inventory'], den: ['cogs'], mode: 'ttm', scale: 365, dir: 'down', stockNum: true, d: 0},
  {k: 'payinv', g: ['refining'], t: 'Phải trả người bán / tồn kho', u: '%', num: ['payables'], den: ['inventory'], mode: 'q', scale: 100, dir: null, d: 0, note: 'dầu thô mua chịu so với hàng đang giữ'},
  {k: 'paycash', g: ['distribution'], t: 'Phải trả người bán / tiền', u: 'lần', num: ['payables'], den: ['cash_all'], mode: 'q', scale: 1, dir: null, d: 2, note: 'tiền đang giữ phần lớn là tiền chiếm dụng khi tỷ lệ cao'},
  {k: 'roce', g: ['refining', 'distribution', 'other'], t: 'ROCE', u: '%', num: ['pbt', 'interest'], den: ['equity', 'debt'], mode: 'ttm', avg: true, scale: 100, dir: 'up', note: '(LNTT + lãi vay) ÷ (vốn chủ + nợ vay) bình quân'},
  // Hóa dầu & thương mại (PLC, PET): biên mỏng, vốn lưu động vay ngắn hạn
  {k: 'stcash', g: ['other'], t: 'Nợ vay ngắn hạn / tiền', u: 'lần', num: ['st_debt'], den: ['cash_all'], mode: 'q', scale: 1, dir: 'down', d: 2, note: 'trên 1 lần = tiền không đủ trả nợ vay đến hạn'},
];

function build(host) {
  // 02/12/2026 (người dùng): 02 so sánh từng DN qua chuỗi dài bằng chart "Xu hướng tài chính theo kỳ" (app/company-trend.js, ma trận XMATRIX.OIL_FIN);
  // lưới 12 chart xếp hạng ở đây tắt để không lặp. Bật lại: window.OIL_LISTED_RANK = true trước khi nạp.
  if (!window.OIL_LISTED_RANK) { grabManual(host, null); return; }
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
  card.innerHTML = `<div class="chart-title">So sánh 12 doanh nghiệp: lõi chung + chỉ tiêu riêng từng khâu</div>
    <div class="chart-sub">Mỗi chỉ tiêu một chart: cột = 4 quý đến ${qL(P[n - 1])} (số dư: cuối quý), vạch đen = trung vị ${HIST / 4} năm của chính mã, màu theo khâu, tốt nhất trong khâu tô đậm · "Xu hướng" = đường theo quý. Định giá ở sub-tab 03.</div>
    <div class="ol2-ctl"><span>Khâu</span></div>
    <div class="ol2-grid"></div>
    <div class="pw-src">Nguồn: <a href="${esc(D.url || 'https://api-finfo.vndirect.com.vn/v4/financial_statements')}" target="_blank" rel="noopener">BCTC hợp nhất quý (VNDirect finfo)</a>, cùng bộ số với sub-tab 01 (dựng ${esc((D.built_at || '').slice(0, 10))}). ROE, ROCE dùng mẫu số bình quân đầu–cuối 4 quý; chưa loại giao dịch mẹ – con (GAS – CNG, PVT – PVP, PLX – PLC). Thiếu số kỳ đó thì không vẽ.</div>`;
  const ctl = card.querySelector('.ol2-ctl'), grid = card.querySelector('.ol2-grid');
  const S = {g: 'all', view: {}, span: {}};
  [['all', 'Tất cả'], ...D.groups.map(g => [g.id, g.label])].forEach(([k, t]) => { const b = el('button', 'tabbtn', t); b.type = 'button'; b.dataset.g = k; b.addEventListener('click', () => { S.g = k; draw(); }); ctl.append(b); });
  const GCOL = Object.fromEntries(D.groups.map(g => [g.id, g.color]));
  const SPANS = [['1N', 4], ['3N', 12], ['5N', 20], ['all', 'Toàn bộ']];

  const tickersOf = gid => E.tickers.filter(t => groupOf[t] === gid);
  const cardFor = (c, ts) => { const v = S.view[c.k] || (ts.length < 2 ? 'trend' : 'rank'), box = el('div', 'ol2-card'); box.dataset.k = c.k;
    box.innerHTML = `<div class="ol2-h"><div><b>${esc(c.t)}</b><small>${esc(c.u)}${c.note ? ' · ' + esc(c.note) : ''}</small></div>
      <div class="ol2-seg" role="group"><button type="button" data-v="rank" aria-pressed="${v === 'rank'}">Xếp hạng</button><button type="button" data-v="trend" aria-pressed="${v === 'trend'}">Xu hướng</button></div></div>
      ${v === 'trend' ? `<div class="ol2-span">${SPANS.map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${(S.span[c.k] || '5N') === k}">${typeof t === 'number' ? k : t}</button>`).join('')}</div>` : ''}
      <div class="ol2-svg"></div><div class="ol2-legend"></div>`;
    box.querySelectorAll('.ol2-seg button').forEach(b => b.addEventListener('click', () => { S.view[c.k] = b.dataset.v; draw(); }));
    box.querySelectorAll('.ol2-span button').forEach(b => b.addEventListener('click', () => { S.span[c.k] = b.dataset.s; draw(); }));
    (v === 'trend' ? trend : rank)(c, box, ts); return box; };
  const section = (title, sub, cs, ts) => { if (!cs.length || !ts.length) return; const h = el('div', 'ol2-sec', `<b>${esc(title)}</b><span>${esc(sub)}</span>`), g = el('div', 'ol2-grid'); cs.forEach(c => g.append(cardFor(c, ts))); grid.append(h, g); };
  function draw() {
    ctl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === S.g)));
    grid.replaceChildren();
    const core = C.filter(c => c.g === 'all'), gs = D.groups.filter(g => S.g === 'all' || g.id === S.g);
    section('Lõi chung', S.g === 'all' ? `${E.tickers.length} mã, mọi khâu` : `${tickersOf(S.g).join(', ')}`, core, S.g === 'all' ? E.tickers : tickersOf(S.g));
    gs.forEach(g => section(g.label, tickersOf(g.id).join(', ') + ' · chỉ tiêu riêng của khâu', C.filter(c => Array.isArray(c.g) && c.g.includes(g.id)), tickersOf(g.id)));
  }
  // Xếp hạng: cột ngang theo khâu, cột = số mới nhất, vạch đen = trung vị 5N; mã tốt nhất trong khâu (theo chiều cột) tô đậm.
  function rank(c, box, ts) {
    const rows = ts.map(t => ({t, g: groupOf[t], v: latest(c, t), m: median(c, t)})).filter(r => fin(r.v));
    if (!rows.length) { box.querySelector('.ol2-svg').innerHTML = '<p class="data-gap">Chưa có số.</p>'; return; }
    const best = new Set(); if (c.dir) D.groups.forEach(g => { const rs = rows.filter(r => r.g === g.id); if (rs.length >= 2) best.add(rs.reduce((a, b) => (c.dir === 'up' ? b.v > a.v : b.v < a.v) ? b : a).t); });
    const all = rows.flatMap(r => [r.v, r.m]).filter(fin); let lo = Math.min(0, ...all), hi = Math.max(0, ...all); if (hi === lo) hi = lo + 1; const pad = (hi - lo) * .14; hi += pad; if (lo < 0) lo -= pad;
    const W = 480, RH = 22, ml = 52, mr = 46, mt = 6, H = mt + rows.length * RH + D.groups.filter(g => rows.some(r => r.g === g.id)).length * 10 + 6, X = v => ml + (v - lo) / (hi - lo) * (W - ml - mr);
    let y = mt, out = '';
    D.groups.forEach(g => { const rs = rows.filter(r => r.g === g.id); if (!rs.length) return; y += 10;
      rs.forEach(r => { const x0 = X(0), x1 = X(r.v), top = best.has(r.t);
        out += `<g><text x="${ml - 6}" y="${y + RH / 2 + 4}" text-anchor="end" class="ol2-lab${top ? ' top' : ''}">${r.t}</text>
          <rect x="${Math.min(x0, x1).toFixed(1)}" y="${y + 4}" width="${Math.abs(x1 - x0).toFixed(1)}" height="${RH - 8}" fill="${GCOL[r.g]}" fill-opacity="${top ? 1 : .45}" rx="2"><title>${r.t}: ${nf(r.v, c.d ?? 1)} ${c.u} · trung vị 5N ${nf(r.m, c.d ?? 1)}</title></rect>
          ${fin(r.m) ? `<line x1="${X(r.m).toFixed(1)}" x2="${X(r.m).toFixed(1)}" y1="${y + 2}" y2="${y + RH - 2}" stroke="#1B2340" stroke-width="2"/>` : ''}
          <text x="${(r.v >= 0 ? x1 + 4 : x1 - 4).toFixed(1)}" y="${y + RH / 2 + 4}" text-anchor="${r.v >= 0 ? 'start' : 'end'}" class="ol2-val">${nf(r.v, c.d ?? 1)}</text></g>`; y += RH; }); });
    box.querySelector('.ol2-svg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.t)}"><line x1="${X(0).toFixed(1)}" x2="${X(0).toFixed(1)}" y1="0" y2="${H}" stroke="#9aa3bd"/>${out}</svg>`;
    box.querySelector('.ol2-legend').innerHTML = D.groups.filter(g => rows.some(r => r.g === g.id)).map(g => `<span><i style="background:${g.color}"></i>${esc(g.label)}</span>`).join('') + '<span><i class="ol2-med"></i>trung vị 5 năm</span>';
  }
  function trend(c, box, ts) {
    const sp = SPANS.find(x => x[0] === (S.span[c.k] || '5N')), from = typeof sp[1] === 'number' ? Math.max(0, n - sp[1]) : 0, L = P.slice(from), ss = ts.map(t => series(c, t).slice(from));
    const all = ss.flat().filter(fin); if (!all.length) { box.querySelector('.ol2-svg').innerHTML = '<p class="data-gap">Chưa có số.</p>'; return; }
    // Trục Y bỏ 3% hai đầu để một quý bất thường (vd. biên gộp âm sâu) không ép phẳng mọi đường; điểm ngoài khung bị cắt (clip).
    const q = (a, p) => { const b = a.slice().sort((x, y) => x - y), i = (b.length - 1) * p; return b[Math.floor(i)] + (b[Math.ceil(i)] - b[Math.floor(i)]) * (i - Math.floor(i)); };
    let lo = Math.min(0, q(all, .03)), hi = Math.max(0, q(all, .97)); if (hi === lo) { hi += 1; lo -= 1; } const pad = (hi - lo) * .08; lo -= pad; hi += pad;
    const W = 480, H = 230, ml = 48, mr = 26, mt = 10, mb = 24, X = i => ml + i / Math.max(1, L.length - 1) * (W - ml - mr), Y = v => mt + (hi - v) / (hi - lo) * (H - mt - mb);
    const step = (() => { const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), m = raw / mag; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * mag; })();
    const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
    const every = L.length > 24 ? 8 : 4;
    const lines = ss.map((s, j) => { let d = '', open = false; s.forEach((v, i) => { if (!fin(v)) { open = false; return; } d += (open ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); open = true; });
      return `<path d="${d}" fill="none" stroke="${colorOf[ts[j]]}" stroke-width="2" stroke-linejoin="round"/>${s.map((v, i) => fin(v) ? `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.2" fill="${colorOf[ts[j]]}"><title>${ts[j]} ${qL(L[i])}: ${nf(v, c.d ?? 1)} ${c.u}</title></circle>` : '').join('')}`; }).join('');
    const cid = 'ol2c' + c.k + Math.random().toString(36).slice(2, 6);
    box.querySelector('.ol2-svg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.t)}"><defs><clipPath id="${cid}"><rect x="0" y="0" width="${W}" height="${H - mb + 2}"/></clipPath></defs>
      ${ticks.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${Math.abs(v) < 1e-9 ? '#9aa3bd' : '#eef0f6'}"/><text x="${ml - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="ol2-ax">${nf(Math.abs(v) < 1e-9 ? 0 : v, step < 1 ? 1 : 0)}</text>`).join('')}
      ${L.map((p, i) => (L.length - 1 - i) % every === 0 ? `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="ol2-ax">${qL(p)}</text>` : '').join('')}
      <g clip-path="url(#${cid})">${lines}</g></svg>`;
    box.querySelector('.ol2-legend').innerHTML = ts.map(t => `<span><i style="background:${colorOf[t]}"></i>${t}</span>`).join('');
  }
  host.prepend(card); draw(); grabManual(host, card);
}
// Bảng "Số vận hành" (OIL_MANUAL) do peer-valuation.js dựng trong sub-tab 03: số vận hành thuộc so sánh doanh nghiệp, không thuộc định giá → dời sang 02,
// đặt sau chart xu hướng (hoặc sau lưới xếp hạng nếu bật).
function grabManual(host, after) {
  const grab = () => { const m = document.querySelector('#of-mt14-valuation .pv-manual, .pv-manual'); if (m && !host.contains(m)) { m.classList.add('of-wide'); const anchor = after || host.querySelector('.company-trend'); anchor && host.contains(anchor) ? anchor.after(m) : host.append(m); } };
  grab(); new MutationObserver(grab).observe(document.body, {childList: true, subtree: true});
}
const css = `.ol2-ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0 12px}.ol2-ctl>span{font:600 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#64748B;margin-right:4px}
.ol2 .tabbtn{font-size:12.5px;padding:5px 10px}.ol2 .tabbtn[aria-pressed=true]{background:#1D2678;color:#fff;border-color:#1D2678}
.ol2-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}@media(max-width:900px){.ol2-grid{grid-template-columns:1fr}}
.ol2>.ol2-grid{display:block}.ol2-sec{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:18px 0 8px;padding-top:12px;border-top:1px solid #e3e7f2}.ol2-sec:first-child{margin-top:4px;padding-top:0;border-top:0}.ol2-sec b{font:700 14px Inter,sans-serif;color:#1D2678}.ol2-sec span{font-size:12px;color:#7a8399}
html[data-theme=dark] .ol2-sec{border-color:#2c3670}html[data-theme=dark] .ol2-sec b{color:#dfe6f7}
.ol2-card{border:1px solid #e3e7f2;border-radius:12px;padding:12px 12px 8px;min-width:0}.ol2-h{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;margin-bottom:6px}
.ol2-h b{font:600 13.5px Inter,sans-serif;color:#243878}.ol2-h small{display:block;color:#7a8399;font-size:11px;line-height:1.35}
.ol2-seg,.ol2-span{display:flex;gap:4px;flex-shrink:0}.ol2-seg button,.ol2-span button{border:1px solid #d6dbe8;background:#fff;color:#3b4256;border-radius:999px;padding:3px 9px;font:600 11.5px Inter,sans-serif;cursor:pointer}
.ol2-seg button[aria-pressed=true],.ol2-span button[aria-pressed=true]{background:#1D2678;color:#fff;border-color:#1D2678}.ol2-span{margin:0 0 6px}
.ol2-svg svg{width:100%;height:auto;display:block}.ol2-ax{font:11px Inter,sans-serif;fill:#7a8399}.ol2-lab{font:600 12px Inter,sans-serif;fill:#5a6682}.ol2-lab.top{fill:#1D2678}.ol2-val{font:600 11px Inter,sans-serif;fill:#1B2340}
.ol2-legend{display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;margin-top:6px;color:#5a6682}.ol2-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}.ol2-legend i.ol2-med{width:2px;height:12px;background:#1B2340;vertical-align:-2px}
html[data-theme=dark] .ol2-card{border-color:#2c3670}html[data-theme=dark] .ol2-seg button,html[data-theme=dark] .ol2-span button{background:#131a3d;color:#dfe6f7;border-color:#2c3670}html[data-theme=dark] .ol2-lab,html[data-theme=dark] .ol2-val{fill:#dfe6f7}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
function mount() { const host = document.querySelector('#of-mt14-listed .of-body'); if (host) build(host); }
window.addEventListener('oil:frame', mount);
if (document.querySelector('#of-mt14-listed .of-body')) mount();
})();
