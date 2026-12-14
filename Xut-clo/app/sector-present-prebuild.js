/* Hóa chất · lớp trình bày: dựng sẵn các sub-tab Bức tranh ngành (xút, clo) để "Cùng số với …" ở Tổng quan vẽ lại được chart.
   Chỉ bấm các nút sẵn có của trang rồi trả về sub-tab và URL ban đầu; không chứa số liệu, không đổi dữ liệu hay mặc định. */
(function () {
  'use strict';
  function run() {
    const tabs = [...document.querySelectorAll('#pane-mt2 .pp-nav .pp-tab[data-sub]')];
    if (!tabs.length || window.__spPrebuilt) return;
    window.__spPrebuilt = true;
    const href = location.href, cur = tabs.find(b => b.classList.contains('active')) || tabs[0];
    ['p4', 'xut', 'clo'].forEach(k => { const b = tabs.find(x => x.dataset.sub === k); if (b && b !== cur) b.click(); });
    if (cur) cur.click();
    try { history.replaceState(history.state, '', href); } catch (_) {}
  }
  if (window.SectorBoot) SectorBoot.add(2040, run); else addEventListener('load', () => setTimeout(run, 0));
})();
