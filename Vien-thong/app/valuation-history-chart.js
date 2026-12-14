/* Tài chính ngành › 03 Định giá: P/E, P/B từng mã THEO NGÀY từ 2018, dùng chung MỌI ngành.
   02/12/2026 bản 1: theo tuần, SVG tự vẽ. 02/12/2026 bản 2 (người dùng: "format giống stock, là daily luôn"): Chart.js như chart bội số của
   Stock dashboard — đường theo ngày, rê chuột xem số mọi mã cùng ngày, nút 1N/3N/5N/Toàn bộ, trục Từ 0 / Vừa dữ liệu, chú giải bấm thêm/bớt
   kèm số hiện tại và trung vị 5 năm, lọc theo nhóm.
   Số: window.VALUATION_DAILY (data/valuation-daily/<khóa>.js, scripts/build_valuation_daily.py, mỗi ngành một file); thiếu thì dùng
   window.VALUATION_HISTORY (theo tuần). Rổ + nhóm: biến BCTC của trang (window.<NGÀNH>_FIN). Bỏ P/E > 60, P/B > 10 (EPS, vốn chủ gần 0).
   Gắn sau khối peer-valuation.js (.pv-wrap). BĐS dân dụng có chart riêng (re-finance.js) nên bỏ qua. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const COL = ['#1D2678', '#c98a00', '#2a9fa3', '#861C52', '#3d4653', '#8997D6', '#d1495b', '#5b8c2a', '#7a5af5', '#0f766e', '#b45309', '#64748B', '#2938A8', '#dd7f4e', '#3f8f5a', '#9aa1b2'];
const CAP = {pe: 60, pb: 10}, SPANS = [['1N', 1], ['3N', 3], ['5N', 5], ['all', 'Toàn bộ']];
const dmy = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';

// Chuỗi: {dates, get(k, t) → mảng cùng độ dài dates}
function source(tickers) {
  const VD = window.VALUATION_DAILY;
  if (VD?.dates?.length && tickers.some(t => VD.tickers?.[t])) return {daily: true, dates: VD.dates, has: t => !!VD.tickers[t], get: (k, t) => VD.tickers[t]?.[k] || [], captured: VD.captured};
  const H = window.VALUATION_HISTORY?.tickers; if (!H) return null;
  const dates = [...new Set(tickers.flatMap(t => (H[t] || []).map(r => r[0])))].sort(), idx = new Map(dates.map((d, i) => [d, i]));
  const cache = {}; const get = (k, t) => cache[k + t] ||= (() => { const a = dates.map(() => null); (H[t] || []).forEach(r => { a[idx.get(r[0])] = r[k === 'pe' ? 1 : 2]; }); return a; })();
  return {daily: false, dates, has: t => !!H[t], get, captured: window.VALUATION_HISTORY.captured};
}

function build(body) {
  const key = Object.keys(window).find(k => /_FIN$/.test(k) && window[k]?.companies?.length && window[k]?.periods?.length);
  const D = key && window[key], V = window.COMPANY_VALUATION?.companies || {};
  if (!D || !window.Chart || key === 'RE_FIN' || document.querySelector('.ov3')) return;
  const all = D.companies.map(c => c.ticker), S0 = source(all); if (!S0) return;
  const tickers = all.filter(t => S0.has(t)); if (!tickers.length) return;
  const groupOf = Object.fromEntries(D.companies.map(c => [c.ticker, c.group])), colorOf = Object.fromEntries(D.companies.map((c, i) => [c.ticker, COL[i % COL.length]]));
  const clean = (k, t) => S0.get(k, t).map(v => fin(v) && v > 0 && v <= CAP[k] ? v : null);
  const last = (k, t) => { const a = V[t]?.[k]; if (fin(a) && a > 0) return a; const s = clean(k, t); for (let i = s.length - 1; i >= 0; i--) if (fin(s[i])) return s[i]; return null; };

  const card = el('div', 'card of-wide ov3'); card.dataset.blockId = 'valuation-history'; card.dataset.updateKind = 'derived'; card.dataset.cadence = S0.daily ? 'daily' : 'weekly';
  card.innerHTML = `<div class="chart-title">P/E, P/B từng mã theo ${S0.daily ? 'ngày' : 'tuần'} từ ${esc(S0.dates[0]?.slice(0, 4) || '2018')}</div>
    <div class="ov3-ctl"><div class="ov3-seg" data-role="k"><button type="button" data-k="pe" aria-pressed="true">P/E</button><button type="button" data-k="pb" aria-pressed="false">P/B</button></div>
      <div class="ov3-seg ov3-groups" data-role="g">${D.groups.map(g => `<button type="button" data-g="${esc(g.id)}" aria-pressed="true"><i style="background:${esc(g.color || '#8997D6')}"></i>${esc(g.label)}</button>`).join('')}</div>
      <div class="ov3-seg" data-role="s">${SPANS.map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${k === '5N'}">${typeof t === 'number' ? k : t}</button>`).join('')}</div>
      <div class="ov3-seg" data-role="a"><button type="button" data-a="zero" aria-pressed="true">Từ 0</button><button type="button" data-a="fit" aria-pressed="false">Vừa dữ liệu</button></div></div>
    <div class="ov3-cv"><canvas role="img" aria-label="P/E, P/B từng mã"></canvas></div><div class="ov3-legend"></div>
    <div class="pw-src">Nguồn: WiData (P/E, P/B theo ${S0.daily ? 'phiên' : 'phiên cuối tuần'}, dựng ${esc(S0.captured || '')}). Bỏ giá trị ≤ 0 (lỗ), P/E trên ${CAP.pe}, P/B trên ${CAP.pb}. TV5N = trung vị 5 năm của chính mã.</div>`;
  const S = {k: 'pe', g: new Set(D.groups.map(g => g.id)), s: '5N', fit: false, on: null};
  const pool = () => tickers.filter(t => S.g.has(groupOf[t]));
  const defaults = () => new Set(pool().map(t => [t, last(S.k, t)]).filter(r => fin(r[1])).sort((a, b) => a[1] - b[1]).slice(0, 5).map(r => r[0]));
  S.on = defaults();
  const press = (role, attr, val) => card.querySelectorAll(`[data-role="${role}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === val)));
  card.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { S.k = b.dataset.k; press('k', 'k', S.k); S.on = defaults(); draw(); }));
  card.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const g = b.dataset.g; if (S.g.has(g)) { if (S.g.size === 1) return; S.g.delete(g); } else S.g.add(g); b.setAttribute('aria-pressed', String(S.g.has(g))); S.on = defaults(); draw(); }));
  card.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { S.s = b.dataset.s; press('s', 's', S.s); draw(); }));
  card.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { S.fit = b.dataset.a === 'fit'; press('a', 'a', b.dataset.a); draw(); }));
  let chart = null;
  function draw() {
    const sp = SPANS.find(x => x[0] === S.s), endD = S0.dates[S0.dates.length - 1];
    const cut = typeof sp[1] === 'number' ? (() => { const d = new Date(endD + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() - sp[1]); return d.toISOString().slice(0, 10); })() : '';
    const from = Math.max(0, S0.dates.findIndex(d => d >= cut)), labels = S0.dates.slice(from), shown = pool().filter(t => S.on.has(t));
    const dg = S.k === 'pb' ? 2 : 1;
    const datasets = shown.map(t => ({label: t, data: clean(S.k, t).slice(from), borderColor: colorOf[t], backgroundColor: colorOf[t], borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false}));
    if (chart) chart.destroy();
    chart = new Chart(card.querySelector('canvas'), {type: 'line', data: {labels, datasets},
      options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
        plugins: {legend: {display: false}, tooltip: {itemSort: (a, b) => (b.parsed.y ?? -1) - (a.parsed.y ?? -1), filter: x => x.parsed.y != null,
          callbacks: {title: x => dmy(x[0]?.label), label: x => ` ${x.dataset.label}: ${nf(x.parsed.y, dg)}x`}}},
        scales: {x: {grid: {display: false}, ticks: {maxTicksLimit: 8, maxRotation: 0, callback(v) { const d = this.getLabelForValue(v); return d ? d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }}},
          y: {beginAtZero: !S.fit, grid: {color: '#EEF0F6'}, ticks: {callback: v => nf(v, S.k === 'pb' ? 1 : 0) + 'x'}}}}});
    card.querySelector('.ov3-legend').innerHTML = pool().map(t => { const now = last(S.k, t), med = V[t]?.median5?.[S.k]; return `<button type="button" data-t="${t}" aria-pressed="${S.on.has(t)}"><i style="background:${colorOf[t]}"></i>${t} <small>${nf(now, dg)}x${fin(med) ? ` · TV5N ${nf(med, dg)}x` : ''}</small></button>`; }).join('');
    card.querySelectorAll('.ov3-legend button').forEach(b => b.addEventListener('click', () => { const t = b.dataset.t; if (S.on.has(t)) { if (S.on.size === 1) return; S.on.delete(t); } else S.on.add(t); draw(); }));
  }
  const wrap = body.querySelector('.pv-wrap'); wrap ? wrap.after(card) : body.append(card);
  draw();
  // Dầu khí: tiền ròng của dịch vụ, phân phối phần lớn là tiền khách ứng và chiếm dụng.
  const head = body.querySelector('.pv-head');
  if (key === 'OIL_FIN' && head && !head.querySelector('.ov3-note')) head.insertAdjacentHTML('beforeend', '<span class="pv-note ov3-note">Tiền ròng của PVS, PLX, OIL gồm tiền khách ứng trước và phải trả người bán nên "P/E trừ tiền ròng" của các mã này thấp hơn thực.</span>');
}
const css = `.ov3-ctl{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:10px 0 8px}
.ov3-seg{display:inline-flex;flex-wrap:wrap;gap:4px}.ov3-seg button{display:inline-flex;align-items:center;gap:5px;border:1px solid #d6dbe8;background:#fff;color:#3b4256;border-radius:999px;padding:4px 11px;font:600 12px Inter,Arial,sans-serif;cursor:pointer}
.ov3-seg button[aria-pressed=true]{background:#1D2678;color:#fff;border-color:#1D2678}.ov3-seg i{width:9px;height:9px;border-radius:2px;display:inline-block}.ov3-groups button[aria-pressed=false]{opacity:.5}
.ov3-cv{position:relative;height:420px}
.ov3-legend{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.ov3-legend button{border:1px solid #d6dbe8;background:#fff;color:#3b4256;border-radius:999px;padding:3px 10px;font:600 11.5px Inter,Arial,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.ov3-legend button small{font-weight:500;color:#7a8399}.ov3-legend i{width:9px;height:9px;border-radius:50%;display:inline-block}.ov3-legend button[aria-pressed=false]{opacity:.45}.ov3-legend button[aria-pressed=false] i{background:#c9cfdd!important}
html[data-theme=dark] .ov3-seg button,html[data-theme=dark] .ov3-legend button{background:#18204A;color:#B4BBDD;border-color:#2A3360}html[data-theme=dark] .ov3-seg button[aria-pressed=true],html[data-theme=dark] .ov3-seg button.on,html[data-theme=dark] .ov3-seg button.active{background:#2938A8;color:#fff;border-color:#2938A8}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
const mount = () => { const wrap = document.querySelector('.pv-wrap'); if (!wrap || document.querySelector('.ov3')) return !!document.querySelector('.ov3'); build(wrap.parentElement); return !!document.querySelector('.ov3'); };
const mo = new MutationObserver(() => { if (mount()) mo.disconnect(); });
mo.observe(document.documentElement, {childList: true, subtree: true});
if (document.readyState === 'complete') mount(); else window.addEventListener('load', mount);
})();
