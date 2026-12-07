/* Nguồn cung khí (Điện › Bức tranh ngành › Nhiệt điện khí › sub-tab 2): khung 2 phần lồng — Khí trong nước (khí đồng hành & khí mỏ), LNG nhập khẩu.
   window.GasSupply.mount(host) do power-picture.js gọi khi mở sub-tab lần đầu (không còn tab lớn #pane-mtgas).
   Sub-tab LNG do gas-lng.js gắn qua window.GasLng.mount(root). */
(() => {
  'use strict';
  let built = false;
  function build(pane) {
    const D = window.GasCore; if (!D || built) return; built = true;
    pane.classList.add('gas-root'); pane.innerHTML = '';
    const wrap = D.h('div', 'gas-wrap'), bar = D.h('div', 'supply-tabs pane-subtabs pp-gas-subtabs gas-subtabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Nguồn cung khí');
    const subs = [['Khí trong nước (khí đồng hành & khí mỏ)', 'Sản lượng, khả năng cấp khí, PM3–CAA, dự án khí mới', 'GasDomestic'], ['LNG nhập khẩu', 'Nhập khẩu, tiếp nhận, tái hóa và bù đắp khí nội địa', 'GasLng']], panes = [], btns = [];
    subs.forEach(([vi, en, mod], i) => {
      const b = D.h('button', 'tabbtn', D.esc(vi)); b.type = 'button'; b.title = en; b.setAttribute('role', 'tab'); b.id = 'gas-sub-' + i + '-tab';
      const p = D.h('div', 'pane-subpane pp-gas-subpane gas-subpane'); p.id = 'gas-sub-' + i; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; p.dataset.mod = mod;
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
  window.GasSupply = { mount: build };
})();
