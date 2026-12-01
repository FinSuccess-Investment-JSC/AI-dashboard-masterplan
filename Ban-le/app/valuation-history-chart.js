/* Tài chính ngành › 03 Định giá: chuỗi P/E, P/B từng mã theo tuần từ 2018, dùng chung MỌI ngành (02/12/2026, người dùng: "ngành nào cũng có chart này").
   Tách từ Dau-khi/app/oil-valuation.js. Số: window.VALUATION_HISTORY (data/valuation-history.js, scripts/build_valuation_history.py lấy mọi mã trong
   data/*-financials.json). Rổ mã + nhóm: biến BCTC của trang (window.<NGÀNH>_FIN). Gắn sau khối peer-valuation.js (.pv-wrap) khi khối đó dựng xong.
   Có sẵn CSS cho nút (trước đây mượn CSS .ol2-* của oil-listed.js, mất khi tắt lưới xếp hạng). Bỏ P/E > 60, P/B > 10. BĐS dân dụng có chart riêng (re-finance.js) nên bỏ qua. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const COL = ['#1D2678', '#c98a00', '#2a9fa3', '#861C52', '#3d4653', '#8997D6', '#d1495b', '#5b8c2a', '#7a5af5', '#0f766e', '#b45309', '#64748B'];
const CAP = {pe: 60, pb: 10}, SPANS = [['1N', 52], ['3N', 156], ['5N', 260], ['all', 'Toàn bộ']];

function build(body) {
  const key = Object.keys(window).find(k => /_FIN$/.test(k) && window[k]?.companies?.length && window[k]?.periods?.length);
  const D = key && window[key], H = window.VALUATION_HISTORY?.tickers, V = window.COMPANY_VALUATION?.companies || {};
  if (!D || !H || key === 'RE_FIN' || document.querySelector('.ov3')) return;
  const tickers = D.companies.map(c => c.ticker).filter(t => H[t]?.length), groupOf = Object.fromEntries(D.companies.map(c => [c.ticker, c.group]));
  if (!tickers.length) return;
  const colorOf = Object.fromEntries(D.companies.map((c, i) => [c.ticker, COL[i % COL.length]]));
  // Trục thời gian chung: mọi tuần có ở ít nhất một mã (khóa = ngày cuối tuần theo ISO).
  const wk = d => { const x = new Date(d + 'T00:00:00Z'), day = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - day + 3); const y = x.getUTCFullYear(), w = Math.ceil(((x - Date.UTC(y, 0, 4)) / 864e5 + ((new Date(Date.UTC(y, 0, 4)).getUTCDay() + 6) % 7) + 1) / 7); return `${y}-${String(w).padStart(2, '0')}`; };
  const keys = [...new Set(tickers.flatMap(t => H[t].map(r => wk(r[0]))))].sort(), lab = {}; tickers.forEach(t => H[t].forEach(r => { lab[wk(r[0])] = r[0]; }));
  const ser = {pe: {}, pb: {}};
  tickers.forEach(t => { const m = new Map(H[t].map(r => [wk(r[0]), r])); ['pe', 'pb'].forEach((k, j) => { ser[k][t] = keys.map(x => { const v = m.get(x)?.[j + 1]; return fin(v) && v > 0 && v <= CAP[k] ? v : null; }); }); });
  const last = (k, t) => { const a = V[t]?.[k]; if (fin(a) && a > 0) return a; const s = ser[k][t]; for (let i = s.length - 1; i >= 0; i--) if (fin(s[i])) return s[i]; return null; };

  const card = el('div', 'card of-wide ov3'); card.dataset.blockId = 'dau-khi-valuation-history'; card.dataset.updateKind = 'derived'; card.dataset.cadence = 'weekly';
  card.innerHTML = `<div class="chart-title">P/E, P/B từng mã theo tuần từ ${esc(lab[keys[0]]?.slice(0, 4) || '2018')}</div>
    <div class="chart-sub">lần · bỏ giá trị ≤ 0 (lỗ) và P/E trên ${CAP.pe}, P/B trên ${CAP.pb} (EPS, vốn chủ gần 0) · mặc định 5 mã thấp nhất, bấm chú giải để thêm bớt · so với chính lịch sử của mã.</div>
    <div class="ov3-ctl"><div class="ol2-seg" role="group" data-role="k"><button type="button" data-k="pe" aria-pressed="true">P/E</button><button type="button" data-k="pb" aria-pressed="false">P/B</button></div>
      <div class="ol2-seg" role="group" data-role="g">${D.groups.map(g => `<button type="button" data-g="${esc(g.id)}" aria-pressed="true"><i style="background:${esc(g.color)}"></i>${esc(g.label)}</button>`).join('')}</div>
      <div class="ol2-span" data-role="s">${SPANS.map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${k === '5N'}">${typeof t === 'number' ? k : t}</button>`).join('')}</div></div>
    <div class="ol2-svg"></div><div class="ol2-legend ov3-legend"></div>
    <div class="pw-src">Nguồn: WiData (P/E, P/B theo ngày, lấy phiên cuối tuần; dựng ${esc(window.VALUATION_HISTORY?.captured || '')}). P/E hiện tại trong chú giải lấy theo phiên ${esc((Object.values(V).find(v => v?.date)?.date || '').split('-').reverse().join('/'))}.</div>`;
  const S = {k: 'pe', g: new Set(D.groups.map(g => g.id)), s: '5N', on: null};
  const pool = () => tickers.filter(t => S.g.has(groupOf[t]));
  const defaults = () => { const rows = pool().map(t => [t, last(S.k, t)]).filter(r => fin(r[1])).sort((a, b) => a[1] - b[1]); return new Set(rows.slice(0, 5).map(r => r[0])); };
  S.on = defaults();
  const ctl = card.querySelector('.ov3-ctl');
  ctl.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { S.k = b.dataset.k; ctl.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === S.k))); S.on = defaults(); draw(); }));
  ctl.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const g = b.dataset.g; if (S.g.has(g)) { if (S.g.size === 1) return; S.g.delete(g); } else S.g.add(g); b.setAttribute('aria-pressed', String(S.g.has(g))); S.on = defaults(); draw(); }));
  ctl.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { S.s = b.dataset.s; ctl.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.s === S.s))); draw(); }));

  function draw() {
    const sp = SPANS.find(x => x[0] === S.s), from = typeof sp[1] === 'number' ? Math.max(0, keys.length - sp[1]) : 0, L = keys.slice(from), ts = pool(), shown = ts.filter(t => S.on.has(t));
    const ss = shown.map(t => ser[S.k][t].slice(from)), all = ss.flat().filter(fin), svg = card.querySelector('.ol2-svg');
    if (!all.length) { svg.innerHTML = '<p class="data-gap">Chưa có số cho lựa chọn này.</p>'; }
    else {
      const q = (a, p) => { const b = a.slice().sort((x, y) => x - y), i = (b.length - 1) * p; return b[Math.floor(i)] + (b[Math.ceil(i)] - b[Math.floor(i)]) * (i - Math.floor(i)); };
      let lo = 0, hi = q(all, .98); if (hi <= lo) hi = lo + 1; hi += (hi - lo) * .08;
      const W = 960, Hh = 300, ml = 44, mr = 20, mt = 10, mb = 26, X = i => ml + i / Math.max(1, L.length - 1) * (W - ml - mr), Y = v => mt + (hi - v) / (hi - lo) * (Hh - mt - mb);
      const step = (() => { const raw = (hi - lo) / 5, mag = 10 ** Math.floor(Math.log10(raw)), m = raw / mag; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * mag; })();
      const ticks = []; for (let v = 0; v <= hi; v += step) ticks.push(v);
      const every = Math.max(1, Math.round(L.length / 8));
      const lines = ss.map((s, j) => { let d = '', open = false; s.forEach((v, i) => { if (!fin(v)) { open = false; return; } d += (open ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); open = true; });
        return `<path d="${d}" fill="none" stroke="${colorOf[shown[j]]}" stroke-width="1.8" stroke-linejoin="round"><title>${shown[j]}</title></path>`; }).join('');
      // Điểm cuối có tooltip giá trị; trung vị 5 năm của mã được chọn đầu tiên vẽ nét đứt.
      const dots = shown.map((t, j) => { const s = ss[j]; let i = s.length - 1; while (i >= 0 && !fin(s[i])) i--; return i < 0 ? '' : `<circle cx="${X(i).toFixed(1)}" cy="${Y(s[i]).toFixed(1)}" r="3" fill="${colorOf[t]}"><title>${t} ${lab[L[i]]}: ${nf(s[i], 1)}x</title></circle>`; }).join('');
      const cid = 'ov3c' + Math.random().toString(36).slice(2, 6);
      svg.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${S.k === 'pe' ? 'P/E' : 'P/B'} theo tuần"><defs><clipPath id="${cid}"><rect x="0" y="0" width="${W}" height="${Hh - mb + 2}"/></clipPath></defs>
        ${ticks.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${v === 0 ? '#9aa3bd' : '#eef0f6'}"/><text x="${ml - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="ol2-ax">${nf(v, step < 1 ? 1 : 0)}</text>`).join('')}
        ${L.map((k, i) => (L.length - 1 - i) % every === 0 ? `<text x="${X(i).toFixed(1)}" y="${Hh - 8}" text-anchor="middle" class="ol2-ax">${(lab[k] || '').slice(5, 7)}/${(lab[k] || '').slice(0, 4)}</text>` : '').join('')}
        <g clip-path="url(#${cid})">${lines}${dots}</g></svg>`;
    }
    // Chú giải: mọi mã trong khâu đang chọn, bấm để thêm/bớt; ghi số hiện tại và trung vị 5 năm.
    card.querySelector('.ov3-legend').innerHTML = ts.map(t => { const now = last(S.k, t), med = V[t]?.median5?.[S.k]; return `<button type="button" data-t="${t}" aria-pressed="${S.on.has(t)}"><i style="background:${colorOf[t]}"></i>${t} <small>${nf(now, 1)}x${fin(med) ? ` · TV5N ${nf(med, 1)}x` : ''}</small></button>`; }).join('');
    card.querySelectorAll('.ov3-legend button').forEach(b => b.addEventListener('click', () => { const t = b.dataset.t; if (S.on.has(t)) { if (S.on.size === 1) return; S.on.delete(t); } else S.on.add(t); draw(); }));
  }
  draw();
  const wrap = body.querySelector('.pv-wrap'); wrap ? wrap.after(card) : body.append(card);
  // Ghi chú tiền ròng (chart "P/E trừ tiền ròng" của peer-valuation.js): tiền của dịch vụ, phân phối phần lớn là tiền khách ứng và chiếm dụng.
  const head = body.querySelector('.pv-head');
  if (key === 'OIL_FIN' && head && !head.querySelector('.ov3-note')) head.insertAdjacentHTML('beforeend', '<span class="pv-note ov3-note">Tiền ròng của PVS, PLX, OIL gồm tiền khách ứng trước và phải trả người bán nên "P/E trừ tiền ròng" của các mã này thấp hơn thực; đọc cùng Khách trả trước / DT và Phải trả người bán / tiền ở sub-tab 02.</span>');
}
const css = `.ov3 .ol2-seg,.ov3 .ol2-span{display:inline-flex;gap:4px;flex-wrap:wrap}.ov3 .ol2-seg button,.ov3 .ol2-span button{border:1px solid #d6dbe8;background:#fff;color:#3b4256;border-radius:999px;padding:3px 10px;font:600 11.5px Inter,sans-serif;cursor:pointer}.ov3 .ol2-seg button[aria-pressed=true],.ov3 .ol2-span button[aria-pressed=true]{background:#1D2678;color:#fff;border-color:#1D2678}.ov3 .ol2-svg svg{width:100%;height:auto;display:block}.ov3 .ol2-ax{font:11px Inter,sans-serif;fill:#7a8399}.ov3 .ol2-legend{display:flex;flex-wrap:wrap;margin-top:8px}
.ov3-ctl{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:10px 0 8px}.ov3-ctl .ol2-span{margin:0}
.ov3-ctl [data-g]{display:inline-flex;align-items:center;gap:5px}.ov3-ctl [data-g] i{width:9px;height:9px;border-radius:2px;display:inline-block}.ov3-ctl [data-g][aria-pressed=false]{opacity:.45}
.ov3-legend{gap:6px}.ov3-legend button{border:1px solid #d6dbe8;background:#fff;color:#3b4256;border-radius:999px;padding:3px 9px;font:600 11.5px Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.ov3-legend button small{font-weight:500;color:#7a8399}.ov3-legend button[aria-pressed=false]{opacity:.45}.ov3-legend button[aria-pressed=false] i{background:#c9cfdd!important}
.ov3 .ol2-svg svg{width:100%;height:auto;display:block}.ov3 .ol2-ax{font:11px Inter,sans-serif;fill:#7a8399}
html[data-theme=dark] .ov3-legend button,html[data-theme=dark] .ov3-ctl .ol2-seg button{background:#131a3d;color:#dfe6f7;border-color:#2c3670}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
const mount = () => { const wrap = document.querySelector('.pv-wrap'); if (!wrap || document.querySelector('.ov3')) return !!document.querySelector('.ov3'); build(wrap.parentElement); return !!document.querySelector('.ov3'); };
const mo = new MutationObserver(() => { if (mount()) mo.disconnect(); });
mo.observe(document.documentElement, {childList: true, subtree: true});
if (document.readyState === 'complete') mount(); else window.addEventListener('load', mount);
})();
