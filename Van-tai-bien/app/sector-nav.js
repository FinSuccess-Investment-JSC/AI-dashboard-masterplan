/* Dầu khí · cụm điều hướng kiểu Stock dashboard (02/12/2026, người dùng gửi ảnh thanh tab Stock dashboard PVS, chốt cho MỌI tab Dầu khí):
   - Cả cụm dính khi cuộn: thanh tab chính (nav.majortabs, vốn đã dính) + "dock" ngay dưới gồm
       1) đường dẫn: Dầu khí › tab lớn › sub-tab › mục/chart đang xem (đổi theo vị trí cuộn);
       2) hàng sub-tab kiểu nút xám liền khối (giống .fin-subnav của Stock): bản sao bấm hộ nút sub-tab thật của tab đang mở,
          không đánh số; thanh sub-tab gốc (.ov-nav, .pp-nav) ẩn đi, vẫn giữ trong DOM cho code cũ;
       3) riêng Tài chính ngành › 02: thanh nhảy nhanh theo khâu (.ol3-jump của oil-listed.js) dời vào đây làm tầng thứ ba.
   - Cuối thanh tab chính: nút bố cục Rộng / 2 cột (Rộng = mọi lưới chart về 1 cột; nhớ localStorage fs_layout_v1) và menu "Danh mục ▾"
     (mọi ngành trong window.FS_SITE_NAV, link qua DashboardSite.href). Theo chart-toolbar.js, ux-flow.js, ux-patterns.js của Stock dashboard. */
(() => {
'use strict';
if (window.OilNav) return; window.OilNav = true;
// Tên ngành ở đầu đường dẫn: <script src="app/sector-nav.js" data-sector-name="…">; mặc định Dầu khí (02/12/2026: dùng chung cho BĐS dân dụng).
const NAME = document.currentScript?.dataset.sectorName || 'Dầu khí';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clean = s => String(s || '').replace(/^\s*\d{2}\s*/, '').replace(/[ⓘ↗]/g, '').replace(/\s+/g, ' ').trim();
// Tên nút sub-tab: bỏ số thứ tự và dòng mô tả nhỏ (nút .ov-nav có tên + mô tả trên hai dòng).
// Nút ẩn thì innerText không xuống dòng: lấy các nút văn bản trực tiếp (tên), bỏ <span> số và <small> mô tả.
const label = b => clean([...b.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && !/^(SPAN|SMALL)$/.test(n.tagName))).map(n => n.textContent).join(' ')) || clean(b.textContent);
const LKEY = 'fs_layout_v1';
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

let dock, crumb, subRow, jumpRow;
const activePane = () => $$('.majorpane').find(p => !p.hidden);
const activeTab = () => $('.majortabbtn.active') || $$('.majortabbtn').find(b => b.getAttribute('aria-selected') === 'true');
const subNav = p => p && (p.querySelector('.ov-nav') || p.querySelector('.pp-nav'));
const subBtns = nav => nav ? [...nav.querySelectorAll('button')].filter(b => b.closest('.ov-nav,.pp-nav') === nav && !b.closest('.pp-subnav')) : [];
const isOn = b => b.getAttribute('aria-selected') === 'true' || b.classList.contains('active') || b.classList.contains('on');

function build() {
  const tabs = $('nav.majortabs'); if (!tabs || dock) return !!dock;
  dock = el('div', 'on-dock'); crumb = el('div', 'on-crumb'); crumb.setAttribute('aria-live', 'polite');
  subRow = el('div', 'on-sub'); subRow.setAttribute('role', 'tablist'); subRow.setAttribute('aria-label', 'Mục con');
  jumpRow = el('div', 'on-jump');
  dock.append(crumb, subRow, jumpRow); tabs.after(dock);
  // Rộng / 2 cột + Danh mục ở cuối thanh tab chính
  const bar = $('.majortabbtn')?.parentElement || tabs;
  const lay = el('span', 'on-layout'); lay.setAttribute('role', 'group'); lay.setAttribute('aria-label', 'Bố cục');
  const mode = get(LKEY) === 'wide' ? 'wide' : '2col'; document.documentElement.classList.toggle('fs-wide', mode === 'wide');
  [['wide', 'Rộng', 'Mỗi chart một hàng'], ['2col', '2 cột', 'Hai chart một hàng']].forEach(([m, t, tip]) => { const b = el('button', '', t); b.type = 'button'; b.title = tip; b.setAttribute('aria-pressed', String(m === mode));
    b.addEventListener('click', () => { set(LKEY, m); document.documentElement.classList.toggle('fs-wide', m === 'wide'); lay.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      setTimeout(() => { window.dispatchEvent(new Event('resize')); Object.values(window.Chart?.instances || {}).forEach(c => { try { c.resize(); } catch (e) {} }); }, 60); });
    lay.append(b); });
  const mb = el('button', 'on-mega-btn', 'Danh mục ▾'); mb.type = 'button'; mb.setAttribute('aria-haspopup', 'dialog'); mb.setAttribute('aria-expanded', 'false');
  const panel = el('div', 'on-mega'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Danh mục ngành');
  const href = it => { try { return it.key && window.DashboardSite?.href ? window.DashboardSite.href(it.key, it.sub ? {sub: it.sub} : undefined) : null; } catch (e) { return null; } };
  const item = it => { const h = href(it); return it.soon || !h ? `<span class="soon">${esc(it.label)}</span>` : `<a href="${esc(h)}${it.hash ? '#' + esc(it.hash) : ''}">${esc(it.label)}</a>`; };
  panel.innerHTML = (window.FS_SITE_NAV?.groups || []).map(g => `<div class="grp"><h4>${esc(g.title)}</h4><div class="items">${g.items.map(it => it.children ? `<div class="it"><b>${esc(it.label)}</b>${it.children.map(item).join('')}</div>` : `<div class="it">${item(it)}</div>`).join('')}</div></div>`).join('') || '<p>Chưa có danh mục.</p>';
  mb.addEventListener('click', e => { e.stopPropagation(); panel.hidden = !panel.hidden; mb.setAttribute('aria-expanded', String(!panel.hidden)); if (!panel.hidden) panel.style.top = (tabs.getBoundingClientRect().bottom + 6) + 'px'; });
  document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== mb) { panel.hidden = true; mb.setAttribute('aria-expanded', 'false'); } });
  bar.append(lay, mb); document.body.append(panel);
  return true;
}

