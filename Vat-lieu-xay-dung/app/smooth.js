/* Mượt hơn (02/12/2026, đi cùng smooth.css):
   1) Dải giá chạy (.sector-ticker, .fsv-tk…) dừng khi khuất màn hình, chạy lại khi thấy.
   2) Nhớ vị trí cuộn theo từng tab: đổi tab rồi quay lại thì về đúng chỗ đang đọc
      (tab lớn .majortabbtn và tab con trong .ov-nav/.pp-nav). Tab chưa mở lần nào giữ cách cũ. */
(() => {
  'use strict';
  if (window.FsSmooth) return;
  window.FsSmooth = true;

  /* 1 · dải giá */
  const watchTickers = () => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('fs-off', !e.isIntersecting)));
    document.querySelectorAll('.sector-ticker, .fsv-tk, [class*="ticker"]:has(> .ticker-track), .fsv-tk-run').forEach(el => {
      if (el.dataset.fsOff) return; el.dataset.fsOff = '1'; io.observe(el);
    });
  };

  /* 2 · nhớ vị trí cuộn theo tab */
  const pos = new Map();
  const keyOf = btn => btn.id || btn.dataset.target || btn.dataset.tab || btn.textContent.trim();
  const activeIn = group => group && group.querySelector('.active, [aria-selected="true"]');
  document.addEventListener('click', e => {
    const btn = e.target.closest?.('.majortabbtn, .ov-nav .tabbtn, .pp-nav .tabbtn');
    if (!btn || btn.classList.contains('active')) return;
    const group = btn.parentElement, cur = activeIn(group);
    if (cur) pos.set(keyOf(cur), scrollY);
    const want = pos.get(keyOf(btn));
    if (want == null) return;
    // Chờ code của trang đổi tab (và tự cuộn nếu có) xong rồi mới trả về chỗ cũ.
    const go = () => scrollTo({top: want, behavior: 'instant'});
    setTimeout(go, 40); setTimeout(go, 260);
  }, true);

  const boot = window.SectorBoot || window.DienBoot;
  if (boot) boot.add(2200, watchTickers);
  addEventListener('load', watchTickers);
})();
