/* Bán lẻ › Bức tranh ngành › 04 Hàng tiêu dùng nhanh › 4.1 Chuỗi giá trị ngành FMCG (03/12/2026).
   Dữ liệu: window.RETAIL_FMCG_CHAIN (data/retail-fmcg-chain.js). Vẽ: lưới 4 cột HTML + SVG nối vuông góc bo góc (tự tính lại theo
   vị trí node khi đổi cỡ). Hover/focus: node + đường kề sáng, phần khác mờ nhẹ. Đường nét đứt = luồng dữ liệu, không phải hàng hóa. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'retail' || document.body.dataset.pkg) return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function render(host, D) {
  host.className = 'fc cl-wide-src';
  host.setAttribute('role', 'figure');
  host.setAttribute('aria-label', 'Chuỗi giá trị ngành hàng tiêu dùng nhanh: nguyên liệu, sản xuất và thương hiệu, phân phối, tiêu thụ');
  const chip = c => typeof c === 'string' ? `<span class="fc-c">${esc(c)}</span>` : `<span class="fc-c${c.l ? ' fc-l' : ''}" title="${esc(c.n || c.t)}">${esc(c.t)}</span>`;
  const node = (n, cls) => `<div class="fc-n ${cls}" data-k="${n.k}" tabindex="0"><b>${esc(n.t)}</b>${n.d ? `<span class="fc-d">${esc(n.d)}</span>` : ''}${n.co ? `<div class="fc-cs">${n.co.map(chip).join('')}</div>` : ''}</div>`;
  const H = D.columns.map(([k, t], i) => `<div class="fc-hd" style="grid-column:${i * 2 + 1}">${esc(t)}</div>`).join('');
  host.innerHTML = `<div class="fc-map">${H}
    <div class="fc-col fc-c1">${D.upstream.map(n => node(n, 'fc-up')).join('')}</div>
    <div class="fc-col fc-c2"><div class="fc-prod" data-k="prod">${D.products.map(n => node(n, 'fc-pr')).join('')}
      <div class="fc-models">${D.models.map(m => `<span>${esc(m)}</span>`).join('')}</div></div></div>
    <div class="fc-col fc-c3">${D.channels.map(n => node(n, 'fc-ch')).join('')}</div>
    <div class="fc-col fc-c4">${D.markets.map(n => node(n, 'fc-mk')).join('')}</div>
    <svg class="fc-svg" aria-hidden="true"></svg></div>
    <div class="fc-sup"><small>Hệ sinh thái hỗ trợ</small>${D.support.map(s => `<span>${esc(s)}</span>`).join('')}</div>
    <div class="fc-leg"><span><i class="fc-lg-l"></i>mã niêm yết tại Việt Nam</span><span><i class="fc-lg-u"></i>doanh nghiệp chưa niêm yết, FDI</span><span><i class="fc-lg-g"></i>dòng hàng hóa</span><span><i class="fc-lg-d"></i>dòng dữ liệu</span></div>
    <p class="fc-src">${esc(D.source)}</p>`;
  const map = host.querySelector('.fc-map'), svg = host.querySelector('.fc-svg');
  // Cạnh logic: upstream → prod; prod → kênh; kênh → thị trường.
  const E = [...D.upstream.map(u => [u.k, 'prod']), ...D.channels.map(c => ['prod', c.k]), ...D.channels.flatMap(c => c.to.map(m => [c.k, m]))];
  const keyOf = k => D.products.some(p => p.k === k) ? 'prod' : k;
  const draw = () => {
    if (getComputedStyle(svg).display === 'none') return;
    const R = map.getBoundingClientRect(); if (!R.width) return;
    const bx = k => { const r = map.querySelector(`[data-k="${k}"]`).getBoundingClientRect(); return {l: r.left - R.left, r: r.right - R.left, t: r.top - R.top, b: r.bottom - R.top, y: (r.top + r.bottom) / 2 - R.top}; };
    const orth = pts => { // đường gấp khúc vuông góc, bo góc 6px
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i - 1], [x, y] = pts[i], [x2, y2] = pts[i + 1];
        const r = Math.min(6, Math.abs(x - x0) / 2 || 6, Math.abs(y - y0) / 2 || 6, Math.abs(x2 - x) / 2 || 6, Math.abs(y2 - y) / 2 || 6);
        const ax = x - Math.sign(x - x0) * r, ay = y - Math.sign(y - y0) * r, bxx = x + Math.sign(x2 - x) * r, byy = y + Math.sign(y2 - y) * r;
        d += `L${ax} ${ay}Q${x} ${y} ${bxx} ${byy}`;
      }
      const e = pts.at(-1); return d + `L${e[0]} ${e[1]}`;
    };
    const P = bx('prod'), mid = (a, b) => (a + b) / 2;
    const paths = E.map(([a, b]) => {
      const A = bx(a), B = bx(b), x = mid(A.r, B.l);
      const y1 = a === 'prod' ? P.y : A.y, y2 = b === 'prod' ? P.y : B.y;
      const pts = Math.abs(y1 - y2) < 1 ? [[A.r + 2, y1], [B.l - 4, y2]] : [[A.r + 2, y1], [x, y1], [x, y2], [B.l - 4, y2]];
      return `<path class="fc-e" data-a="${a}" data-b="${b}" d="${orth(pts)}" marker-end="url(#fcA)"/>`;
    }).join('');
    // Dòng dữ liệu: dưới cột tiêu thụ → chạy ngược dưới sơ đồ → vào đáy khối sản xuất.
    const M = bx(D.markets.at(-1).k), yb = Math.max(M.b, P.b, bx(D.channels.at(-1).k).b) + 18, xm = mid(M.l, M.r), xp = mid(P.l, P.r);
    const fb = orth([[xm, M.b + 2], [xm, yb], [xp, yb], [xp, P.b + 5]]);
    svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); svg.setAttribute('width', R.width); svg.setAttribute('height', R.height);
    svg.innerHTML = `<defs><marker id="fcA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#9aa2b6"/></marker>
      <marker id="fcAa" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#3b4ab8"/></marker>
      <marker id="fcAd" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8a7fb8"/></marker></defs>
      ${paths}<path class="fc-fb" d="${fb}" marker-end="url(#fcAd)"/><text class="fc-fbt" x="${mid(xm, xp)}" y="${yb - 5}" text-anchor="middle">${esc(D.feedback)}</text>`;
  };
  // k = khóa logic (nhóm sản phẩm quy về 'prod'); hp = nhóm sản phẩm đang rê (chỉ nhóm đó sáng trong khối sản xuất).
  const mark = (k, hp) => {
    map.classList.toggle('fc-on', !!k);
    const on = new Set(k ? [k] : []), es = [];
    if (k) E.forEach(([a, b], i) => { if (a === k || b === k) { on.add(a); on.add(b); es.push(i); } });
    map.querySelectorAll('[data-k]').forEach(n => { const dk = n.dataset.k;
      n.classList.toggle('act', !!k && (on.has(dk) || (n.classList.contains('fc-pr') && on.has('prod') && (!hp || dk === hp)))); });
    svg.querySelectorAll('.fc-e').forEach((p, i) => p.classList.toggle('act', es.includes(i)));
  };
  const pick = e => { const n = e.target.closest?.('[data-k]'), k = n?.dataset.k || null; mark(k ? keyOf(k) : null, k && keyOf(k) === 'prod' && k !== 'prod' ? k : null); };
  map.addEventListener('pointerover', pick); map.addEventListener('focusin', pick);
  map.addEventListener('pointerleave', () => mark(null)); map.addEventListener('focusout', () => mark(null));
  draw();
  if ('ResizeObserver' in window) { let w0 = 0, h0 = 0; new ResizeObserver(() => { const w = map.clientWidth, h = map.clientHeight; if (w && (Math.abs(w - w0) > 2 || Math.abs(h - h0) > 2)) { w0 = w; h0 = h; draw(); } }).observe(map); }
}
const go = () => { const h = document.getElementById('blFmcgChain'), D = window.RETAIL_FMCG_CHAIN; if (!h || !D) return; render(h, D); };
document.addEventListener('DOMContentLoaded', go, {once: true});
})();