function refresh() {
  if (!build()) return;
  const pane = activePane(), nav = subNav(pane), btns = subBtns(nav);
  // CSS khung ngành ghi display:flex!important cho .pp-nav: ẩn bằng style nội tuyến; canh dock thẳng mép nội dung.
  $$('.majorpane .ov-nav, .majorpane .pp-nav').forEach(n => n.style.setProperty('display', 'none', 'important'));
  align();
  // hàng sub-tab
  const sig = btns.map(b => b.id + (isOn(b) ? '*' : '')).join('|');
  if (subRow.dataset.sig !== sig) {
    subRow.dataset.sig = sig; subRow.replaceChildren();
    btns.forEach(b => { const m = el('button', isOn(b) ? 'on' : '', esc(label(b))); m.type = 'button'; m.setAttribute('role', 'tab'); m.setAttribute('aria-selected', String(isOn(b)));
      m.addEventListener('click', () => { b.click(); const y = (pane.getBoundingClientRect().top + scrollY) - dockBottom() + 2; if (scrollY > y) scrollTo({top: y, behavior: 'instant'}); setTimeout(refresh, 60); setTimeout(refresh, 400); }); subRow.append(m); });
  }
  subRow.hidden = !btns.length;
  // tầng nhảy nhanh (02)
  const jump = $('.ol3-jump'), showJump = !!(jump && jump.offsetParent !== null || (jump && pane?.contains(jump) && !jump.closest('[hidden]')));
  if (jump && jump.parentElement !== jumpRow) jumpRow.append(jump);
  // Thanh lọc của Tài chính ngành › 02 (.pf-cmp-filter, BĐS re-finance.js): dời vào dock để đứng yên khi cuộn (02/12/2026, người dùng).
  const filt = $('.pf-cmp-filter');
  if (filt && filt.parentElement !== jumpRow) { filt.dataset.onHome = filt.closest('.pp-pane,.of-pane,.pane-subpane')?.id || ''; jumpRow.append(filt); }
  const filtOn = !!(filt && filt.dataset.onHome && document.getElementById(filt.dataset.onHome) && !document.getElementById(filt.dataset.onHome).hidden && pane?.contains(document.getElementById(filt.dataset.onHome)));
  if (filt) filt.hidden = !filtOn;
  const listedOn = !!$('#of-mt14-listed:not([hidden]), #of-mt14-companies:not([hidden])') && pane?.dataset.tab === 'mt14';  // 02 có id listed hoặc companies tùy ngành
  if (jump) jump.hidden = !listedOn;
  jumpRow.hidden = !((jump && listedOn) || filtOn);
  crumbText(pane, btns.find(isOn));
}
// 02/12/2026 (người dùng: "squeeze main tab & subtab" như ảnh Stock): dock thẳng mép và cùng bề rộng với khối thanh tab chính, sát ngay dưới.
function align() {
  if (!dock) return; const bar = $('.majortabbtn')?.parentElement; if (!bar) return;
  const r = bar.getBoundingClientRect(), p = dock.parentElement.getBoundingClientRect();
  dock.style.paddingLeft = ''; dock.style.marginLeft = Math.max(0, r.left - p.left) + 'px'; dock.style.width = r.width + 'px';
}
addEventListener('resize', () => align());
const dockBottom = () => dock ? dock.getBoundingClientRect().bottom : 120;
function crumbText(pane, sub) {
  if (!crumb) return;
  const limit = dockBottom() + 24;
  let cur = '';
  if (pane) { const hs = [...pane.querySelectorAll('.ol2-sec h3, .pp-head h2, .pf-sec .pp-ph h3, .card .chart-title, .sectionhead h2')].filter(h => h.offsetParent !== null && !h.closest('[hidden]'));
    hs.forEach(h => { if (h.getBoundingClientRect().top <= limit) cur = clean(h.textContent); }); }
  const tab = clean(activeTab()?.textContent), s = sub ? label(sub) : '';
  const parts = [NAME, tab, s, cur && cur !== s ? cur.slice(0, 70) : ''].filter(Boolean);
  const html = parts.map((x, i) => `<span class="${i === parts.length - 1 ? 'cur' : ''}">${esc(x)}</span>`).join('<i>›</i>');
  if (crumb.innerHTML !== html) crumb.innerHTML = html;
}
let t = 0; const later = (ms = 120) => { clearTimeout(t); t = setTimeout(refresh, ms); };
addEventListener('scroll', () => { if (dock) crumbText(activePane(), subBtns(subNav(activePane())).find(isOn)); }, {passive: true});
document.addEventListener('click', () => later(80), true);
addEventListener('hashchange', () => later(80));
new MutationObserver(ms => { if (ms.some(m => m.type === 'attributes' || m.addedNodes.length)) later(200); }).observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'aria-selected', 'class']});
['oil:frame', 're:frame', 'tx:frame', 'sector:frame'].forEach(ev => addEventListener(ev, () => later(50)));
if (document.readyState === 'complete') later(400); else addEventListener('load', () => later(800));

