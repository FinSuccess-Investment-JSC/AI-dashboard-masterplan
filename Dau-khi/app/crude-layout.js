/* Dầu khí › Bức tranh ngành › Dầu thô toàn cầu: bố cục đồng bộ với Dòng chảy thương mại (06/12/2026, người dùng).
   Khung trang (header, dải ô số .tr-recap, khâu .pp-stage, câu hỏi .pp-panel.pp-q) đã dùng chung với tab Dòng chảy thương mại; phần khác biệt là
   tab kia có thanh viên thuốc (.gf-subnav) chia nhóm. File này thêm đúng thanh đó cho Dầu thô toàn cầu: mỗi khâu (.pp-stage) là một nhóm; bấm viên
   thuốc thì cuộn tới khâu, viên thuốc sáng theo khâu đang xem. KHÔNG ẩn, KHÔNG di chuyển, KHÔNG xóa nội dung nào (dải ô số tab-recap.js chỉ đọc chart
   đang hiện, nên ẩn nhóm sẽ làm mất ô số). Giao diện: window.CrudeLayout = { run(ctx), show(i) }; ctx không bắt buộc. */
(() => {
  'use strict';
  const ROOT_ID = 'of-mt2-crude';
  let state = null;

  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const label = st => { const s = (st.querySelector(':scope > span') || st).textContent.trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

  function mark(i) {
    if (!state || state.idx === i) return;
    state.idx = i;
    [...state.nav.children].forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.classList.toggle('cl-on', k === i); });
    const on = state.nav.children[i]; if (on && state.nav.scrollWidth > state.nav.clientWidth) state.nav.scrollLeft = Math.max(0, on.offsetLeft - (state.nav.clientWidth - on.offsetWidth) / 2);
  }

  function show(i) {
    if (!state) return;
    const st = state.stages[Math.min(Math.max(i | 0, 0), state.stages.length - 1)]; if (!st) return;
    mark(state.stages.indexOf(st));
    try { st.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } catch (e) { st.scrollIntoView(); }
  }

  function run() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return false;
    if (root.dataset.clDone) return true;
    const stages = [...root.querySelectorAll(':scope > .pp-stage')]; if (stages.length < 2) return false;
    root.dataset.clDone = '1'; root.classList.add('cl-crude');
    const nav = el('div', 'gf-subnav cl-groupnav'); nav.setAttribute('aria-label', 'Đi tới nhóm trong Dầu thô toàn cầu');
    stages.forEach((st, k) => {
      const b = el('button', null, `<span>${k + 1}</span> ${label(st)}`); b.type = 'button';
      b.addEventListener('click', () => show(k));
      nav.append(b);
    });
    // Ngay trên khâu đầu tiên (dưới dải ô số), như thanh nhóm của tab Dòng chảy thương mại
    root.insertBefore(nav, stages[0]);
    state = { root, nav, stages, idx: -1 };
    mark(0);
    if ('IntersectionObserver' in window) {
      const vis = new Set();
      const io = new IntersectionObserver(es => {
        es.forEach(e => { const k = stages.indexOf(e.target); if (e.isIntersecting) vis.add(k); else vis.delete(k); });
        // Khâu đang xem = khâu cuối cùng đã chạm vùng trên của màn hình
        const above = stages.map((s, k) => [k, s.getBoundingClientRect().top]).filter(([, t]) => t <= 160).map(([k]) => k);
        mark(above.length ? above[above.length - 1] : 0);
      }, { rootMargin: '-120px 0px -55% 0px', threshold: [0, 1] });
      stages.forEach(s => io.observe(s));
      let tick = 0;
      addEventListener('scroll', () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; if (root.offsetParent === null) return; const above = stages.map((s, k) => [k, s.getBoundingClientRect().top]).filter(([, t]) => t <= 160).map(([k]) => k); mark(above.length ? above[above.length - 1] : 0); }); }, { passive: true });
    }
    return true;
  }

  function boot() {
    if (run()) return;
    const root = document.getElementById(ROOT_ID);
    // Khung được dựng sau khi trang tải: chờ tới khi có khâu rồi chạy một lần
    const mo = new MutationObserver(() => { if (run()) mo.disconnect(); });
    mo.observe(root || document.body, { childList: true, subtree: !root });
    setTimeout(() => mo.disconnect(), 15000);
  }

  window.CrudeLayout = { run, show };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
