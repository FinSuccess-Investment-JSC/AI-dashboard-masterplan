/* Lớp trình bày dùng chung cho 16 ngành theo chuẩn Điện (14/12/2026). Tài liệu: sector-presentation-audit/SHARED_LAYER.md.
   Bản gốc: assets/sector-present.js → chép nguyên văn vào <Ngành>/app/sector-present.js. Không sửa riêng từng ngành.

   THUẦN TRÌNH BÀY. Không đọc file dữ liệu, không tính số, không đổi kỳ/series/default. Chỉ:
   - dựng khung (đầu pane, nhãn nhóm, mục đánh số, ô số, selector 2 cấp, link, khối gập) theo window.SP_CONFIG của ngành
     hoặc theo markup .sp-* viết sẵn trong HTML;
   - DỜI node có sẵn (appendChild, không clone, không xóa) vào khung mới;
   - ô số chỉ chép CHỮ đang hiển thị của một ô số/nhãn có sẵn trên trang (data-sp-from), không tạo giá trị;
   - "Cùng số với …" vẽ lại đúng chart đang có từ ChartTypes.model(id) (cùng cơ chế link-twin.js), không chép dữ liệu ra file;
   - link "Xem ở Bức tranh ngành ›" mở đúng tab lớn + tab con của trang (giữ ?sub=/#mtN cũ), không đổi route.
   Trang không khai SP_CONFIG và không có markup .sp-* thì file này không làm gì. */
