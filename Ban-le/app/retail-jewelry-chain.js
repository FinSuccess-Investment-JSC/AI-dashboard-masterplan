/* Bán lẻ › Bức tranh ngành › Trang sức: sơ đồ chuỗi giá trị ngành vàng bạc, đá quý & trang sức (01/12/2026).
   Dữ liệu: window.RETAIL_JEWELRY_CHAIN (data/retail-jewelry-chain.js). Lưới 4 cột (cột 2 chia 2a theo luồng · 2b chế tác kim hoàn),
   đường nối SVG vuông góc có mũi tên, màu theo luồng; lọc theo luồng làm mờ phần không liên quan, giữ nguyên vị trí;
   vòng tái chế nét đứt dưới sơ đồ; thanh hệ sinh thái hỗ trợ. Màn hẹp: cuộn ngang trong khung. */
(() => {
'use strict';
const D = window.RETAIL_JEWELRY_CHAIN, host = document.getElementById('blJwChain');
if (!D || !host || document.body.dataset.pkg) return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const COL = {'1': 1, '2a': 2, '2b': 3, '3': 4, '4': 5}, LC = Object.fromEntries(D.lanes.map(l => [l[0], l[2]]));
const main = n => LC[n.lanes[0]] || '#6b7486';
const nodeHtml = n => {
  const c = n.lanes.length > 3 ? '#3D4352' : main(n);
  return `<div class="jw-node${n.band ? ' band' : ''}" id="jw-${n.id}" data-lanes="${n.lanes.join(' ')}" style="grid-column:${COL[n.col]};grid-row:${n.row} / span ${n.rows || 1};--c:${c}" title="${esc(n.tip || '')}">
    <h5>${esc(n.title)}</h5>
    ${n.steps ? `<p class="jw-steps">${n.steps.map(s => `<span>${esc(s)}</span>`).join('<i>→</i>')}</p>` : ''}
    ${n.items ? `<ul>${n.items.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${n.chips ? `<p class="jw-chips">${n.chips.map(([t, note]) => `<span${note ? ` title="${esc(note)}"` : ''}>${esc(t)}${note ? `<small>${esc(note)}</small>` : ''}</span>`).join('')}</p>` : ''}
  </div>`;
};
host.innerHTML = `<div class="jw">
  <div class="jw-filter" role="group" aria-label="Lọc theo luồng"><button type="button" data-l="" aria-pressed="true">Tất cả</button>${D.lanes.map(([k, t, c]) => `<button type="button" data-l="${k}" aria-pressed="false" style="--c:${c}"><i></i>${esc(t)}</button>`).join('')}</div>
  <div class="jw-scroll"><div class="jw-wrap">
    <div class="jw-head"><span style="grid-column:1">${esc(D.cols[0][1])}</span><span style="grid-column:2 / span 2">${esc(D.cols[1][1])}</span><span style="grid-column:4">${esc(D.cols[2][1])}</span><span style="grid-column:5">${esc(D.cols[3][1])}</span></div>
    <div class="jw-grid">${D.nodes.map(nodeHtml).join('')}<svg class="jw-svg" aria-hidden="true"></svg></div>
    <div class="jw-recycle"><b>Vòng tuần hoàn nguyên liệu</b>${D.recycle.map(s => `<span>${esc(s)}</span>`).join('<i>→</i>')}</div>
  </div></div>
  <div class="jw-support"><b>Hệ sinh thái hỗ trợ</b>${D.support.map(([t, w]) => `<span>${esc(t)}${w ? `<small>${esc(w)}</small>` : ''}</span>`).join('')}</div>
</div>`;
const grid = host.querySelector('.jw-grid'), svg = host.querySelector('.jw-svg'), wrap = host.querySelector('.jw-wrap');

function draw() {
  const g = grid.getBoundingClientRect(); if (!g.width) return;
  const R = id => { const r = document.getElementById('jw-' + id)?.getBoundingClientRect(); return r && {l: r.left - g.left, r: r.right - g.left, t: r.top - g.top, b: r.bottom - g.top, y: r.top - g.top + Math.min(r.height / 2, 28)}; };
  svg.setAttribute('width', g.width); svg.setAttribute('height', g.height + 46); svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height + 46}`);
  const colors = [...new Set(Object.values(LC).concat('#3D4352'))];
  let out = `<defs>${colors.map((c, i) => `<marker id="jw-m${i}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="${c}"/></marker>`).join('')}</defs>`;
  const mk = c => `url(#jw-m${colors.indexOf(c)})`;
  D.edges.forEach(([a, b, lanes]) => {
    const s = R(a), t = R(b); if (!s || !t) return;
    const c = lanes.length > 3 ? '#3D4352' : LC[lanes[0]], x1 = s.r, y1 = s.y, x2 = t.l - 2, y2 = t.y, mx = t.l - 9;
    const d = Math.abs(y1 - y2) < 2 ? `M${x1},${y1} H${x2}` : `M${x1},${y1} H${mx} V${y2} H${x2}`;
    out += `<path class="jw-e" data-lanes="${lanes.join(' ')}" d="${d}" stroke="${c}" marker-end="${mk(c)}"/>`;
  });
  // Vòng tái chế: từ Kênh đầu ra xuống dưới, sang trái, lên nguồn vàng trong nước.
  const ch = R('ch'), a2 = R('a2');
  if (ch && a2) out += `<path class="jw-e jw-loop" data-lanes="gold" d="M${(ch.l + ch.r) / 2},${ch.b} V${g.height + 30} H6 V${a2.y} H${a2.l - 2}" stroke="#B89032" marker-end="${mk('#B89032')}"/>`;
  svg.innerHTML = out; applyFilter();
}
let lane = '';
function applyFilter() {
  host.querySelectorAll('.jw-node').forEach(n => n.classList.toggle('dim', !!lane && !n.dataset.lanes.split(' ').includes(lane)));
  svg.querySelectorAll('.jw-e').forEach(e => e.classList.toggle('dim', !!lane && !e.dataset.lanes.split(' ').includes(lane)));
  host.querySelector('.jw-recycle').classList.toggle('dim', !!lane && lane !== 'gold');
}
host.querySelectorAll('.jw-filter button').forEach(b => b.addEventListener('click', () => {
  lane = b.dataset.l; host.querySelectorAll('.jw-filter button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); applyFilter();
}));
const card = host.closest('.card');
if (card && !card.querySelector(':scope>.pw-src')) { const n = document.createElement('div'); n.className = 'pw-src'; n.innerHTML = 'Nguồn: ' + (D.sourceUrl ? `<a href="${esc(D.sourceUrl)}" target="_blank" rel="noopener">${esc(D.source)}</a>` : esc(D.source)); n.dataset.tidied = n.innerHTML; card.append(n); }
// Thẻ dựng lúc tab Trang sức còn ẩn (bề rộng 0) nên chưa vẽ được đường nối: vẽ lại khi khung hiện ra (bấm tab, cuộn tới, đổi cỡ).
let drawn = 0;
const later = ms => setTimeout(() => { if (!svg.querySelector('.jw-e') || drawn !== Math.round(grid.getBoundingClientRect().width)) { drawn = Math.round(grid.getBoundingClientRect().width); draw(); } }, ms);
draw();
if ('ResizeObserver' in window) new ResizeObserver(() => later(30)).observe(grid);
if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) later(30); }).observe(host);
document.addEventListener('click', e => { if (e.target.closest('[role=tab], .majortabbtn, .pp-tab, a[href^="#"], a[href^="?"]')) { later(120); later(600); } });
window.addEventListener('rf:frame', () => later(60)); window.addEventListener('popstate', () => later(120)); window.addEventListener('load', () => later(300));
})();