const css = `
.pv-tcard{display:none!important}/* 02/12/2026 (người dùng): bỏ bảng So sánh theo mô hình kinh doanh và bảng số vận hành / bán hàng & quỹ đất (Dầu khí, BĐS); ẩn, không xóa */
.majorpane .ov-nav,.majorpane .pp-nav{display:none!important}
.on-dock{align-self:flex-start;box-sizing:border-box;position:sticky;top:var(--on-top,56px);z-index:40;margin:0 0 10px;padding:6px 0 6px;background:var(--bg,#f6f7fb);display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left}
.on-crumb{display:flex;align-items:center;gap:6px;min-height:20px;font:600 12px Inter,Arial,sans-serif;color:#596272;overflow:hidden;white-space:nowrap}
.on-crumb span:first-child{font-weight:800;color:#1D2678}.on-crumb i{font-style:normal;color:#C0C6DA}.on-crumb .cur{color:#1D2678;font-weight:700;overflow:hidden;text-overflow:ellipsis}
.on-sub{display:inline-flex;align-self:flex-start;flex-wrap:wrap;gap:2px;padding:2px;background:#F1F3F9;border-radius:9px;max-width:100%}
.on-sub button{border:0;background:transparent;color:#5B6478;border-radius:7px;padding:7px 14px;font:600 13px Inter,Arial,sans-serif;cursor:pointer;white-space:nowrap}
.on-sub button.on{background:#fff;color:#1D2678;box-shadow:0 1px 3px rgba(16,24,64,.14);border-bottom:2px solid #59C5C8}
.on-jump .ol3-jump{position:static!important;margin:0!important;padding:0!important;background:none!important;display:inline-flex!important;flex-wrap:wrap;gap:2px!important;padding:2px!important;background:#F1F3F9!important;border-radius:9px}
.on-jump .ol3-jump button{border:0!important;background:transparent!important;color:#5B6478!important;border-radius:7px!important;padding:5px 11px!important;font:600 12px Inter,Arial,sans-serif!important}
.on-jump .ol3-jump button[aria-current=true]{background:#fff!important;color:#1D2678!important;box-shadow:0 1px 3px rgba(16,24,64,.14)}
.on-jump .pf-cmp-filter{margin:0!important;padding:4px 8px!important;box-shadow:none!important}.on-jump .pf-cmp-filter[hidden]{display:none!important}.on-jump{align-self:stretch}
.on-jump .ol3-jump .ol3-sep,.on-jump .ol3-jump .ol3-tab{display:none!important}
.on-layout{display:inline-flex;align-self:center;margin-left:8px;padding:2px;border:1px solid #dce1e9;border-radius:10px;background:#fff;flex:0 0 auto}
.on-layout button{height:28px;padding:0 10px;border:0;border-radius:8px;background:none;color:#596272;font:600 12.5px Inter,Arial,sans-serif;cursor:pointer}
.on-layout button[aria-pressed=true]{background:#2938A8;color:#fff}
.on-mega-btn{flex:0 0 auto;align-self:center;margin-left:6px;border:0;background:none;color:#1D2678;height:34px;padding:0 10px;font:600 13px Inter,Arial,sans-serif;cursor:pointer;white-space:nowrap}
.on-mega-btn[aria-expanded=true]{color:#2938A8;text-decoration:underline}
.on-mega{position:fixed;left:50%;transform:translateX(-50%);z-index:60;width:min(1100px,calc(100vw - 32px));max-height:min(70vh,640px);overflow:auto;background:#fff;border:1px solid #dce1e9;border-radius:18px;box-shadow:0 24px 60px rgba(16,24,64,.22);padding:20px 22px;font:13px Inter,Arial,sans-serif}
.on-mega h4{margin:0 0 10px;font:600 12px/1.4 Inter,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#596272}
.on-mega .grp+.grp{margin-top:18px}.on-mega .items{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px 12px}
.on-mega .it{display:flex;flex-direction:column;gap:2px}.on-mega .it b{font-weight:700;color:#1D2678;margin-top:2px}.on-mega a{color:#1B2340;text-decoration:none;padding:4px 6px;border-radius:6px}.on-mega a:hover{background:#F1F3F9}.on-mega .soon{color:#a0a7b8;padding:4px 6px}
html.fs-wide :is(.of-body,.ol3-grid,.pv-grid,.ol2-grid,.grid.two,.pf-g2,.grid.g2){grid-template-columns:1fr!important}
@media(max-width:1099px){.on-layout{display:none}}
html[data-theme=dark] .on-dock{background:#0b1030}html[data-theme=dark] .on-sub,html[data-theme=dark] .on-jump .ol3-jump{background:#18204A!important}
html[data-theme=dark] .on-sub button.on,html[data-theme=dark] .on-jump .ol3-jump button[aria-current=true]{background:#2938A8!important;color:#fff!important}
html[data-theme=dark] .on-layout,html[data-theme=dark] .on-mega{background:#131a3d;border-color:#2c3670;color:#dfe6f7}html[data-theme=dark] .on-mega a{color:#dfe6f7}`;
const st = el('style'); st.textContent = css; document.head.append(st);
// top của dock = đáy thanh tab chính đang dính
const top = () => { const m = $('nav.majortabs'); if (!m) return; const cs = getComputedStyle(m); document.documentElement.style.setProperty('--on-top', ((parseFloat(cs.top) || 0) + m.offsetHeight) + 'px'); };
addEventListener('resize', top); setTimeout(top, 600); setTimeout(top, 2000);
})();
