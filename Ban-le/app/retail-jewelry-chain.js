/* Bán lẻ › Bức tranh ngành › Trang sức: chuỗi giá trị ngành vàng bạc, đá quý & trang sức — bản gọn (01/12/2026).
   Dữ liệu: window.RETAIL_JEWELRY_CHAIN (data/retail-jewelry-chain.js). Mỗi luồng một hàng 4 ô (nguồn → chế tác → sản phẩm → thương hiệu),
   mũi tên giữa các ô; chi tiết quy trình ở tooltip. Nút lọc làm mờ hàng không liên quan. Cuối sơ đồ: vòng tái chế, kênh bán, hỗ trợ. */
(() => {
'use strict';
const D = window.RETAIL_JEWELRY_CHAIN, host = document.getElementById('blJwChain');
if (!D?.rows || !host || document.body.dataset.pkg) return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const cell = ([txt, tip], cls = '') => `<div class="jc-cell ${cls}" title="${esc(tip || '')}">${esc(txt)}</div>`;
const chips = bs => `<div class="jc-cell jc-br">${bs.map(b => `<span>${esc(b)}</span>`).join('')}</div>`;
host.innerHTML = `<div class="jc">
  <div class="jw-filter" role="group" aria-label="Lọc theo luồng"><button type="button" data-l="" aria-pressed="true">Tất cả</button>${D.rows.map(r => `<button type="button" data-l="${r.k}" aria-pressed="false" style="--c:${r.c}"><i></i>${esc(r.t)}</button>`).join('')}</div>
  <div class="jc-grid">
    <div class="jc-h"></div>${D.cols.map(c => `<div class="jc-h">${esc(c)}</div>`).join('')}
    ${D.rows.map(r => `<div class="jc-row" data-l="${r.k}" style="--c:${r.c}"><div class="jc-lane">${esc(r.t)}</div>${cell(r.src)}${cell(r.make, r.set ? 'set' : '')}${cell([r.prod])}${chips(r.brands)}</div>`).join('')}
    <div class="jc-row lux" data-l="gold nat lab gem"><div class="jc-lane">${esc(D.luxury.t)}</div><div class="jc-cell span2 muted">${esc(D.luxury.note)}</div><div class="jc-cell muted">Trang sức cao cấp, xa xỉ</div>${chips(D.luxury.brands)}</div>
  </div>
  <p class="jc-set"><i></i>${esc(D.setNote)}</p>
  <div class="jc-foot">
    <div class="jc-loop"><b>Vòng tái chế vàng</b>${D.recycle.map(s => `<span>${esc(s)}</span>`).join('<i>→</i>')}</div>
    <div><b>Kênh đầu ra</b>${D.channels.map(s => `<span>${esc(s)}</span>`).join('')}</div>
    <div><b>Hỗ trợ</b>${D.support.map(s => `<span>${esc(s)}</span>`).join('')}</div>
  </div>
</div>`;
host.querySelectorAll('.jw-filter button').forEach(b => b.addEventListener('click', () => {
  const l = b.dataset.l; host.querySelectorAll('.jw-filter button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  host.querySelectorAll('.jc-row').forEach(r => r.classList.toggle('dim', !!l && !r.dataset.l.split(' ').includes(l)));
  host.querySelector('.jc-loop').classList.toggle('dim', !!l && l !== 'gold');
}));
const card = host.closest('.card');
if (card && !card.querySelector(':scope>.pw-src')) { const n = document.createElement('div'); n.className = 'pw-src'; n.innerHTML = 'Nguồn: ' + (D.sourceUrl ? `<a href="${esc(D.sourceUrl)}" target="_blank" rel="noopener">${esc(D.source)}</a>` : esc(D.source)); n.dataset.tidied = n.innerHTML; card.append(n); }
})();
