/* Tổng quan ngành: đúng HAI thẻ 00 Bản đồ ngành · 01 Triển vọng (người dùng chốt 30/11/2026, mọi ngành theo §42).
   Một bản dùng chung, scripts/sync_sector_frame.py chép vào <Ngành>/app/ và nạp cuối <head> (defer, sau engine ngành).

   Engine ngành vẫn dựng thanh .ov-nav như cũ (Bản đồ ngành · Chuỗi giá trị / Mô hình kinh doanh / Hệ thống khí … · Triển vọng).
   Lớp này chạy SAU, không phụ thuộc engine:
   1. Mỗi thẻ phụ (không phải Bản đồ ngành, không phải Triển vọng) được mở một lần để engine dựng nội dung lười (chart, bản đồ),
      rồi toàn bộ nội dung khung của thẻ đó DỜI (không nhân bản, không xóa) vào cuối khung Bản đồ ngành thành một section
      có số 0.x + tiêu đề + dòng phụ lấy đúng từ thẻ cũ. Nút thẻ phụ bỏ khỏi thanh, khung rỗng để ẩn.
   2. Ngành chưa có Triển vọng: dựng thẻ + khung Triển vọng từ window.SECTOR_OUTLOOK (khai trong <Ngành>/app/outlook-config.js):
      ba biến, số mới nhất đọc từ ô số/thẻ đang có trên trang (không tự tính, không bịa), hàm ý, mốc cần kiểm tiếp, link tới chart.
   3. Đánh số lại 00, 01. Link cũ ?ov=<khóa thẻ phụ> / ?sub=<khóa>#mt1 mở Bản đồ ngành và cuộn tới section tương ứng.
   Ghép khung và nút theo aria-controls / aria-labelledby (mọi engine §42 đều đặt) hoặc data-ov / data-sub / data-section. */
