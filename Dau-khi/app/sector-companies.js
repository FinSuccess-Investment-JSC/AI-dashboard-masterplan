/* Tab "Doanh nghiệp niêm yết" dùng chung cho các ngành (03/12/2026), tổng quát hoá từ khối 2.1 của Điện (power-overview-visual.js › companies):
   thẻ tổng hợp theo nhóm, bong bóng định giá so với hiệu quả sinh lời, lãi ròng quý gần nhất so cùng kỳ, biên gộp 8 quý.
   Dữ liệu: window.<NGÀNH>_FIN (khuôn IndustryFin: companies, groups, periods, data) và window.COMPANY_VALUATION (P/E, P/B, vốn hóa theo phiên).
   Khối này dựng ở đầu tab con "Doanh nghiệp niêm yết" có sẵn của ngành, nội dung cũ của tab giữ nguyên ngay bên dưới.
   Tên ngành trong câu chữ: data-label của thẻ <script>. Chỉ mô tả số liệu, thiếu số ghi N/A. */
(() => {
'use strict';
const LABEL = document.currentScript?.dataset.label || 'ngành';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const pc = (v, d = 0) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + '%' : '—';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const median = a => { const v = a.filter(fin).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
const qLab = p => /^\d{4}Q\d$/.test(p) ? `Q${p.slice(-1)}/${p.slice(0, 4)}` : p;
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };

function rowsOf(D, V) {
  const P = D.periods, sum4 = (arr, end) => { if (end < 3) return null; const s = arr.slice(end - 3, end + 1); return s.every(fin) ? s.reduce((a, b) => a + b, 0) : null; };
  return D.companies.map(c => {
    const t = c.ticker, d = D.data[t] || {}, ni = d.npat_parent || d.npat || [], rev = d.revenue || [], gp = d.gross || [], v = V.companies[t] || {};
    let i = ni.length - 1; while (i >= 0 && !fin(ni[i])) i--;
    const yoy = i >= 4 && fin(ni[i - 4]) && ni[i - 4] !== 0 ? (ni[i] / Math.abs(ni[i - 4]) - (ni[i - 4] < 0 ? -1 : 1)) * 100 * (ni[i - 4] < 0 ? -1 : 1) : null;
    const ttm = sum4(ni, i), ttmPrev = sum4(ni, i - 4);
    const roe = fin(v.pb) && fin(v.pe) && v.pe > 0 ? v.pb / v.pe * 100 : null;
    const gm = P.slice(-8).map((_, k) => { const j = P.length - 8 + k; return fin(gp[j]) && fin(rev[j]) && rev[j] ? gp[j] / rev[j] * 100 : null; });
    return {t, g: c.group, cap: v.market_cap, pe: v.pe, pb: v.pb, date: v.date, roe, i, q: i >= 0 ? qLab(P[i]) : '', ni: i >= 0 ? ni[i] : null, yoy, ttm, ttmPrev, gm};
  });
}

function build(host, D, V) {
  const rows = rowsOf(D, V), G = D.groups.filter(g => rows.some(r => r.g === g.id)), col = id => (G.find(g => g.id === id) || {color: '#9AA3BD'}).color;
  const asOf = rows.find(r => r.date)?.date, qs = D.periods.map(qLab);
  let grp = 'all';
  host.innerHTML = `<div class="sc-ctl"><div class="sc-btns" role="group" aria-label="Nhóm doanh nghiệp"><button type="button" data-g="all" aria-pressed="true">Tất cả (${rows.length})</button>${G.map(g => `<button type="button" data-g="${esc(g.id)}" aria-pressed="false"><i style="background:${esc(g.color)}"></i>${esc(g.label)} (${rows.filter(r => r.g === g.id).length})</button>`).join('')}</div>
      <span class="muted">Định giá phiên ${esc(asOf ? asOf.slice(8, 10) + '/' + asOf.slice(5, 7) + '/' + asOf.slice(0, 4) : '—')} · BCTC đến ${esc(qs.at(-1))}</span></div>
    <div class="sc-groups"></div>
    <div class="sc-two" style="grid-template-columns:minmax(0,1fr)"><section class="sc-box" hidden data-lean-hidden="Trùng chart P/B so với ROE ở sub-tab 03"><h4>Định giá so với hiệu quả sinh lời</h4><p class="vz-take">Góc trên bên trái: ROE cao, P/B thấp. Bong bóng càng to, vốn hóa càng lớn. Đường đứt là trung vị.</p><div class="sc-scatter"></div></section>
      <section class="sc-box"><h4>Lãi ròng quý gần nhất so cùng kỳ</h4><p class="vz-take">Cột phải là tăng, cột trái là giảm; số bên phải là lãi ròng quý (tỷ đồng).</p><div class="sc-yoy"></div></section></div>
    <section class="sc-box"><h4>Biên lợi nhuận gộp 8 quý gần nhất</h4><p class="vz-take">Ô càng đậm, biên gộp càng cao.</p><div class="sc-heat"></div></section>
    <p class="source-note">Nguồn: BCTC hợp nhất theo quý (WiData); P/E, P/B, vốn hóa: WiData theo phiên. ROE = P/B ÷ P/E. Doanh nghiệp đa ngành gồm cả mảng ngoài ngành ${esc(LABEL)}.</p>`;
  const sel = () => grp === 'all' ? rows : rows.filter(r => r.g === grp);
  const drawGroups = () => {
    host.querySelector('.sc-groups').innerHTML = G.map(g => { const R = rows.filter(r => r.g === g.id), cap = R.reduce((a, r) => a + (fin(r.cap) ? r.cap : 0), 0);
      const t = R.filter(r => fin(r.ttm) && fin(r.ttmPrev)), tt = t.reduce((a, r) => a + r.ttm, 0), tp = t.reduce((a, r) => a + r.ttmPrev, 0);
      return `<button type="button" class="sc-g ${grp === g.id ? 'on' : ''} ${grp !== 'all' && grp !== g.id ? 'dim' : ''}" data-g="${esc(g.id)}" style="--c:${esc(g.color)}"><b>${esc(g.label)}</b><span class="sc-big">${nf(cap / 1000, 1)}<small> nghìn tỷ vốn hóa</small></span>
        <span class="sc-kv"><em>P/E trung vị</em>${nf(median(R.map(r => r.pe).filter(v => fin(v) && v > 0)), 1)}</span><span class="sc-kv"><em>P/B trung vị</em>${nf(median(R.map(r => r.pb).filter(fin)), 2)}</span>
        <span class="sc-kv"><em>Lãi ròng 4 quý</em>${t.length ? nf(tt, 0) + ' tỷ' : '—'} <i class="${tp && tt > tp ? 'up' : 'dn'}">${t.length && tp ? pc((tt / Math.abs(tp) - 1) * 100 * (tp < 0 ? -1 : 1), 0) : ''}</i></span></button>`; }).join('');
  };
  const drawScatter = () => {
    const R = sel().filter(r => fin(r.pb) && fin(r.roe)), W = 520, H = 330, pad = {l: 44, r: 14, t: 26, b: 36};
    if (!R.length) { host.querySelector('.sc-scatter').innerHTML = '<div class="vz-none">Chưa đủ số.</div>'; return; }
    const xs = R.map(r => r.pb), ys = R.map(r => r.roe), x0 = 0, x1 = Math.max(...xs) * 1.12, y0 = Math.min(0, ...ys) - 2, y1 = Math.max(...ys) * 1.15 || 1;
    const X = v => pad.l + (v - x0) / (x1 - x0) * (W - pad.l - pad.r), Y = v => H - pad.b - (v - y0) / (y1 - y0) * (H - pad.t - pad.b);
    const maxCap = Math.max(...R.map(r => r.cap || 0), 1), rad = c => 5 + Math.sqrt((c || 0) / maxCap) * 22;
    const mx = median(xs), my = median(ys), tick = (a, b, n) => Array.from({length: n + 1}, (_, k) => a + (b - a) * k / n);
    host.querySelector('.sc-scatter').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="sc-svg" role="img" aria-label="P/B so với ROE của ${R.length} doanh nghiệp">
      ${tick(x0, x1, 5).map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="${pad.t}" y2="${H - pad.b}" class="sc-grid"/><text x="${X(v)}" y="${H - pad.b + 14}" class="sc-ax">${nf(v, 1)}</text>`).join('')}
      ${tick(y0, y1, 5).map(v => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" class="sc-grid"/><text x="${pad.l - 6}" y="${Y(v) + 3}" class="sc-ax" text-anchor="end">${nf(v, 0)}%</text>`).join('')}
      <line x1="${X(mx)}" x2="${X(mx)}" y1="${pad.t}" y2="${H - pad.b}" class="sc-med"/><line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(my)}" y2="${Y(my)}" class="sc-med"/>
      <text x="${W - pad.r}" y="${H - 4}" class="sc-ax" text-anchor="end">P/B (lần)</text><text x="${pad.l - 6}" y="12" class="sc-ax" text-anchor="start">ROE 4 quý (%)</text>
      ${[...R].sort((a, b) => (b.cap || 0) - (a.cap || 0)).map(r => `<g class="sc-pt"><circle cx="${X(r.pb)}" cy="${Y(r.roe)}" r="${rad(r.cap)}" style="fill:${col(r.g)}"><title>${esc(r.t)} · P/B ${nf(r.pb, 2)} · ROE ${nf(r.roe, 1)}% · P/E ${nf(r.pe, 1)} · vốn hóa ${nf(r.cap, 0)} tỷ</title></circle><text x="${X(r.pb)}" y="${Y(r.roe) + 3}" class="sc-lb">${esc(r.t)}</text></g>`).join('')}</svg>`;
  };
  const drawYoY = () => {
    const R = sel().filter(r => fin(r.ni)).sort((a, b) => (b.yoy ?? -1e9) - (a.yoy ?? -1e9)), cap = 200;
    host.querySelector('.sc-yoy').innerHTML = R.map(r => { const v = r.yoy, w = v == null ? 0 : Math.min(Math.abs(v), cap) / cap * 50;
      return `<div class="sc-yr"><span><b>${esc(r.t)}</b><small>${esc(r.q || '')}</small></span><div class="sc-yt"><i style="${v >= 0 ? 'left:50%' : 'right:50%'};width:${w}%;background:${col(r.g)}"></i></div><b class="${v > 0 ? 'up' : v < 0 ? 'dn' : ''}">${v == null ? '—' : (Math.abs(v) > cap ? (v > 0 ? '>+' : '<−') + cap + '%' : pc(v, 0))}</b><em>${nf(r.ni, 0)}</em></div>`; }).join('') || '<div class="vz-none">Chưa có số.</div>';
  };
  const drawHeat = () => {
    const R = sel(), ql = qs.slice(-8);
    const shade = v => !fin(v) ? 'transparent' : `rgba(41,56,168,${Math.max(.06, Math.min(Math.max(v, 0), 70) / 70 * .9).toFixed(2)})`;
    host.querySelector('.sc-heat').innerHTML = `<div class="tablewrap"><table class="sc-ht" data-no-fold><thead><tr><th></th>${ql.map(q => `<th>${esc(q.replace('/20', '/'))}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr><th scope="row" style="--c:${col(r.g)}">${esc(r.t)}</th>${r.gm.map(v => `<td style="background:${shade(v)};color:${fin(v) && v > 40 ? '#fff' : 'inherit'}">${fin(v) ? nf(v, 0) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="vz-unit">% · biên gộp = lãi gộp ÷ doanh thu</p>`;
  };
  const all = () => { host.querySelectorAll('.sc-btns [data-g]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === grp))); drawGroups(); drawScatter(); drawYoY(); drawHeat(); };
  host.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; grp = grp === b.dataset.g && b.classList.contains('sc-g') ? 'all' : b.dataset.g; all(); });
  all();
}

function start() {
  const key = Object.keys(window).find(k => /_FIN$/.test(k) && window[k]?.companies?.length && window[k]?.periods?.length), V = window.COMPANY_VALUATION;
  if (!key || !V?.companies) return;
  const D = window[key], t0 = Date.now();
  // Ô của tab con "Doanh nghiệp niêm yết": khung of- (#of-mt14-companies), khung rf- (#rf-mt14-listed), Điện (#mt14-fn-companies); không thấy thì tìm theo chữ trên nút tab.
  const findPane = () => {
    for (const id of ['of-mt14-companies', 'of-mt14-listed', 'rf-mt14-listed', 'mt14-fn-companies']) { const n = document.getElementById(id); if (n) return n; }
    const btn = [...document.querySelectorAll('.pp-nav button, .of-nav button, .pane-subtabs button, [role=tab]')].find(b => /Doanh nghiệp niêm yết/.test(b.textContent) && b.closest('#pane-mt14, .majorpane[data-tab="mt14"]'));
    if (!btn) return null;
    const byId = btn.id && document.getElementById(btn.id.replace(/-tab$/, '')), sec = btn.parentElement.parentElement;
    // Nút không có id (Cao su, Nông nghiệp, Phân bón, Hóa chất): ô tương ứng là ô thứ n cùng khối với thanh tab.
    const panes = sec ? [...sec.querySelectorAll(':scope > .pane-subpane, :scope > .pp-pane, :scope > [role=tabpanel]')] : [];
    return byId || (btn.dataset.sub && sec?.querySelector(`[data-sub="${btn.dataset.sub}"]:not(button)`)) || panes[[...btn.parentElement.children].indexOf(btn)] || null;
  };
  const tick = () => {
    const pane = findPane();
    if (!pane) return Date.now() - t0 < 20000 ? setTimeout(tick, 500) : null;
    if (pane.querySelector('.sc-wrap')) return;
    const body = pane.querySelector('.of-body'), wrap = el('section', 'sc-wrap');
    const head = (q, sub) => el('div', 'sc-head', `<div><h3>${esc(q)}</h3>${sub ? `<p class="sc-sub">${esc(sub)}</p>` : ''}</div>`);
    const card = el('div', 'card sc-card'); card.dataset.blockId = 'sector-co-dash'; card.dataset.updateKind = 'public'; card.dataset.cadence = 'daily'; card.dataset.refreshStatus = 'snapshot';
    const host = el('div', 'sc-host'); card.append(host);
    wrap.append(head(`${D.companies.length} doanh nghiệp ${LABEL}: định giá, hiệu quả, lợi nhuận`, 'Bấm nhóm để lọc mọi biểu đồ.'), card);
    const ph = pane.querySelector(':scope > .pp-head');
    if (body) body.prepend(wrap); else if (ph) ph.after(wrap); else pane.prepend(wrap);
    try { build(host, D, V); } catch (e) { host.textContent = ''; document.documentElement.dataset.scError = e.message; }
  };
  tick();
}
if (document.readyState === 'complete') start(); else addEventListener('load', start);
window.SectorCompanies = {start};
})();
