/* Liên kết hai chiều Chu kỳ ngành <-> Bức tranh ngành (12/2026; research-audit/LINK_DESIGN.md).
   Nạp ĐỘNG từ sector-cycle.js / power-cycle.js (cùng thư mục app/, cùng ?v=). Xuất window.CycleLink.
   Thuận: chỉ báo chu kỳ có source_chart -> "Xem chart gốc" -> mở đúng tab/sub-tab, cuộn tới thẻ chart, nháy fs-flash. Deep link: ?chart=<id|data-block-id>&from=cy#<tab thật>.
   Nghịch: thẻ chart gốc nhận liên kết "Chu kỳ ngành" -> ?cy=<view>&ind=<id>#<tab chu kỳ>.
   Tab/sub-tab suy ra từ DOM lúc chạy (el.closest('.majorpane')); trường tab/sub trong dữ liệu chỉ là gợi ý. Thiếu chart trong DOM: không hiện liên kết, không lỗi. */
(() => {
'use strict';
if (window.CycleLink) return;
const arr = v => Array.isArray(v) ? v : v ? [v] : [];
const REG = {key: null, tab: 'mt15', items: [], goto: null, label: 'Chu kỳ ngành'};
const here = s => !s.page || location.pathname.toLowerCase().includes('/' + String(s.page).toLowerCase() + '/');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const visible = n => !!n && n.getClientRects().length > 0;

// Thẻ nằm trong vùng bị ẩn vĩnh viễn (vd. details.of-rest "thẻ cũ" display:none !important) thì không phải đích: pane, sub-pane, details đóng... có thể bật lại, còn display:none ở tổ tiên khác thì không.
const TOGGLE = '.majorpane,.pane-subpane,.supply-pane,#geo-pane-vn,#geo-pane-world,.inventory-group>.card,.pp-pane,.of-pane';
function permHidden(card) {
  for (let n = card.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).display === 'none' && !n.matches(TOGGLE)) return true;
  return false;
}
// Tìm chart gốc trong DOM (bỏ qua bản bị ẩn vĩnh viễn): mảng spec thì dùng cái đầu tiên tồn tại.
function locate(spec) {
  for (const s of arr(spec)) {
    if (!s || !here(s)) continue;
    const hosts = [];
    if (s.el) hosts.push(document.getElementById(s.el));
    if (s.block) hosts.push(document.querySelector('[data-block-id="' + String(s.block).replace(/["\\]/g, '\\$&') + '"]'));
    for (const host of hosts) { if (!host) continue; const card = host.closest('.card,.viz-block') || host; if (!permHidden(card)) return {host, card, spec: s}; }
  }
  return null;
}
const realTab = card => card.closest('.majorpane')?.dataset.tab || null;
function showTab(tab) {
  if (!tab) return;
  try { if (typeof window.showMajorTab === 'function') window.showMajorTab(tab); } catch (e) { /* router của trang tự xử lý */ }
  const pane = document.getElementById('pane-' + tab);
  if (pane && pane.hidden) document.querySelector('.majortabbtn[data-tab="' + tab + '"]')?.click();
}
// Mở mọi lớp ẩn bao quanh thẻ, từ ngoài vào trong: details đóng, và panel [hidden] có nút điều khiển (#<id>-tab hoặc [aria-controls=<id>]):
// sub-pane (.pane-subpane/.pp-pane/.of-pane), .supply-pane, #geo-pane-*, nhóm kho... như catalyst-board.js nhưng không phụ thuộc tên lớp.
function openAncestors(card) {
  const anc = []; for (let n = card.parentElement; n && n !== document.body; n = n.parentElement) anc.push(n);
  anc.reverse().forEach(n => {
    if (n.tagName === 'DETAILS') { n.open = true; return; }
    if (!n.hidden || !n.id || n.classList.contains('majorpane')) return;
    (document.getElementById(n.id + '-tab') || document.querySelector('[aria-controls="' + n.id.replace(/["\\]/g, '\\$&') + '"]'))?.click();
  });
  if (card.hidden && card.id) document.querySelector('[aria-controls="' + card.id + '"]')?.click();
}
// Cuộn + nháy một thẻ (cls: fs-flash cho thẻ chart gốc, cy-flash cho thẻ chỉ báo chu kỳ).
function focusCard(card, cls) {
  if (!card) return;
  card.setAttribute('data-cl-target', '');
  openAncestors(card);
  const go = () => { card.scrollIntoView({block: card.getBoundingClientRect().height > innerHeight * 0.7 ? 'start' : 'center', behavior: 'smooth'}); };
  requestAnimationFrame(() => { go(); card.classList.remove(cls); void card.offsetWidth; card.classList.add(cls); setTimeout(() => card.classList.remove(cls), 1700);
    try { card.setAttribute('tabindex', '-1'); card.focus({preventScroll: true}); } catch (e) { /* không focus được */ } });
  setTimeout(() => { const r = card.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight - 60) go(); }, 500);  // chart dựng muộn làm lệch vị trí
}

/* ---------- thuận: tới chart gốc ---------- */
let waitMo = null;
function stopWait() { waitMo?.disconnect(); waitMo = null; }
function arrive(loc, hintTab) {
  const t = realTab(loc.card) || hintTab;
  const pane = t && document.getElementById('pane-' + t);
  if (pane ? pane.hidden : !visible(loc.card)) showTab(t);
  if (!visible(loc.card) && hintTab && hintTab !== t) showTab(hintTab);
  focusCard(loc.card, 'fs-flash');
}
function chartUrl(loc, spec, from) {
  const u = new URL(location.href), tab = realTab(loc?.card || document.body) || spec.tab || 'mt1';
  ['cy', 'asof', 'ind', 'ev', 'sub'].forEach(k => u.searchParams.delete(k));
  u.searchParams.set('chart', spec.el || spec.block); if (from) u.searchParams.set('from', from); else u.searchParams.delete('from');
  return u.pathname + u.search + '#' + tab;
}
// Chart dựng động/lười (spec.dynamic + spec.tab, hoặc spec.sub trỏ tới sub-pane đã có trong DOM nhưng chưa dựng chart): chưa có trong DOM cho tới khi tab/sub-tab đích được mở lần đầu; vẫn coi là đích hợp lệ.
const dyn = spec => arr(spec).find(s => s && s.tab && here(s) && (s.dynamic || (s.sub && document.getElementById(String(s.sub))))) || null;
// Mở sub-tab chứa chart dựng lười (nút #<sub>-tab hoặc [aria-controls=<sub>]), như openAncestors làm cho panel [hidden].
function openSub(s) { const id = s && s.sub; if (!id) return; (document.getElementById(id + '-tab') || document.querySelector('[aria-controls="' + String(id).replace(/["\\]/g, '\\$&') + '"]'))?.click(); }
function reveal(spec, o = {}) {
  const list = arr(spec), loc = locate(list), hint = (loc?.spec || dyn(list) || list[0] || {}).tab;
  if (o.push) { const s = loc?.spec || dyn(list) || list[0] || {}; try { history.pushState({cl: 1, chart: s.el || s.block, from: o.from || ''}, '', chartUrl(loc, s, o.from)); } catch (e) { /* file:// */ } }
  if (loc) { arrive(loc, hint); return true; }
  showTab(hint); openSub(dyn(list) || list.find(s => s && here(s))); stopWait();
  const t0 = performance.now(); let q = false;
  waitMo = new MutationObserver(() => {
    if (q) return; if (performance.now() - t0 > 6000) { stopWait(); return; }
    q = true; requestAnimationFrame(() => { q = false; const l = locate(list); if (l) { stopWait(); arrive(l, hint); } });
  });
  waitMo.observe(document.body, {childList: true, subtree: true}); setTimeout(stopWait, 6000);
  return false;
}

/* ---------- nghịch: tới chỉ báo trong tab chu kỳ ---------- */
function revealCycle(id, o = {}) {
  const it = REG.items.find(x => x.id === id);
  if (!it || typeof REG.goto !== 'function') return false;
  REG.goto(id, o.push !== false); return true;
}

/* ---------- gắn liên kết ---------- */
const hrefFwd = it => { const l = locate(it.source_chart); return chartUrl(l, l?.spec || dyn(it.source_chart) || arr(it.source_chart)[0] || {}, 'cy'); };
const hrefBack = it => { const u = new URL(location.href); ['chart', 'from', 'asof', 'ev', 'sub'].forEach(k => u.searchParams.delete(k)); if (it.view) u.searchParams.set('cy', it.view); u.searchParams.set('ind', it.id); return u.pathname + u.search + '#' + REG.tab; };
// Thẻ chỉ báo chu kỳ tự dựng <a data-cl-fwd="<id>" hidden> (host không phụ thuộc thứ tự nạp); refresh() hiện liên kết khi chart gốc có trong DOM.
function refresh() {
  document.querySelectorAll('a[data-cl-fwd]').forEach(a => {
    const it = REG.items.find(x => x.id === a.dataset.clFwd), l = it && locate(it.source_chart), ok = !!(l || (it && dyn(it.source_chart)));
    a.hidden = !ok;
    if (ok) { const t = l ? (l.spec.label || l.card.querySelector('.chart-title')?.childNodes[0]?.textContent?.trim()) : (dyn(it.source_chart).label || ''); a.href = hrefFwd(it); a.title = [t ? 'Chart gốc: ' + t : 'Chart gốc trong Bức tranh ngành', it.transform_note].filter(Boolean).join('. '); }
  });
  const by = new Map();
  REG.items.forEach(it => { const l = it.source_chart && locate(it.source_chart); if (!l) return; if (!by.has(l.card)) by.set(l.card, []); by.get(l.card).push(it); });
  by.forEach((its, card) => {
    if (card.dataset.clDone === its.map(i => i.id).join(',')) return;
    card.querySelectorAll('.cl-back').forEach(n => n.remove()); card.dataset.clDone = its.map(i => i.id).join(',');
    const mk = (it, txt) => { const a = document.createElement('a'); a.className = 'chart-insight-action cl-back'; a.dataset.clBack = it.id; a.href = hrefBack(it); a.textContent = txt; a.title = REG.label + ': ' + (it.label || it.id); return a; };
    const nodes = its.length <= 3 ? its.map(it => mk(it, its.length === 1 ? REG.label : REG.label + ': ' + (it.label || it.id))) : [mk(its[0], REG.label + ' (' + its.length + ')')];
    const actions = card.querySelector('.chart-card-actions');
    if (actions) nodes.forEach(n => actions.append(n));
    else { const w = document.createElement('div'); w.className = 'cl-back-row'; nodes.forEach(n => w.append(n)); const line = card.querySelector('.chart-source-line'); if (line) line.append(w); else card.append(w); }
  });
}
let obs = null, obsT = null;
function watch() {
  refresh(); if (obs) return;
  let q = false; obs = new MutationObserver(() => { if (q) return; q = true; setTimeout(() => { q = false; refresh(); }, 250); });
  obs.observe(document.body, {childList: true, subtree: true});
  obsT = setTimeout(() => { obs?.disconnect(); obs = null; refresh(); }, 10000);
}
function register(r) {
  Object.assign(REG, r, {items: arr(r.items).filter(x => x && x.id && x.source_chart)});
  watch(); [1500, 3500].forEach(ms => setTimeout(refresh, ms));
}

// Chart dựng lười xuất hiện sau khi người dùng mở tab/sub-tab: đếm lại liên kết thuận sau mỗi lần bấm nút tab.
document.addEventListener('click', e => { if (e.target.closest?.('.majortabbtn,.tabbtn,[role="tab"]')) [500, 1800, 4000].forEach(ms => setTimeout(refresh, ms)); });
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const f = e.target.closest?.('a[data-cl-fwd]'), b = e.target.closest?.('a[data-cl-back]');
  if (f) { const it = REG.items.find(x => x.id === f.dataset.clFwd); if (it) { e.preventDefault(); reveal(it.source_chart, {push: true, from: 'cy'}); } }
  else if (b) { e.preventDefault(); revealCycle(b.dataset.clBack, {push: true}); }
});

// Tải lạnh ?chart= và Forward/Back tới mục có ?chart=: cuộn lại (không pushState).
function fromUrl(cold) {
  const c = new URL(location.href).searchParams.get('chart'); if (!c) return;
  const spec = [{el: c}, {block: c}], loc = locate(spec);
  if (!cold && loc) { const t = realTab(loc.card); if (t && location.hash && location.hash !== '#' + t) return; }
  reveal(spec, {push: false});
}
addEventListener('popstate', () => setTimeout(() => fromUrl(false), 60));
const boot = () => { fromUrl(true); setTimeout(() => { const c = new URL(location.href).searchParams.get('chart'), l = c && locate([{el: c}, {block: c}]); if (l && !visible(l.card)) fromUrl(true); }, 3500); };
if (document.readyState === 'complete') setTimeout(boot, 300); else addEventListener('load', () => setTimeout(boot, 300), {once: true});

window.CycleLink = {register, locate, reveal, revealCycle, refresh, focusCard, openAncestors};
})();