(() => {
'use strict';
// "Luận điểm đầu tư" (Bia) là nội dung hướng tới: coi là Triển vọng, đổi chữ trên thẻ, giữ nội dung.
const OUT = /Triển vọng|Luận điểm đầu tư/i, MAP = /Bản đồ ngành/i;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const label = b => [...b.childNodes].filter(n => n.nodeType === 3 || n.tagName === 'B').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
const small = b => (b.querySelector('small')?.textContent || '').trim();
const keyOf = b => b.dataset.ov || b.dataset.sub || b.dataset.section || b.dataset.xdTab || (b.id || '').replace(/-tab$/, '').split('-').pop();
const paneOf = b => {
  const id = b.getAttribute('aria-controls');
  return (id && document.getElementById(id)) || (b.id && document.querySelector(`[aria-labelledby="${CSS.escape(b.id)}"]`)) ||
    document.querySelector(`#pane-mt1 .ov-pane[data-ov="${CSS.escape(keyOf(b))}"]`);
};
const resize = () => { try { window.dispatchEvent(new Event('resize')); } catch (_) {} };
const nextFrame = () => new Promise(r => setTimeout(r, 60));

function setNum(b, n) { const s = b.querySelector('span'); if (s) s.textContent = n; }

function sectionFor(b, num) {
  const s = document.createElement('section'); s.className = 'ov-merge'; s.dataset.ovKey = keyOf(b);
  s.id = 'ov-merge-' + s.dataset.ovKey;
  s.innerHTML = `<header class="ov-merge-h"><span class="ov-merge-n">${esc(num)}</span><div><h3>${esc(label(b))}</h3>${small(b) ? `<p>${esc(small(b))}</p>` : ''}</div></header>`;
  const body = document.createElement('div'); body.className = 'ov-merge-b'; s.append(body);
  return {s, body};
}

// Triển vọng dựng từ cấu hình ngành: số mới nhất đọc từ chính trang (ô .kpi theo id, hoặc phần tử theo selector).
function readNum(x) {
  if (typeof x === 'function') { try { return x(); } catch (_) { return null; } }
  if (!x) return null;
  const sq = s => (s || '').replace(/\s+/g, ' ').trim();
  if (x.kpi || x.lab) {
    // Ô số chuẩn: <div class="kpi"><div class="label"/><div class="value"/><div class="delta"/><div class="sub"/><div id="spk-…"/></div>.
    // Ô không có id thì tìm theo đầu nhãn (nhãn có thể kèm ngày, vd "SVR 10 Việt Nam · 26/11/2026").
    const k = x.kpi ? document.getElementById(x.kpi)?.closest('.kpi')
      : $$('.kpi').find(e => sq(e.querySelector('.label')?.textContent).startsWith(x.lab) && sq(e.querySelector('.value')?.textContent) !== '—');
    if (!k) return null;
    // Ô đang chạy hiệu ứng đếm số thì chờ số gốc (data-brief/countUp giữ chữ gốc ở dataset nếu có).
    // Số và đơn vị (span.unit) là hai nút con: nối bằng dấu cách để không thành "161USD/tấn".
    const ve = k.querySelector('.value'), v = ve ? sq(ve.dataset.final || [...ve.childNodes].map(n => n.textContent).join(' ')) : '';
    if (!v || /^[—–-]$/.test(v)) return null;
    return [`${x.pre || sq(k.querySelector('.label')?.textContent)}: ${v}`, sq(k.querySelector('.delta')?.textContent)].filter(Boolean).join(' · ');
  }
  const n = x.sel && document.querySelector(x.sel);
  if (!n) return null;
  const t = sq(n.textContent);
  return t ? (x.pre ? x.pre + ' ' : '') + t : null;
}
function outlookPane(cfg) {
  const p = document.createElement('div'); p.className = 'pane-subpane ov-pane ov-outlook'; p.id = 'mt1-ov-outlook'; p.setAttribute('role', 'tabpanel'); p.hidden = true;
  // Dựng lúc mở thẻ (fill()): ô số ở các tab khác lúc đó đã xong hiệu ứng đếm, đọc được số gốc.
  // Giữ khối Đánh giá ngành (sector-assessment.js, §52) đã gắn ở đầu khung: dựng lại ba biến không được xóa nó.
  p.fill = () => { const keep = p.querySelector(':scope > #sectorAssessment'); p.innerHTML = outlookHtml(cfg); if (keep) p.prepend(keep); };
  return p;
}
function outlookHtml(cfg) {
  const items = (cfg.items || []).map((it, i) => {
    const nums = (it.nums || []).map(readNum).filter(Boolean).concat(it.facts || []);
    return `<article class="ov-ol"><h4><span>${i + 1}</span>${esc(it.t)}</h4>
<p class="ov-ol-num">${nums.length ? nums.map(x => `<span>${esc(x)}</span>`).join('') : '<span class="muted">Chưa đọc được số mới nhất trên trang.</span>'}</p>
<p><b>Hàm ý:</b> ${esc(it.imp)}</p><p class="ov-ol-next"><b>Kiểm tiếp:</b> ${esc(it.next)}${it.link ? ` · <a href="${esc(it.link)}">${esc(it.lab || 'Xem chart')}</a>` : ''}</p></article>`;
  }).join('');
  return `<section class="ov-merge ov-ol-wrap"><header class="ov-merge-h"><span class="ov-merge-n">1.1</span><div><h3>${esc(cfg.q || 'Ba biến nào sẽ quyết định kết quả các quý tới?')}</h3><p>${esc(cfg.meta || 'số mới nhất tự lấy từ dữ liệu trên trang')}</p></div></header>
<div class="card ov-ol-card"${cfg.src ? ` data-source="${esc(cfg.src)}"` : ''}><div class="ov-ol-grid">${items}</div>${cfg.src ? `<p class="source-note">Nguồn: ${esc(cfg.src)}</p>` : ''}</div></section>`;
}

let busy = false;
async function run() {
  const nav = document.querySelector('#pane-mt1 .ov-nav');
  if (!nav || busy || nav.dataset.ovTwo === 'done') return;
  busy = true;
  // 01/12/2026: run() bấm thử các nút tab con của Tổng quan để dựng sẵn nội dung; khung ngành ghi URL (#mt1) mỗi lần bấm.
  // Nếu người dùng đang mở tab khác (vd ?sub=network#mt2) thì URL bị đổi sai và Back thừa bước → tạm chặn ghi URL trong lúc dựng.
  const H = history, keepPush = H.pushState, keepReplace = H.replaceState, keepUrl = location.href, onOverview = !location.hash || location.hash === '#mt1';
  if (!onOverview) { H.pushState = function () {}; H.replaceState = function () {}; }
  // 30/11/2026: bấm thẻ phụ ở bước 1 đi qua open(…, true) của engine → engine ghi URL về #mt1 dù người đọc đang ở tab khác
  // (Dầu khí: vào ?sub=listed#mt14 xong URL thành ?sub=map#mt1). Nhớ URL lúc vào; tab đang mở không phải Tổng quan thì trả lại.
  const href0 = location.href, pane0 = document.querySelector('.majorpane.active')?.dataset.tab;
  try {
    const btns = $$(':scope > button.ov-tab, :scope > .ov-tab', nav);
    if (!btns.length) return;
    const mapB = btns.find(b => MAP.test(label(b))) || btns[0], outB = btns.find(b => OUT.test(label(b)));
    // data-ov-keep="1" trên nút: ngoại lệ do người dùng chốt, giữ nguyên thẻ (Dầu khí: 01 Hệ thống khí, 30/11/2026).
    const extra = btns.filter(b => b !== mapB && b !== outB && !b.dataset.ovKeep), kept = btns.some(b => b.dataset.ovKeep);
    const mapP = paneOf(mapB);
    if (!mapP) return;
    const wasActive = btns.find(b => b.getAttribute('aria-selected') === 'true' || b.classList.contains('active'));
    // 1. Mở từng thẻ phụ một lần (engine dựng nội dung lười), rồi dời nội dung vào cuối Bản đồ ngành.
    let i = 0;
    for (const b of extra) {
      const p = paneOf(b);
      i++;
      if (!p) { b.remove(); continue; }
      b.click(); await nextFrame();
      // Số section: 01, 02 … tiếp sau nội dung gốc của Bản đồ ngành (giữ nguyên số 0.x bên trong các khối đã có).
      const {s, body} = sectionFor(b, String(i).padStart(2, '0'));
      [...p.childNodes].forEach(n => body.append(n));
      // Tiêu đề sub-tab cũ của engine lặp với tiêu đề section; nút "Tiếp: …" trỏ tới thẻ đã bỏ. Ẩn (không xóa).
      body.querySelectorAll(':scope > .pp-head, :scope > .of-head, :scope > .sectionhead, :scope > [class$="-next"], :scope > * > [class$="-next"], .pp-next').forEach(x => { x.hidden = true; x.classList.add('ov-merged-hide'); });
      body.querySelectorAll('.pane-subpane[hidden], .ov-pane[hidden]').forEach(h => { if (!h.closest('.ov-merge-b > [role=tabpanel]')) h.hidden = false; });
      mapP.append(s);
      p.hidden = true; p.classList.add('ov-merged-empty'); p.setAttribute('aria-hidden', 'true');
      b.remove();
    }
    // 2. Thiếu Triển vọng thì dựng từ cấu hình ngành.
    let ob = outB, op = outB && paneOf(outB);
    if (!ob && window.SECTOR_OUTLOOK) {
      ob = document.createElement('button'); ob.type = 'button'; ob.className = 'tabbtn ov-tab'; ob.id = 'mt1-ov-outlook-tab'; ob.setAttribute('role', 'tab'); ob.dataset.ov = 'outlook';
      ob.innerHTML = `<span>01</span>Triển vọng<small>${esc(window.SECTOR_OUTLOOK.sub || 'Ba biến quyết định các quý tới')}</small>`;
      op = outlookPane(window.SECTOR_OUTLOOK); op.setAttribute('aria-labelledby', ob.id); ob.setAttribute('aria-controls', op.id);
      nav.append(ob); mapP.after(op);
      // Engine chỉ biết các khung của nó: bấm thẻ mới thì tự ẩn khung khác; bấm thẻ khác thì ẩn khung mới (engine hiện khung của nó).
      ob.addEventListener('click', () => {
        $$('#pane-mt1 .ov-pane, #pane-mt1 [role=tabpanel]').forEach(x => { if (x !== op && x.parentElement === op.parentElement) { x.hidden = true; x.classList.remove('active'); } });
        op.fill(); op.hidden = false; op.classList.add('active');
        $$(':scope > .ov-tab', nav).forEach(x => { const on = x === ob; x.classList.toggle('active', on); x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
        const u = new URL(location.href); u.searchParams.set('ov', 'outlook'); u.searchParams.delete('sub'); history.replaceState(history.state, '', u); resize();
      });
      nav.addEventListener('click', e => { const b = e.target.closest('.ov-tab'); if (b && b !== ob) { op.hidden = true; op.classList.remove('active'); ob.classList.remove('active'); ob.setAttribute('aria-selected', 'false'); } }, true);
    }
    // 3. Đánh số lại, mở lại đúng chỗ.
    if (!kept) { setNum(mapB, '00'); if (ob) setNum(ob, '01'); }  // có thẻ giữ lại thì số do engine đặt (00, 01, 02…)
    if (ob) [...ob.childNodes].forEach(n => { if (n.nodeType === 3 && /Luận điểm đầu tư/i.test(n.nodeValue)) n.nodeValue = 'Triển vọng'; });
    nav.dataset.ovTwo = 'done';
    const q = new URLSearchParams(location.search), want = q.get('ov') || q.get('sub');
    const target = extra.find(b => keyOf(b) === want) || (wasActive && extra.includes(wasActive) ? wasActive : null);
    const keptB = btns.find(b => b.dataset.ovKeep && (keyOf(b) === want || b === wasActive));
    if (keptB) keptB.click();  // thẻ giữ lại đang mở hoặc được gọi qua ?sub=: mở lại đúng thẻ đó
    else if (want === 'outlook' && ob) ob.click();
    else if (wasActive === outB && outB) outB.click();
    else {
      mapB.click();
      if (target) { await nextFrame(); document.getElementById('ov-merge-' + keyOf(target))?.scrollIntoView({block: 'start'}); }
    }
    resize();
    if (pane0 && pane0 !== 'mt1' && location.href !== href0) history.replaceState(history.state, '', href0);
    document.documentElement.dataset.ovTwo = 'ok';
  } catch (e) {
    console.error('sector-overview', e); document.documentElement.dataset.ovTwoError = String(e && e.message || e);
  } finally {
    busy = false;
    if (!onOverview) { H.pushState = keepPush; H.replaceState = keepReplace; if (location.href !== keepUrl) H.replaceState(H.state, '', keepUrl); }
  }
}

// Engine dựng thanh trễ (sau khi tải dữ liệu): chờ thanh ổn định rồi mới gộp; dựng lại thì gộp lại.
let last = -1, stable = 0, tries = 0;
const tick = () => {
  const nav = document.querySelector('#pane-mt1 .ov-nav');
  const n = nav ? nav.querySelectorAll('.ov-tab').length : -1;
  if (nav && nav.dataset.ovTwo === 'done') return;
  stable = n > 0 && n === last ? stable + 1 : 0; last = n;
  if (stable >= 2) { run(); return; }
  if (++tries < 150) setTimeout(tick, 200);
};
const start = () => { tick(); const p = document.getElementById('pane-mt1'); if (p && 'MutationObserver' in window) new MutationObserver(() => { const nav = p.querySelector('.ov-nav'); if (nav && nav.dataset.ovTwo !== 'done' && !busy) { tries = 0; stable = 0; last = -1; tick(); } }).observe(p, {childList: true, subtree: false}); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 50)); else setTimeout(start, 50);
})();
