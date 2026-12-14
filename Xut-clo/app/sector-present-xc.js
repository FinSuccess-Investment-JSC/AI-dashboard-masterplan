/* Hóa chất · 0.4 Doanh nghiệp niêm yết theo chặng (14/12/2026). Chỉ chép chữ từ sơ đồ 0.1 đang có trên trang
   (mã, tên mắt xích, chặng = tiêu đề cột, trạng thái = nét chip). Không số liệu, không tọa độ nhà máy (repo không có). */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  function build() {
    const body = document.querySelector('#sp-xc-04 .sp-body'), grid = document.querySelector('#xc-ov-map .cf-grid');
    if (!body || !grid || !grid.querySelector('.cf-node .cf-tk')) return false;
    if (body.querySelector('.sp-xc-cos')) return true;
    const heads = [...grid.querySelectorAll('.cf-colh')].map(h => { const m = /^(\d+)\s*\/\s*span\s*(\d+)/.exec(h.style.gridColumn || ''); const c = m ? +m[1] : parseInt(h.style.gridColumn, 10) || 1; return {c0: c, c1: c + (m ? +m[2] : 1), t: h.textContent.trim()}; });
    const stageOf = col => (heads.find(h => col >= h.c0 && col < h.c1) || {}).t || '';
    const map = new Map();
    grid.querySelectorAll('.cf-node').forEach(n => {
      const col = parseInt(n.style.gridColumn, 10) || 0, label = (n.querySelector('.cf-l') || {}).textContent || '', f = (n.querySelector('.cf-f') || {}).textContent || '';
      n.querySelectorAll('.cf-tk').forEach(c => {
        const t = c.dataset.t; if (!t) return;
        const st = c.classList.contains('proj') ? 'Dự án' : c.classList.contains('test') ? 'Thử nghiệm' : 'Đang vận hành';
        if (!map.has(t)) map.set(t, []);
        map.get(t).push({stage: stageOf(col), name: (f ? f + ' · ' : '') + label.trim(), st});
      });
    });
    if (!map.size) return false;
    const box = document.createElement('div'); box.className = 'sp-xc-cos';
    box.innerHTML = [...map].map(([t, rows]) => `<section class="sp-xc-co"><h4>${esc(t)}</h4><ul>${rows.map(r => `<li><small>${esc(r.stage)}</small><span>${esc(r.name)}</span><em class="${r.st === 'Đang vận hành' ? 'op' : 'pl'}">${esc(r.st)}</em></li>`).join('')}</ul></section>`).join('')
      + '<p class="sp-xc-note">Danh mục chép từ sơ đồ 0.1. Trang chưa có tọa độ nhà máy nên không dựng bản đồ vị trí.</p>';
    body.append(box); return true;
  }
  let tries = 0;
  (function tick() { if (build() || ++tries > 60) return; setTimeout(tick, 250); })();
})();
