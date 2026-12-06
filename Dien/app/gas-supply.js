/* Tab "Nguồn cung khí" (Dien/): khung 2 sub-tab — Khí trong nước, LNG nhập khẩu. Dựng khi tab được mở lần đầu.
   Sub-tab LNG do gas-lng.js gắn qua window.GasLng.mount(root). */
(() => {
  'use strict';
  const pane = document.getElementById('pane-mtgas'); const D = window.GasCore; if (!pane || !D) return;
  let built = false;
  function build() {
    if (built) return; built = true;
    pane.innerHTML = '';
    const wrap = D.h('div', 'gas-wrap'), bar = D.h('div', 'supply-tabs pane-subtabs gas-subtabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Nguồn cung khí');
    const subs = [['Khí trong nước', 'Domestic Natural Gas', 'GasDomestic'], ['LNG nhập khẩu', 'Imported LNG', 'GasLng']], panes = [], btns = [];
    subs.forEach(([vi, en, mod], i) => {
      const b = D.h('button', 'tabbtn', D.esc(vi)); b.type = 'button'; b.title = en; b.setAttribute('role', 'tab'); b.id = 'gas-sub-' + i + '-tab';
      const p = D.h('div', 'pane-subpane gas-subpane'); p.id = 'gas-sub-' + i; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; p.dataset.mod = mod;
      bar.append(b); btns.push(b); panes.push(p);
    });
    wrap.append(bar, D.timeBar()); panes.forEach(p => wrap.append(p)); pane.append(wrap);
    const mounted = new Set();
    const select = i => {
      panes.forEach((p, k) => { p.hidden = k !== i; btns[k].setAttribute('aria-selected', String(k === i)); btns[k].tabIndex = k === i ? 0 : -1; });
      if (!mounted.has(i)) { mounted.add(i); const m = window[panes[i].dataset.mod]; if (m && m.mount) m.mount(panes[i]); else panes[i].append(D.emptyNote()); }
      window.dispatchEvent(new Event('resize'));
    };
    btns.forEach((b, i) => { b.addEventListener('click', () => select(i)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + btns.length) % btns.length; select(n); btns[n].focus(); }); });
    select(0);
  }
  const active = () => pane.classList.contains('active');
  if (active()) build();
  new MutationObserver(() => { if (active()) build(); }).observe(pane, { attributes: true, attributeFilter: ['class'] });
})();