(() => {
'use strict';
if (window.SectorPresent) return;
const VERSION = '2026-12-14';
const $ = (s, r = document) => { try { return r.querySelector(s); } catch (_) { return null; } };
const $$ = (s, r = document) => { try { return [...r.querySelectorAll(s)]; } catch (_) { return []; } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const arr = v => v == null ? [] : (Array.isArray(v) ? v : [v]);
// Chữ hiển thị của node: bỏ nút (ⓘ, công cụ), chèn khoảng trắng giữa các phần tử con ("126,4" + "tỷ USD" → "126,4 tỷ USD").
const txt = n => {
  if (!n) return '';
  const parts = [];
  const walk = x => {
    if (x.nodeType === 3) { parts.push(x.nodeValue); return; }
    if (x.nodeType !== 1 || x.matches('button, script, style, svg, canvas, .chart-info-button, .ct-switch')) return;
    const gap = x.matches('div, p, li, br, small, .unit, .u, td, th') ? ' ' : '';
    parts.push(gap); x.childNodes.forEach(walk); parts.push(gap);
  };
  n.childNodes.forEach(walk);
  return parts.join('').replace(/\s+/g, ' ').trim();
};
const shown = n => !!n && (n.checkVisibility ? n.checkVisibility() : n.getClientRects().length > 0);
// Khóa tab con như sector-overview.js: data-ov / data-sub / data-section / data-xd-tab / id "...-<khóa>-tab".
const keyOf = b => b.dataset.ov || b.dataset.sub || b.dataset.section || b.dataset.xdTab || b.dataset.tab || (b.id || '').replace(/-tab$/, '').split('-').pop();
const unresolved = new Map(); // op → lý do (để agent kiểm bằng SectorPresent.report())

/* ---------- đặt node ---------- */
// where: {into} | {before} | {after} | {prepend}; trả về false nếu chưa có node mốc.
function place(node, o) {
  const ref = o.before ? $(o.before) : o.after ? $(o.after) : o.prepend ? $(o.prepend) : o.into ? $(o.into) : null;
  if (!ref) return false;
  if (o.before) ref.before(node); else if (o.after) ref.after(node); else if (o.prepend) ref.prepend(node); else ref.append(node);
  return true;
}
const anchorOf = o => o.before || o.after || o.prepend || o.into;

/* ---------- 1 · đầu pane ---------- */
function headHTML(o) {
  const k = String(o.k || ''), m = /^(\S+)\s*·\s*(.*)$/.exec(k);
  const kk = m ? `<b>${esc(m[1])}</b> · ${esc(m[2])}` : esc(k);
  return `<span class="sp-k">${kk}</span><h2 class="sp-q">${esc(o.q || '')}</h2>`
    + (o.back ? `<a class="sp-back sp-link-nav" href="${esc(o.back.href || '?sub=map#mt1')}"${o.back.target ? ` data-sp-target="${esc(o.back.target)}"` : ''}>← ${esc(o.back.text || 'Bản đồ ngành')}</a>` : '')
    + (o.asofFrom ? `<span class="sp-asof" data-sp-from="${esc(o.asofFrom)}"></span>` : '');
}
function opHead(o) {
  const pane = $(o.pane); if (!pane) return false;
  if (pane.querySelector(':scope > .sp-head')) return true;
  const h = el('div', 'sp-head', headHTML(o));
  h.dataset.sp = 'head';
  const keep = pane.querySelector(':scope > .pp-head, :scope > .ov-head, :scope > .of-head'); // header cũ giữ nguyên (ẩn theo fs-compact, vẫn cấp ngày cho .cl-asof)
  if (keep) keep.after(h); else pane.prepend(h);
  return true;
}
// tab-recap.js chèn dải ô số ngay sau .pp-head → đưa đầu pane lên trước dải ô số (chỉ dời node của lớp này).
function orderHeads() {
  $$('.sp-head[data-sp="head"]').forEach(h => {
    const p = h.parentElement; if (!p) return;
    const first = [...p.children].find(c => c.matches('.tr-recap, .sp-kpis') );
    if (first && (first.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)) first.before(h);
  });
}

/* ---------- 2 · nhãn nhóm ---------- */
function opGroup(o) {
  const ref = $(o.before); if (!ref) return false;
  if ($$('.sp-grp').some(g => g.dataset.spFor === o.before)) return true;
  const g = el('h3', 'sp-grp'); g.textContent = o.label; g.dataset.spFor = o.before;
  if (o.stage) g.dataset.spStage = o.stage;
  ref.before(g); return true;
}

/* ---------- 3 · mục đánh số + khối gập ---------- */
function linksHTML(ls) {
  ls = arr(ls); if (!ls.length) return '';
  return `<div class="sp-links">${ls.map(l => `<a class="sp-link" href="${esc(l.href)}"${l.target ? ` data-sp-target="${esc(l.target)}"` : ''}>${esc(l.text || 'Xem ở Bức tranh ngành')}</a>`).join('')}</div>`;
}
function fold(kind, nodes, o) {
  const d = el('details', kind === 'archive' ? 'sp-archive' : 'sp-method');
  if (o.open) d.open = true;
  const sum = el('summary');
  if (kind === 'archive') {
    const date = o.date || nodes.map(n => n.dataset && n.dataset.snapshotAt).find(Boolean) || '';
    d.dataset.spDate = date;
    sum.innerHTML = `Nhận định lưu trữ · ${esc(date || 'chưa ghi ngày gốc')}` + (o.source ? `<span class="sp-arch-src">${esc(o.source)}</span>` : '');
  } else sum.textContent = o.label || 'Dữ liệu & phương pháp';
  const box = el('div', 'sp-fold');
  d.append(sum, box);
  nodes.forEach(n => box.append(n));
  return d;
}
function nodesOf(sels) { return arr(sels).map(s => $(s)); }
function opSection(o) {
  if (o.id && document.getElementById(o.id)) return true;
  const moves = nodesOf(o.move), meth = nodesOf(o.method);
  if (moves.some(n => !n) || meth.some(n => !n)) return false;
  const s = el('section', 'sp-sec');
  if (o.id) s.id = o.id;
  s.dataset.sp = 'sec';
  s.innerHTML = `<div class="sp-sh">${o.num ? `<span class="sp-num">${esc(o.num)}</span>` : ''}<div>${o.role ? `<span class="sp-role">${esc(o.role)}</span>` : ''}<h3>${esc(o.q || '')}</h3></div></div>`;
  const body = el('div', 'sp-body' + (o.grid2 ? ' sp-grid2' : ''));
  s.append(body);
  // vị trí: theo mốc khai báo; không khai thì đúng chỗ node đầu tiên được dời
  const ok = anchorOf(o) ? place(s, o) : (moves[0] ? (moves[0].before(s), true) : false);
  if (!ok) return false;
  moves.forEach(n => body.append(n));
  if (o.links) body.insertAdjacentHTML('beforeend', linksHTML(o.links));
  if (meth.length) s.append(fold('method', meth, {open: o.methodOpen}));
  return true;
}
function opFold(kind, o) {
  const nodes = nodesOf(o.wrap); if (!nodes.length || nodes.some(n => !n)) return false;
  if (nodes[0].closest(kind === 'archive' ? '.sp-archive' : '.sp-method')) return true;
  const d = fold(kind, [], o);
  if (anchorOf(o)) { if (!place(d, o)) return false; } else nodes[0].before(d);
  nodes.forEach(n => d.querySelector('.sp-fold').append(n));
  return true;
}

/* ---------- 4 · vỏ thẻ ---------- */
function opCard(o) {
  const n = $(o.el); if (!n) return false;
  if (n.classList.contains('sp-card')) return true;
  n.classList.add('sp-card');
  if (o.wide) n.classList.add('sp-wide');
  return true;
}

/* ---------- 5 · ô số ---------- */
function kpiHTML(it) {
  const tag = (it.go || it.href) ? 'a' : 'div';
  const href = it.href || (it.go ? it.go : '');
  return `<${tag} class="sp-kpi"${tag === 'a' ? ` href="${esc(href)}"${it.go && !it.href ? ' data-sp-go="1"' : ''}${it.target ? ` data-sp-target="${esc(it.target)}"` : ''}` : ''} data-sp-need="${esc(it.from)}">`
    + `<span class="sp-kpi-k">${esc(it.k || '')}</span>`
    + `<span class="sp-kpi-v"><span data-sp-from="${esc(it.from)}"></span>${it.unit ? `<small>${esc(it.unit)}</small>` : ''}</span>`
    + (it.perFrom ? `<span class="sp-kpi-p" data-sp-from="${esc(it.perFrom)}"></span>` : it.per ? `<span class="sp-kpi-p">${esc(it.per)}</span>` : '')
    + (it.href ? `<span class="sp-kpi-go">${esc(it.goText || 'Xem chart')} ›</span>` : '')
    + `</${tag}>`;
}
function kpisNode(items) {
  const box = el('div', 'sp-kpis', arr(items).map(kpiHTML).join(''));
  box.dataset.sp = 'kpis';
  return box;
}
function opKpis(o) {
  if (o.id && document.getElementById(o.id)) return true;
  if (!anchorOf(o) || !$(anchorOf(o))) return false;
  const box = kpisNode(o.items); if (o.id) box.id = o.id;
  place(box, o); mirror(box); return true;
}

/* ---------- 6 · selector 2 cấp ---------- */
let seq = 0;
const twinHosts = new Set(); // id của host bản vẽ lại, để tách Số kỳ riêng (ownCount)
function slotHTML(sl) {
  if (sl.twin) {
    return `<div class="sp-slot"><section class="sp-twin" data-sp-twin="${esc(sl.twin)}">`
      + `<div class="sp-twin-h"><b data-sp-title></b>${sl.where ? `<span class="sp-same">Cùng số với ${esc(sl.where)}</span>` : ''}</div>`
      + `<div class="sp-twin-c"></div>`
      + (sl.href ? `<div class="sp-links"><a class="sp-link" href="${esc(sl.href)}" data-sp-target="${esc(sl.target || '#' + sl.twin)}">${esc(sl.text || 'Xem ở Bức tranh ngành')}</a></div>` : '')
      + `</section></div>`;
  }
  if (sl.href) return `<div class="sp-slot">${linksHTML([sl])}</div>`;
  if (sl.move) return `<div class="sp-slot" data-sp-move="${esc(sl.move)}"></div>`;
  return '';
}
function selHTML(o) {
  const segs = arr(o.segments);
  const l1 = segs.length > 1 ? `<div class="sp-l1" role="tablist" aria-label="${esc(o.label || 'Phân khúc')}">${segs.map(g => `<button type="button" role="tab" data-sp-seg="${esc(g.key)}" aria-selected="false">${esc(g.label)}</button>`).join('')}</div>` : '';
  const seg = g => {
    const st = arr(g.stages);
    const l2 = st.length > 1 ? `<ol class="sp-l2" role="tablist" style="--sp-n:${Math.min(st.length, 5)}">${st.map((s, i) => `<li><button type="button" role="tab" data-sp-stage="${esc(s.key)}" aria-selected="false"><small>${esc(s.role || String(i + 1).padStart(2, '0'))}</small><b>${esc(s.label || '')}</b>${s.sub ? `<span>${esc(s.sub)}</span>` : ''}</button></li>`).join('')}</ol>` : '';
    const chips = arr(g.tickers).length ? `<div class="sp-chips"><span class="sp-chips-k">Doanh nghiệp</span>${arr(g.tickers).map(t => t.href ? `<a class="sp-chip" href="${esc(t.href)}">${esc(t.t)} ↗</a>` : `<span class="sp-chip">${esc(t.t)}</span>`).join('')}</div>` : '';
    const panes = st.map(s => `<div class="sp-stage" data-sp-stage="${esc(s.key)}" role="tabpanel" hidden>`
      + (s.q ? `<p class="sp-stage-q">${esc(s.q)}</p>` : '')
      + (arr(s.kpis).length ? `<div class="sp-kpis" data-sp="kpis">${arr(s.kpis).map(kpiHTML).join('')}</div>` : '')
      + `<div class="sp-slots${arr(s.slots).length < 2 ? ' sp-one' : ''}">${arr(s.slots).map(slotHTML).join('')}</div>`
      + (arr(s.method).length ? `<details class="sp-method" data-sp-method="${esc(arr(s.method).join(','))}"><summary>Dữ liệu &amp; phương pháp</summary><div class="sp-fold"></div></details>` : '')
      + `</div>`).join('');
    return `<div class="sp-seg" data-sp-seg="${esc(g.key)}" hidden>`
      + (g.name || g.note ? `<div class="sp-seg-h"><b>${esc(g.name || g.label)}</b>${g.note ? `<span>${esc(g.note)}</span>` : ''}</div>` : '')
      + l2 + panes + chips + `</div>`;
  };
  return l1 + segs.map(seg).join('');
}
function opSelector(o) {
  if (o.id && document.getElementById(o.id)) return true;
  const ref = anchorOf(o); if (!ref || !$(ref)) return false;
  // mọi node cần dời phải có sẵn trước khi dựng (không dựng khung dở dang)
  const need = arr(o.segments).flatMap(g => arr(g.stages).flatMap(s => arr(s.slots).filter(x => x.move).map(x => x.move).concat(arr(s.method))));
  if (need.some(s => !$(s))) return false;
  const w = el('div', 'sp-sel', selHTML(o));
  w.id = o.id;
  w.dataset.sp = 'sel';
  if (o.param) w.dataset.spParam = o.param;
  place(w, o);
  $$('[data-sp-move]', w).forEach(h => { const n = $(h.dataset.spMove); if (n) h.append(n); });
  $$('details[data-sp-method]', w).forEach(d => d.dataset.spMethod.split(',').forEach(s => { const n = $(s); if (n) d.querySelector('.sp-fold').append(n); }));
  mirror(w);
  initSel(w);
  return true;
}
const selKey = w => 'sp-sel:' + location.pathname + ':' + w.id;
function initSel(w) {
  if (w._sp) return; w._sp = 1;
  let seg = null, stage = null;
  try { [seg, stage] = (sessionStorage.getItem(selKey(w)) || '').split('|'); } catch (_) {}
  if (w.dataset.spParam) { const v = new URL(location.href).searchParams.get(w.dataset.spParam); if (v) [seg, stage] = v.split('.'); }
  w.addEventListener('click', e => {
    const b1 = e.target.closest('.sp-l1 [data-sp-seg]'), b2 = e.target.closest('.sp-l2 [data-sp-stage]');
    if (b1 && w.contains(b1)) selectSeg(w, b1.dataset.spSeg, null, true);
    else if (b2 && w.contains(b2)) selectSeg(w, b2.closest('.sp-seg').dataset.spSeg, b2.dataset.spStage, true);
  });
  w.addEventListener('keydown', e => {
    const b = e.target.closest('[role=tab]'); if (!b || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const list = [...b.closest('[role=tablist]').querySelectorAll('[role=tab]')], i = list.indexOf(b), n = list[(i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
    n.focus(); n.click(); e.preventDefault();
  });
  selectSeg(w, seg, stage, false);
}
function selectSeg(w, segKey, stageKey, user) {
  const segs = $$(':scope > .sp-seg', w);
  const seg = segs.find(s => s.dataset.spSeg === segKey) || segs[0]; if (!seg) return;
  segs.forEach(s => { s.hidden = s !== seg; });
  $$(':scope > .sp-l1 [data-sp-seg]', w).forEach(b => b.setAttribute('aria-selected', String(b.dataset.spSeg === seg.dataset.spSeg)));
  const stages = $$(':scope > .sp-stage', seg);
  const st = stages.find(s => s.dataset.spStage === stageKey) || stages[0];
  stages.forEach(s => { s.hidden = s !== st; });
  $$(':scope > .sp-l2 [data-sp-stage]', seg).forEach(b => b.setAttribute('aria-selected', String(!!st && b.dataset.spStage === st.dataset.spStage)));
  const v = seg.dataset.spSeg + '|' + (st ? st.dataset.spStage : '');
  if (user) {
    try { sessionStorage.setItem(selKey(w), v); } catch (_) {}
    if (w.dataset.spParam) { const u = new URL(location.href); u.searchParams.set(w.dataset.spParam, v.replace('|', '.')); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  }
  if (st) { mirror(st); twins(st); }
  try { window.dispatchEvent(new Event('resize')); } catch (_) {}
}

/* ---------- ô số / chữ chép từ node có sẵn ---------- */
// Chỉ chép CHỮ đang hiển thị của node nguồn. Không thấy node nguồn → ô số không hiện (không tạo ô rỗng, không ghi "—").
function mirror(root = document) {
  $$('[data-sp-from]', root).forEach(t => {
    const src = $(t.dataset.spFrom), v = src ? txt(src) : '';
    if (t.textContent !== v) t.textContent = v;
  });
  $$('.sp-kpi[data-sp-need]', root).forEach(k => {
    const src = $(k.dataset.spNeed), ok = !!src && txt(src) !== '';
    k.hidden = !ok; if (!ok) unresolved.set(k, 'kpi: không thấy ' + k.dataset.spNeed); else unresolved.delete(k);
  });
  $$('.sp-kpis', root).forEach(b => { b.hidden = !$$(':scope > .sp-kpi', b).some(k => !k.hidden); });
}

/* ---------- "Cùng số với …": vẽ lại chart sẵn có (như link-twin.js) ---------- */
function twins(root = document) {
  const CT = window.ChartTypes;
  $$('[data-sp-twin]', root).forEach(box => {
    if (box.dataset.spDone || !shown(box)) return;
    const id = box.dataset.spTwin, srcHost = document.getElementById(id), card = srcHost && srcHost.closest('.card');
    const t = box.querySelector('[data-sp-title]');
    if (t && !t.textContent) t.textContent = txt(card && card.querySelector('.chart-title'));
    const model = CT && CT.model && CT.model(id);
    if (!model) { unresolved.set(box, 'twin: chưa có ChartTypes.model(' + id + ')'); return; }
    try {
      const host = el('div', srcHost.className); host.id = id + '-sp' + (++seq);
      box.querySelector('.sp-twin-c').append(host);
      const m = JSON.parse(JSON.stringify(model)); m.key = host.id;
      CT.mount(host, m, () => {});
      const src = card && card.querySelector('.pw-src, .chart-source-line');
      if (src) { const c = src.cloneNode(true); c.removeAttribute('id'); $$('[id]', c).forEach(n => n.removeAttribute('id')); box.querySelector('.sp-twin-c').append(c); }
      box.dataset.spDone = '1'; unresolved.delete(box); twinHosts.add(host.id);
    } catch (e) { unresolved.set(box, 'twin lỗi: ' + (e && e.message)); }
  });
  twinHosts.forEach(hid => $$('.ct-switch[data-ct-for="' + hid + '"] select[data-ct-count]').forEach(ownCount));
}
/* Số kỳ của bản vẽ lại là riêng của bản đó (14/12/2026). compact-layout.js tìm `.ct-switch select[data-ct-count]` trong tab con đang
   mở để hiện thanh "Số kỳ" chung và áp lựa chọn chung cho cả trang (sessionStorage): thấy ô của bản vẽ lại ở Tổng quan thì thanh chung
   hiện ở Tổng quan và lựa chọn ở đó rò sang Bức tranh ngành. Đổi tên thuộc tính để thanh chung không thấy ô này; khi người dùng chọn,
   gắn lại thuộc tính trong lúc phát lại sự kiện để chart-types.js vẽ lại đúng bản vẽ lại. Chart gốc và dữ liệu không đổi. */
function ownCount(sel) {
  sel.removeAttribute('data-ct-count'); sel.setAttribute('data-sp-count', '');
  if (sel._spCount) return; sel._spCount = 1;
  sel.addEventListener('change', e => {
    if (sel._spRelay) return;
    e.stopPropagation();
    sel._spRelay = 1; sel.setAttribute('data-ct-count', '');
    try { sel.dispatchEvent(new Event('change', {bubbles: true})); } finally { sel.removeAttribute('data-ct-count'); sel._spRelay = 0; }
  });
}

/* ---------- link sang chart / tab ---------- */
// Mở mọi lớp đang ẩn chứa node đích (tab lớn → tab con → tab lồng → selector .sp → details) bằng chính nút của trang.
function reveal(t) {
  const chain = [];
  for (let n = t.parentElement; n && n !== document.body; n = n.parentElement) {
    if (n.tagName === 'DETAILS' && !n.open) n.open = true;
    if (n.matches('.sp-stage[hidden], .sp-seg[hidden]')) chain.unshift(n);
    else if (n.id && (n.hidden || getComputedStyle(n).display === 'none')) chain.unshift(n);
  }
  chain.forEach(n => {
    if (n.matches('.sp-stage, .sp-seg')) {
      const w = n.closest('.sp-sel'), seg = n.closest('.sp-seg');
      if (w && seg) selectSeg(w, seg.dataset.spSeg, n.matches('.sp-stage') ? n.dataset.spStage : null, true);
      return;
    }
    const b = $(`[aria-controls="${CSS.escape(n.id)}"]`) || (/^pane-./.test(n.id) && $(`.majortabbtn[data-tab="${CSS.escape(n.id.slice(5))}"]`));
    if (b) b.click();
  });
  return shown(t);
}
function flash(t) { t.scrollIntoView({block: 'start', behavior: 'smooth'}); t.classList.remove('sp-hit'); void t.offsetWidth; t.classList.add('sp-hit'); }
// href giữ đúng route cũ của ngành (?sub=<khóa>#mtN; Viễn thông ?section=). Có node đích trong trang → mở tại chỗ; không mở được → đi theo href.
function go(href, target) {
  const t = target ? $(target) : null;
  if (t && (shown(t) || reveal(t))) { setTimeout(() => flash(t), 120); return true; }
  let u; try { u = new URL(href, location.href); } catch (_) { return false; }
  if (u.origin !== location.origin || u.pathname !== location.pathname) { location.href = u.href; return true; }
  const tab = (u.hash || '').slice(1), sub = u.searchParams.get('sub') || u.searchParams.get('section') || u.searchParams.get('ov');
  const mb = tab && $(`.majortabbtn[data-tab="${CSS.escape(tab)}"]`);
  let ok = !!mb || !tab;
  if (mb && !mb.classList.contains('active')) mb.click();
  if (ok && sub) {
    const scope = (tab && document.getElementById('pane-' + tab)) || document;
    const b = $$('.ov-nav .tabbtn, .pp-nav .tabbtn, .pane-subtabs .tabbtn, .subnav .tabbtn', scope).find(x => keyOf(x) === sub);
    if (b) { if (b.getAttribute('aria-selected') !== 'true' && !b.classList.contains('active')) b.click(); } else ok = false;
  }
  if (!ok) { location.href = u.href; return true; }
  setTimeout(() => { const d = (target && $(target)) || (tab && document.getElementById('pane-' + tab)); if (d) { if (target) reveal(d); flash(d); } }, 160);
  return true;
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.sp-link, a.sp-back, a.sp-kpi');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = a.getAttribute('href') || '';
  if (!href || href.startsWith('#')) {
    const t = a.dataset.spTarget || href; if (t && t.length > 1) { e.preventDefault(); go(location.pathname + location.search + location.hash, t); }
    return;
  }
  e.preventDefault(); go(href, a.dataset.spTarget || null);
});

/* ---------- archive viết sẵn trong HTML: điền chữ tóm tắt nếu để trống ---------- */
function archives(root = document) {
  $$('details.sp-archive', root).forEach(d => {
    let s = d.querySelector(':scope > summary');
    if (!s) { s = el('summary'); d.prepend(s); }
    if (!txt(s)) s.textContent = 'Nhận định lưu trữ · ' + (d.dataset.spDate || 'chưa ghi ngày gốc');
  });
  $$('details.sp-method', root).forEach(d => { let s = d.querySelector(':scope > summary'); if (!s) { s = el('summary'); d.prepend(s); } if (!txt(s)) s.textContent = 'Dữ liệu & phương pháp'; });
}

/* ---------- chạy cấu hình ---------- */
const RUN = [['heads', opHead], ['sections', opSection], ['groups', opGroup], ['kpis', opKpis], ['selectors', opSelector],
  ['links', o => { if (o.id && document.getElementById(o.id)) return true; const t = el('div', '', linksHTML([o])), a = t.firstElementChild; if (o.id) a.id = o.id; return place(a, o); }],
  ['methods', o => opFold('method', o)], ['archives', o => opFold('archive', o)], ['cards', opCard]];
function apply() {
  const C = window.SP_CONFIG; if (!C) return;
  // Không đánh dấu "đã chạy" trên cấu hình: mỗi lượt kiểm lại DOM (id / lớp đã gắn), vì có engine dựng lại pane khi mở
  // (vd. sector-overview.js đổ lại khung Triển vọng) → khung .sp bị xóa theo và được dựng lại ở lượt sau.
  RUN.forEach(([k, fn]) => arr(C[k]).forEach((o, i) => {
    if (!o.id && /^(sections|kpis|selectors|links)$/.test(k)) o.id = 'sp-' + k + '-' + i;
    try { if (fn(o)) { unresolved.delete(o); } else unresolved.set(o, k + ': chưa thấy node ' + (anchorOf(o) || o.pane || o.el || arr(o.wrap || o.move).join(', '))); }
    catch (e) { unresolved.set(o, k + ' lỗi: ' + (e && e.message)); }
  }));
}
function refresh() {
  apply();
  $$('.sp-sel').forEach(initSel);
  archives(); mirror(); twins(); orderHeads();
}
// Trang không khai SP_CONFIG và không có markup .sp-* → không làm gì (kể cả không gọi lại FsCompact).
const active = () => !!(window.SP_CONFIG || document.querySelector('.sp-head, .sp-sec, .sp-sel, .sp-kpis, .sp-link, .sp-archive, .sp-method, .sp-grp, .sp-card, .sp-twin'));
function after() { if (!active()) return; refresh(); try { window.FsCompact && window.FsCompact.refresh(); } catch (_) {} }
function report() { return [...unresolved.values()]; }
window.SectorPresent = {version: VERSION, apply, refresh, go, report, mirror};

// Chờ sector-overview.js gộp thẻ phụ xong (html[data-ov-two]) để không dời node đang được gộp; tối đa 6 giây.
function ready(fn) {
  const r = document.documentElement, done = () => r.dataset.ovTwo || r.dataset.ovTwoError || !document.querySelector('#pane-mt1 .ov-nav');
  if (done()) return fn();
  let t = 0; const iv = setInterval(() => { if (done() || ++t > 60) { clearInterval(iv); fn(); } }, 100);
}
const boot = window.SectorBoot || window.DienBoot;
const start = () => ready(after);
if (boot) boot.add(2050, start);
else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
else setTimeout(start, 0);
addEventListener('sector:ready', () => ready(after));
addEventListener('load', () => { setTimeout(() => ready(after), 300); setTimeout(after, 1600); setTimeout(after, 4200); });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.majortabbtn, .tabbtn') && active()) setTimeout(refresh, 150); });
})();
