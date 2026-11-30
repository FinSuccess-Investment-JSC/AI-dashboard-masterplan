/* Gọn trang (30/11/2026, người dùng yêu cầu cho mọi ngành): bỏ tab "Nguồn dữ liệu" (#mt8) và các khối thu gọn "Nguồn …"
   (Nguồn dữ liệu, kỳ quan sát và độ tin cậy · Nguồn bảng so sánh tài chính · Nguồn của dữ liệu doanh nghiệp · Nguồn & định nghĩa).
   Giữ dòng "Nguồn:" dưới từng chart. Mẫu chung, chép vào mọi gói bằng scripts/sync_site_sidebar.py; CSS đi kèm ở site-tidy.css. */
(() => {
  'use strict';
  const SRC = /^\s*Nguồn/i;
  function tidy() {
    document.querySelectorAll('.majorpane[data-tab="mt8"]').forEach(p => p.remove());
    document.querySelectorAll('[data-tab="mt8"]').forEach(b => { if (SRC.test(b.textContent) || /Sources/i.test(b.textContent)) b.remove(); });
    document.querySelectorAll('details > summary').forEach(s => { if (SRC.test(s.textContent)) s.parentElement.remove(); });
    // Link cũ #mt8 (tab đã bỏ): về Tổng quan.
    if (location.hash === '#mt8') document.querySelector('[data-tab="mt1"]')?.click();
  }
  let t = 0;
  const run = () => { clearTimeout(t); t = setTimeout(tidy, 60); };
  const start = () => { tidy(); new MutationObserver(run).observe(document.body, {childList: true, subtree: true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
