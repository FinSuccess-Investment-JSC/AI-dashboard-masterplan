/* Bia · Tổng quan ngành › Mô hình kinh doanh dạng trực quan (02/12/2026), thay bảng chữ bia-05 (chBeerModels).
   bia-o1: cơ cấu chi phí trên 100 đồng doanh thu từng mã (giá vốn, bán hàng, quản lý, lãi hoạt động cốt lõi; điểm LNST).
   bia-o2: cầu nối doanh thu → lợi nhuận sau thuế của một mã (bấm chọn).
   Số đọc window.BEER_FIN (data/beer-financials.js, BCTC hợp nhất quý) — không nhập tay. Chạy lúc nạp (trước pkg-frame.js):
   tạo thẻ ẩn, đổi take của câu hỏi rf-q-model trong PKG.tree.mt1. Sua/app/dairy-overview.js dùng cùng động cơ (dưới ENGINE), khác khối CFG. */
(() => {
'use strict';
/* ==== CFG ==== */
const CFG = {
  pkg: 'beer', pre: 'bia', cid: 'chBO', fin: 'BEER_FIN', first: 'SAB',
  rows: ['SAB', 'BHN', 'SMB', 'BSQ', 'BSL', 'WSB', 'BSP', 'BSH', 'SBL', 'HAD', 'THB', 'HAT'],
  tree(P, build) {
    const m = P.tree.mt1.subs.find(s => s.k === 'model'); if (!m) return;
    m.items = [{q: 'Mỗi 100 đồng doanh thu của doanh nghiệp bia đi vào đâu?', id: 'rf-q-model', meta: 'đồng trên 100 đồng doanh thu thuần · BCTC hợp nhất từng mã · bấm một mã để xem cầu nối tới lợi nhuận sau thuế', main: ['bia-o1'], sup: ['bia-o2'], build}];
    (P.wide = P.wide || []).push('bia-o1');
  },
};
/* ==== ENGINE ==== */
const P = window.PKG; if (!P?.tree?.mt1 || document.body?.dataset.pkg !== CFG.pkg) return;
const $ = id => document.getElementById(id);
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const C = {navy: '#2938A8', teal: '#59C5C8', plum: '#861C52', gold: '#c29100', grey: '#6b7686', red: '#d1583f', green: '#27af95', dark: '#3D4352'};
const F = () => window[CFG.fin];
const id = n => CFG.cid + n, blk = n => CFG.pre + '-o' + n;

function card(n, title, sub) {
  const c = make('div', 'card bso-card'); c.dataset.blockId = blk(n); c.dataset.updateKind = 'periodic'; c.dataset.cadence = 'quarterly'; c.dataset.refreshStatus = 'snapshot';
  c.innerHTML = `<div class="chart-title">${esc(title)}</div><div class="chart-sub">${esc(sub)}</div><div id="${id(n)}" class="bso-host"></div>`;
  return c;
}
const holder = make('div', 'bso-holder'); holder.hidden = true;
holder.append(card(1, 'Cơ cấu chi phí trên 100 đồng doanh thu (đồng)', 'BCTC hợp nhất từng mã · lãi hoạt động cốt lõi = doanh thu − giá vốn − chi phí bán hàng, quản lý'),
  card(2, 'Từ doanh thu tới lợi nhuận sau thuế (đồng / 100 đồng doanh thu)', 'cầu nối một mã · bấm mã ở chart trên hoặc nút bên dưới'));
document.body.append(holder);

function foot(n, src, method, insightText, table) {
  const c = $(id(n))?.closest('.card'); if (!c) return;
  c.querySelectorAll(':scope > .bso-foot').forEach(x => x.remove());
  if (table) { const d = make('details', 'dtable bso-foot'); d.innerHTML = `<summary>Chi tiết dữ liệu</summary><div class="tablewrap"><table><thead><tr>${table[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${table[1].map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; c.append(d); }
  if (method) c.append(make('div', 'source-note method-note bso-foot', esc(method)));
  if (insightText) { const i = make('div', 'chart-insight bso-foot'); i.dataset.inputOwner = 'ai'; i.innerHTML = '<b>Cách hiểu trong bối cảnh ngành · AI:</b> '; i.append(insightText); c.append(i); }
  const s = make('div', 'pw-src bso-foot'); s.textContent = 'Nguồn: ' + src; c.append(s);
  c.dataset.refreshStatus = 'loaded';
}
// SVG vẽ theo bề rộng thật; vẽ lại khi khung đổi cỡ (tab ẩn lúc dựng có bề rộng 0).
const LIVE = {};
function live(n, draw) {
  const host = $(id(n)); if (!host) return;
  const first = !LIVE[n]; LIVE[n] = {draw, w0: -1};
  const go = force => { const L = LIVE[n], w = Math.round(host.clientWidth); if (!force && (!w || Math.abs(w - L.w0) < 8)) return; L.w0 = w; L.draw(Math.max(300, Math.min(w || 720, 1100))); };
  go(true); if (first && 'ResizeObserver' in window) new ResizeObserver(() => go(false)).observe(host);
}
function chips(host, items, on, pick) {
  let bar = host.previousElementSibling; if (!bar?.classList.contains('bso-ctl')) { bar = make('div', 'rf-ctl bso-ctl'); host.before(bar); }
  bar.innerHTML = items.map(([k, l]) => `<button type="button" class="rf-tog${k === on ? ' on' : ''}" data-k="${esc(k)}">${esc(l)}</button>`).join('');
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; [...bar.children].forEach(x => x.classList.toggle('on', x === b)); pick(b.dataset.k); };
}

/* ---------- Số tài chính ---------- */
const coOf = t => F()?.companies?.find(c => c.ticker === t);
const grpOf = g => F()?.groups?.find(x => x.id === g);
function periods() {
  const ps = F()?.periods || [], last = ps.at(-1); if (!last) return null;
  const ly = last.slice(0, 4), nq = Number(last.slice(-1)), fy = String(nq === 4 ? Number(ly) : Number(ly) - 1);
  const fyQ = ['Q1', 'Q2', 'Q3', 'Q4'].map(q => fy + q).filter(p => ps.includes(p));
  return {fy, fyQ, ytd: nq === 4 ? null : {label: nq * 3 + 'T/' + ly, q: ps.filter(p => p.startsWith(ly))}};
}
function sum(t, k, qs) { const r = F()?.data?.[t]; if (!r?.[k]) return null; const ps = F().periods; let s = 0; for (const q of qs) { const v = r[k][ps.indexOf(q)]; if (!fin(v)) return null; s += v; } return s; }
function pl(t, qs) {
  const g = k => sum(t, k, qs), rev = g('revenue'); if (!fin(rev) || rev <= 0) return null;
  const cogs = g('cogs'), gross = g('gross'), sell = g('selling') || 0, adm = g('admin') || 0, op = g('op_profit'), pbt = g('pbt'), npat = g('npat');
  if (![cogs, gross, op, pbt, npat].every(fin)) return null;
  const k = 100 / rev, core = gross - sell - adm;
  return {rev, cogs: cogs * k, sell: sell * k, adm: adm * k, core: core * k, gross: gross * k, finNet: (op - core) * k, other: (pbt - op) * k, tax: (pbt - npat) * k, npat: npat * k, raw: {rev, cogs, sell, adm, core, op, pbt, npat}};
}
const SRC = () => 'BCTC hợp nhất quý từng mã (WiData)';

/* ---------- Cơ cấu chi phí ---------- */
const SEG = [['cogs', 'Giá vốn', C.grey], ['sell', 'Chi phí bán hàng', C.gold], ['adm', 'Chi phí quản lý', C.plum], ['core', 'Lãi hoạt động cốt lõi', C.teal]];
const S = {per: 'fy', co: CFG.first};
function rowsNow() {
  const p = periods(), ytd = S.per === 'ytd' && p.ytd, qs = ytd ? p.ytd.q : p.fyQ, lab = ytd ? p.ytd.label : 'năm ' + p.fy;
  return {rows: CFG.rows.map(t => ({t, co: coOf(t), d: pl(t, qs)})).filter(r => r.co && r.d), lab};
}
function build() {
  const p = periods(); if (!p || !$(id(1))) return;
  chips($(id(1)), [['fy', 'Năm ' + p.fy]].concat(p.ytd ? [['ytd', p.ytd.label]] : []), S.per, k => { S.per = k; drawModel(); });
  drawModel();
}
function drawModel() {
  const {rows, lab} = rowsNow(); if (!rows.length) return;
  if (!rows.some(r => r.t === S.co)) S.co = rows[0].t;
  live(1, W => {
    const narrow = W < 560, pl0 = narrow ? 44 : 64, pr = narrow ? 40 : 76, rh = 26, gh = 22, top = 26;
    const groups = []; rows.forEach(r => { let G = groups.find(x => x.g === r.co.group); if (!G) groups.push(G = {g: r.co.group, rows: []}); G.rows.push(r); });
    const maxX = Math.max(100, ...rows.map(r => r.d.cogs + r.d.sell + r.d.adm + Math.max(0, r.d.core))), sc = (W - pl0 - pr) / maxX, X = v => pl0 + v * sc;
    let y = top, out = '';
    groups.forEach(G => {
      out += `<text x="0" y="${y + 15}" class="h">${esc(grpOf(G.g)?.label || G.g)}</text>`; y += gh;
      G.rows.forEach(r => {
        let x = 0; const on = r.t === S.co;
        out += `<g class="bso-row${on ? ' on' : ''}" data-t="${r.t}"><rect x="0" y="${y}" width="${W}" height="${rh}" class="bso-hit"/><text x="${pl0 - 8}" y="${y + 17}" text-anchor="end" class="${on ? 'l' : ''}">${esc(r.t)}</text>`;
        SEG.forEach(([k, n, col]) => { const v = r.d[k]; if (!(v > 0)) return; const w = v * sc;
          out += `<rect x="${X(x)}" y="${y + 4}" width="${Math.max(.5, w - 1)}" height="${rh - 8}" fill="${col}" rx="2"><title>${esc(r.t)} · ${n}: ${nf(v, 1)} đồng</title></rect>`;
          if (w > 28) out += `<text x="${X(x) + w / 2}" y="${y + 17}" text-anchor="middle" class="bso-in">${nf(v, 0)}</text>`;
          x += v; });
        out += `<text x="${W - 2}" y="${y + 17}" text-anchor="end" class="v${r.d.npat < 0 ? ' bso-neg' : ''}">${narrow ? '' : 'LNST '}${nf(r.d.npat, 1)}</text></g>`;
        y += rh;
      });
      y += 6;
    });
    const H = y + 2;
    $(id(1)).innerHTML = `<svg class="bm-svg bso-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cơ cấu chi phí trên 100 đồng doanh thu, ${esc(lab)}"><line x1="${X(100)}" x2="${X(100)}" y1="${top - 4}" y2="${H - 4}" class="z"/><text x="${X(100)}" y="${top - 8}" text-anchor="middle" class="u">100 đồng</text>${out}</svg>`;
    $(id(1)).querySelectorAll('.bso-row').forEach(g => g.addEventListener('click', () => { S.co = g.dataset.t; drawModel(); }));
  });
  let lg = $(id(1)).nextElementSibling; if (!lg?.classList.contains('bso-leg')) { lg = make('div', 'legend bso-leg'); $(id(1)).after(lg); }
  lg.innerHTML = SEG.map(([, n, c]) => `<span class="li"><span class="dot" style="background:${c}"></span>${esc(n)}</span>`).join('') + '<span class="li">LNST = lợi nhuận sau thuế trên 100 đồng doanh thu</span>';
  const g0 = rows[0].co.group, A = rows.filter(r => r.co.group === g0), B = rows.filter(r => r.co.group !== g0);
  const avg = (rs, k) => rs.reduce((a, r) => a + r.d[k], 0) / rs.length;
  foot(1, SRC(), `Kỳ: ${lab}. Mỗi thanh = 100 đồng doanh thu thuần của mã đó; phần vượt vạch 100 là lỗ hoạt động cốt lõi. Lãi hoạt động cốt lõi chưa gồm thu nhập tài chính, lãi công ty liên doanh, liên kết và lợi nhuận khác. Các mã có quan hệ sở hữu hoặc sản xuất cho nhau nên không cộng.`,
    B.length ? `${grpOf(g0)?.label || ''} chi bình quân ${nf(avg(A, 'sell'), 0)} đồng bán hàng trên 100 đồng doanh thu, nhóm còn lại ${nf(avg(B, 'sell'), 0)} đồng; giá vốn nhóm còn lại chiếm ${nf(avg(B, 'cogs'), 0)} đồng so với ${nf(avg(A, 'cogs'), 0)} đồng.` : '',
    [['Mã', 'Nhóm', 'Doanh thu (tỷ)', 'Giá vốn', 'Bán hàng', 'Quản lý', 'Lãi cốt lõi', 'LNST'], rows.map(r => [r.t, grpOf(r.co.group)?.label || '', nf(r.d.rev, 0), nf(r.d.cogs, 1), nf(r.d.sell, 1), nf(r.d.adm, 1), nf(r.d.core, 1), nf(r.d.npat, 1)])]);
  drawBridge();
}

/* ---------- Cầu nối doanh thu → LNST ---------- */
function drawBridge() {
  const {rows, lab} = rowsNow(), r = rows.find(x => x.t === S.co); if (!r || !$(id(2))) return;
  chips($(id(2)), rows.map(x => [x.t, x.t]), S.co, k => { S.co = k; drawModel(); });
  const d = r.d, steps = [['Doanh thu', 100, 'total'], ['Giá vốn', -d.cogs, 'step'], ['Lãi gộp', d.gross, 'total'], ['Bán hàng', -d.sell, 'step'], ['Quản lý', -d.adm, 'step'], ['Tài chính, liên kết', d.finNet, 'step'], ['Khác', d.other, 'step'], ['Thuế', -d.tax, 'step'], ['LNST', d.npat, 'total']];
  live(2, W => {
    const H = 270, pl0 = 32, pr = 6, pt = 24, pb = 30; let run = 0;
    const bars = steps.map(([l, v, k]) => { const a = k === 'total' ? 0 : run, b = k === 'total' ? v : run + v; run = k === 'total' ? v : run + v; return {l, v, k, a, b}; });
    const lo = Math.min(0, ...bars.map(b => Math.min(b.a, b.b))), hi = 108, n = bars.length, cw = (W - pl0 - pr) / n, bw = cw * .62, Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
    const dg = v => Math.abs(v) < 10 ? 1 : 0;
    $(id(2)).innerHTML = `<svg class="bm-svg bso-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cầu nối doanh thu tới lợi nhuận ${esc(r.t)}">${[0, 25, 50, 75, 100].map(t => `<line x1="${pl0}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" class="g"/><text x="${pl0 - 5}" y="${Y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      ${bars.map((b, i) => { const x = pl0 + i * cw + (cw - bw) / 2, y = Y(Math.max(b.a, b.b)), h = Math.abs(Y(b.a) - Y(b.b)), col = b.k === 'total' ? (i === n - 1 ? C.navy : C.dark) : b.v >= 0 ? C.green : C.red;
        return `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(1, h)}" fill="${col}" rx="2"><title>${esc(b.l)}: ${b.k === 'total' ? nf(b.v, 1) : sg(b.v, 1)} đồng</title></rect><text x="${x + bw / 2}" y="${y - 5}" text-anchor="middle" class="v">${b.k === 'total' ? nf(b.v, dg(b.v)) : sg(b.v, dg(b.v))}</text><text x="${x + bw / 2}" y="${H - pb + 16}" text-anchor="middle" class="bso-xl">${esc(W < 560 ? b.l.split(',')[0].split(' ')[0] : b.l)}</text>`; }).join('')}
      <text x="${pl0}" y="12" class="u">${esc(r.t)} · ${esc(lab)} · đồng trên 100 đồng doanh thu thuần</text></svg>`;
  });
  const R = d.raw;
  foot(2, SRC(), `Kỳ: ${lab}. Tài chính, liên kết = thu nhập tài chính − chi phí tài chính + lãi/lỗ công ty liên doanh, liên kết (suy từ lợi nhuận thuần hoạt động kinh doanh). Khác = lợi nhuận khác. Thuế = lợi nhuận trước thuế − sau thuế.`,
    `${r.t} ${lab}: giá vốn ${nf(d.cogs, 0)} đồng, bán hàng và quản lý ${nf(d.sell + d.adm, 0)} đồng, tài chính và liên kết ${sg(d.finNet, 1)} đồng; còn ${nf(d.npat, 1)} đồng lợi nhuận sau thuế trên 100 đồng doanh thu.`,
    [['Bước', 'Tỷ đồng', 'Đồng / 100 đồng doanh thu'], [['Doanh thu thuần', nf(R.rev, 0), '100'], ['Giá vốn', nf(-R.cogs, 0), sg(-d.cogs, 1)], ['Chi phí bán hàng', nf(-R.sell, 0), sg(-d.sell, 1)], ['Chi phí quản lý', nf(-R.adm, 0), sg(-d.adm, 1)], ['Tài chính, liên kết', nf(R.op - R.core, 0), sg(d.finNet, 1)], ['Khác', nf(R.pbt - R.op, 0), sg(d.other, 1)], ['Thuế TNDN', nf(R.npat - R.pbt, 0), sg(-d.tax, 1)], ['Lợi nhuận sau thuế', nf(R.npat, 0), nf(d.npat, 1)]]]);
}

try { CFG.tree(P, build); } catch (e) { console.warn(CFG.pkg + '-overview', e); }
})();
