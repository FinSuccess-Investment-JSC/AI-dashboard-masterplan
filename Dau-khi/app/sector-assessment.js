/* Đánh giá ngành · mục đầu sub-tab Triển vọng của Tổng quan ngành (trang chưa có Triển vọng: đầu tab Tổng quan). Thí điểm Bán lẻ 28/11/2026, áp mọi ngành 30/11/2026.
   Bản gốc: scripts/sector_package/sector-assessment.js (+ .css) → chép vào <Ngành>/app/. DASHBOARD_WORKFLOW §52.
   - Cấu hình đăng chung: data/sector-assessment/<khóa>.json (đọc lúc mở trang, cache: no-cache). Mỗi ngành một file.
     Khóa = data-assessment trên thẻ <script> (khóa route của ngành: port, beer, dairy…; scripts/sync_sector_assessment.py gắn),
     thiếu thì lấy <body data-sector>. Không dựa riêng vào data-sector vì nhiều trang chép khung Bán lẻ vẫn mang "retail".
     (Dự phòng: window.SECTOR_ASSESSMENT[<khóa>] nếu trang còn nạp file .js cũ.)
   - Nội dung: điểm + quan điểm ngành (Tích cực / Trung lập / Tiêu cực), luận điểm, catalyst quan trọng.
   - Analyst điền trên Google Sheet chung (link: data/sector-assessment/_config.json → sheetUrl); mỗi sáng thứ Hai AI đọc sheet,
     chạy scripts/import_assessment_sheet.py ghi file JSON của ngành và đăng. Nút gạt Khách | Analyst (hoặc ?edit=1 / ?edit=0) chỉ
     hiện/ẩn nút "Điền trên Google Sheet"; quyền sửa do chia sẻ file Google quyết định.
   - Đích nút hành động: "?sub=<k>#mtN" (tab/sub-tab), "#<id>" (câu hỏi/thẻ/biểu đồ có id), hoặc URL http(s) ngoài. Trống → ẩn nút. */
(() => {
'use strict';
const sector = document.currentScript?.dataset.assessment || document.body?.dataset.sector; if (!sector) return;
const SCRIPT = document.currentScript?.src || location.href;
const DATA_PATH = `data/sector-assessment/${sector}.json`;
const DATA_URL = new URL('../../' + DATA_PATH, SCRIPT).href;
// Repo đăng: suy từ địa chỉ GitHub Pages (<owner>.github.io/<repo>/), máy local dùng repo chính.
const REPO = (() => { const m = location.hostname.match(/^([^.]+)\.github\.io$/i), seg = location.pathname.split('/')[1]; return m && seg ? `${m[1]}/${seg}` : 'FinSuccess-Investment-JSC/AI-dashboard-masterplan'; })();
const BRANCH = 'main';
const KEY = sector + ':assessment:config', VIEW_KEY = 'fs-assessment-view:' + sector, EDIT_KEY = 'fs-assessment-editor', TOKEN_KEY = 'fs-assessment-gh-token', AUTH_KEY = 'fs-assessment-analyst', PW_KEY = 'fs-assessment-pw';
const STANCE = {positive: {t: 'Tích cực', icon: 'bull'}, neutral: {t: 'Trung lập', icon: 'flat'}, negative: {t: 'Tiêu cực', icon: 'bear'}};
const CSTATUS = {upcoming: 'Sắp tới', ongoing: 'Đang diễn ra', done: 'Đã xảy ra'};
const RATIOS = {'1-2': ['1/3 – 2/3', '1fr 2fr'], '2-3': ['2/5 – 3/5', '2fr 3fr'], '1-1': ['1/2 – 1/2', '1fr 1fr'], '1-3': ['1/4 – 3/4', '1fr 3fr']};
const ICON = {
  bull: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5c.4 2.6 2 4.2 4.6 4.4M21 4.5c-.4 2.6-2 4.2-4.6 4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 8.6c1.4-.8 3-1.1 5-1.1s3.6.3 5 1.1l-.9 6.6c-.3 2.4-2 4.3-4.1 4.3s-3.8-1.9-4.1-4.3z" fill="currentColor"/><circle cx="10.2" cy="12" r=".9" fill="#fff"/><circle cx="13.8" cy="12" r=".9" fill="#fff"/><ellipse cx="12" cy="16.6" rx="2.3" ry="1.4" fill="#fff" opacity=".85"/></svg>',
  flat: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10.3" width="16" height="3.4" rx="1.7" fill="currentColor"/></svg>',
  bear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.3" cy="6.6" r="2.7" fill="currentColor"/><circle cx="17.7" cy="6.6" r="2.7" fill="currentColor"/><circle cx="12" cy="13" r="7.3" fill="currentColor"/><circle cx="9.4" cy="11.6" r=".9" fill="#fff"/><circle cx="14.6" cy="11.6" r=".9" fill="#fff"/><ellipse cx="12" cy="15.6" rx="2.6" ry="1.9" fill="#fff" opacity=".85"/><circle cx="12" cy="15" r=".8" fill="currentColor"/></svg>'
};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const clone = o => JSON.parse(JSON.stringify(o));
const dmy = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : (d || '');
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmtScore = v => (Math.round(Number(v) * 10) / 10).toLocaleString('vi-VN');
const isExternal = t => /^https?:\/\//i.test(t || '');

const BLANK = {schema: 1, rev: '', status: 'illustration', score: null, scoreMax: 10, stance: 'neutral', period: '', updated: '',
  view: {mode: 'full', ratio: '1-2', showPeriod: true, leftTitle: 'Đánh giá ngành', rightTitle: 'Luận điểm chính', catalystTitle: 'Catalyst quan trọng', showCatalysts: true},
  theses: [], catalysts: []};
const THESIS = {title: '', text: '', sign: 'neutral', data: '', source: '', sourceUrl: '', catalyst: '', checkpoint: '', actionLabel: '', actionTarget: '', hidden: false};
const CATALYST = {title: '', when: '', sign: 'neutral', status: 'upcoming', note: '', source: '', sourceUrl: '', actionLabel: '', actionTarget: '', hidden: false};
function normalize(c) {
  const o = Object.assign(clone(BLANK), clone(c || {}));
  o.view = Object.assign(clone(BLANK.view), o.view || {});
  if (!RATIOS[o.view.ratio]) o.view.ratio = '1-2';
  if (!STANCE[o.stance]) o.stance = 'neutral';
  o.theses = (Array.isArray(o.theses) ? o.theses : []).map(t => Object.assign({id: uid('t')}, THESIS, t));
  o.catalysts = (Array.isArray(o.catalysts) ? o.catalysts : []).map(t => Object.assign({id: uid('c')}, CATALYST, t));
  return o;
}

/* ---------- Nạp: bản đăng (JSON) + bản nháp (IndexedDB) ---------- */
let published = normalize(window.SECTOR_ASSESSMENT?.[sector]), hasPublished = !!window.SECTOR_ASSESSMENT?.[sector], loadError = null;
const pubReady = fetch(DATA_URL, {cache: 'no-cache'}).then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
  .then(j => { published = normalize(j); hasPublished = true; }).catch(e => { if (!hasPublished) loadError = e; });
let db = null, draft = null, dbError = null;
const dbReady = new Promise(resolve => {
  try {
    const req = indexedDB.open('finsuccess-research', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('entries', {keyPath: 'id'});
    req.onsuccess = () => { db = req.result; const q = db.transaction('entries').objectStore('entries').get(KEY); q.onsuccess = () => { draft = q.result || null; resolve(); }; q.onerror = () => { dbError = q.error; resolve(); }; };
    req.onerror = () => { dbError = req.error; resolve(); }; req.onblocked = () => { dbError = new Error('blocked'); resolve(); };
  } catch (e) { dbError = e; resolve(); }
});
const ready = Promise.all([pubReady, dbReady]);
window.SectorBoot?.wait?.(ready);
const put = rec => new Promise((res, rej) => { if (!db) return rej(dbError || new Error('Trình duyệt không cho lưu')); const tx = db.transaction('entries', 'readwrite'); tx.objectStore('entries').put(rec); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
const del = () => new Promise((res, rej) => { if (!db) return res(); const tx = db.transaction('entries', 'readwrite'); tx.objectStore('entries').delete(KEY); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* chế độ riêng tư */ } };
const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const ssSet = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* chế độ riêng tư */ } };

const qs = new URLSearchParams(location.search);
if (qs.get('edit') === '1') lsSet(EDIT_KEY, '1'); else if (qs.get('edit') === '0') { lsSet(EDIT_KEY, null); lsSet(AUTH_KEY, null); lsSet(PW_KEY, null); ssSet(PW_KEY, null); }
// Bản trước (30/11/2026) đăng nhập bằng token/mật khẩu: xóa dấu vết còn lưu trên trình duyệt.
[TOKEN_KEY, AUTH_KEY, PW_KEY].forEach(k => lsSet(k, null)); ssSet(PW_KEY, null);
/* Analyst điền Đánh giá ngành trên Google Sheet chung (30/11/2026, người dùng chọn): ai được chia sẻ quyền sửa file thì điền được,
   mỗi sáng thứ Hai AI đọc sheet và ghi data/sector-assessment/<khóa>.json (scripts/import_assessment_sheet.py). Trang không còn
   khung chỉnh trên web; chế độ Analyst chỉ hiện nút mở sheet. Link sheet ở data/sector-assessment/_config.json (`sheetUrl`). */
const CONFIG_URL = new URL('../../data/sector-assessment/_config.json', SCRIPT).href;
let SHEET_URL = '';
fetch(CONFIG_URL, {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).then(j => { SHEET_URL = String(j.sheetUrl || ''); if (root) render(); }).catch(() => {});
const wantEdit = () => lsGet(EDIT_KEY) === '1';
const canEdit = wantEdit;
const current = () => published;  // bản nháp trình duyệt của khung chỉnh cũ không còn dùng
const viewMode = cfg => { const v = lsGet(VIEW_KEY); return v === 'compact' || v === 'full' ? v : cfg.view.mode === 'compact' ? 'compact' : 'full'; };

/* Nút gạt Khách | Analyst trên đầu mỗi trang ngành: Analyst = hiện nút "Điền trên Google Sheet"; Khách = chỉ xem. */
// Nhãn vẽ bằng CSS (content: attr) để labels-vi.js không đổi "Analyst" thành "Chuyên viên".
let modeEl;
function syncMode() {
  if (!modeEl) return;
  const on = canEdit();
  modeEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.m === 'analyst') === on)));
  modeEl.title = on ? 'Chế độ analyst: điền trên Google Sheet' : 'Chế độ khách (chỉ xem)';
}
function setMode(m) {
  lsSet(EDIT_KEY, m === 'analyst' ? '1' : null);
  if (root) render(); syncMode();
}
function mountMode() {
  if (modeEl || document.querySelector('.sa-mode')) return;
  const bar = document.querySelector('.fs-brandbar .in'); if (!bar) return;
  modeEl = el('div', 'sa-mode', '<button type="button" data-m="guest" aria-label="Khách"><span class="sa-mode-l" data-l="Khách"></span></button><button type="button" data-m="analyst" aria-label="Analyst"><span class="sa-mode-l" data-l="Analyst"></span></button>');
  modeEl.setAttribute('role', 'group'); modeEl.setAttribute('aria-label', 'Chế độ xem');
  modeEl.addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) setMode(b.dataset.m); });
  const theme = bar.querySelector('.fs-theme'); if (theme) theme.before(modeEl); else bar.append(modeEl);
  syncMode();
}
/* ---------- Đích nội bộ ---------- */
function targets() {
  const out = [];
  document.querySelectorAll('.majorpane[data-tab]').forEach(pane => {
    // Chỉ tab đang có trên thanh tab lớn (pane cũ đã dời hết thẻ như #mt4, #mt8 thì bỏ).
    const mt = pane.dataset.tab, btn = document.querySelector(`.majortabbtn[data-tab="${mt}"]`); if (!btn) return;
    const tab = btn.textContent.trim();
    const subs = [...pane.querySelectorAll('.pp-pane[data-sub],[role=tabpanel][data-sub]')].filter(p => p.closest('.majorpane') === pane);
    if (!subs.length) out.push({g: 'Tab', v: '#' + mt, t: tab});
    subs.forEach(p => {
      const lab = p.getAttribute('aria-labelledby') && document.getElementById(p.getAttribute('aria-labelledby')) || pane.querySelector(`[role=tab][data-sub="${p.dataset.sub}"]`);
      const h = p.querySelector('.pp-head h2')?.textContent.trim() || lab?.textContent.replace(/^\s*\d+\s*/, '').trim() || p.querySelector('h2')?.textContent.trim() || p.dataset.sub;
      out.push({g: 'Tab › sub-tab', v: `?sub=${p.dataset.sub}#${mt}`, t: `${tab} › ${h}`});
      p.querySelectorAll('section.pp-q[id]').forEach(q => {
        const n = q.querySelector('.pp-num')?.textContent.trim() || '', t = q.querySelector('h3')?.textContent.trim() || q.id;
        out.push({g: `Câu hỏi · ${tab} › ${h}`, v: '#' + q.id, t: `${n} ${t}`.trim()});
      });
    });
  });
  return out;
}
function go(target) {
  if (isExternal(target)) { window.open(target, '_blank', 'noopener'); return; }
  const u = new URL(target, location.href);
  if (u.pathname !== location.pathname) { location.assign(u.href); return; }
  const id = u.hash.slice(1);
  if (id && !/^mt\d+$/.test(id) && !u.search) {
    // #id: khung ngành (vd. retail-frame goTo) nghe hashchange → mở đúng tab/sub-tab rồi cuộn tới.
    history.pushState({sa: 1}, '', location.pathname + location.search + u.hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    // ?sub=…#mtN: khung ngành nghe popstate → route lại theo URL.
    history.pushState({sa: 1}, '', u.pathname + u.search + u.hash);
    window.dispatchEvent(new PopStateEvent('popstate', {state: {sa: 1}}));
  }
  // Khung ngành không mở được mục → tải lại theo URL để route lúc vào trang lo.
  setTimeout(() => {
    const t = id && !/^mt\d+$/.test(id) ? document.getElementById(id) : document.querySelector(`.majorpane[data-tab="${id || 'mt1'}"]`);
    if (!t || !t.getClientRects().length) location.assign(u.href);
    else if (id && !/^mt\d+$/.test(id)) { for (let d = t.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true; }
  }, 350);
}

/* ---------- Hiển thị ---------- */
let root;
function badge(sign, big) {
  const s = STANCE[sign] || STANCE.neutral;
  return `<span class="sa-ico sa-${STANCE[sign] ? sign : 'neutral'}${big ? ' sa-ico-lg' : ''}" title="${s.t}" role="img" aria-label="${s.t}">${ICON[s.icon]}</span>`;
}
const actLink = t => (t.actionTarget || '').trim()
  ? `<a class="sa-act" href="${esc(t.actionTarget)}" data-sa-target="${esc(t.actionTarget)}"${isExternal(t.actionTarget) ? ' target="_blank" rel="noopener"' : ''}>${esc(t.actionLabel || 'Xem chi tiết')} ${isExternal(t.actionTarget) ? '↗' : '→'}</a>` : '';
const srcLine = t => (t.source || t.sourceUrl) ? `<li><span class="sa-k">Nguồn</span>${t.sourceUrl && isExternal(t.sourceUrl) ? `<a href="${esc(t.sourceUrl)}" target="_blank" rel="noopener">${esc(t.source || t.sourceUrl)} ↗</a>` : esc(t.source)}</li>` : '';
function render() {
  const cfg = current(), mode = viewMode(cfg), v = cfg.view, st = STANCE[cfg.stance];
  root.className = `sa card sa-mode-${mode}`; root.style.setProperty('--sa-cols', RATIOS[v.ratio][1]);
  const noScore = cfg.score == null || cfg.score === '' || isNaN(Number(cfg.score));
  const scoreHtml = noScore ? '<span class="sa-noscore">Chưa chấm điểm</span>' : `<b>${fmtScore(cfg.score)}</b><span>/${esc(cfg.scoreMax || 10)}</span>`;
  const ill = cfg.status !== 'official' ? '<span class="sa-tag sa-tag-ill" title="Nội dung minh họa, chưa phải đánh giá chính thức">Minh họa</span>' : '';
  const meta = [v.showPeriod && cfg.period ? `Kỳ đánh giá: <b>${esc(cfg.period)}</b>` : '', cfg.updated ? `Cập nhật: <b>${esc(dmy(cfg.updated))}</b>` : ''].filter(Boolean).join('<br>');
  const list = cfg.theses.filter(t => !t.hidden && (t.title || t.text));
  const items = list.map(t => {
    const ev = [];
    if (t.data) ev.push(`<li><span class="sa-k">Số liệu</span>${esc(t.data)}</li>`);
    if (t.catalyst) ev.push(`<li><span class="sa-k">Catalyst</span>${esc(t.catalyst)}${t.checkpoint ? ` <span class="sa-check">· kiểm chứng: ${esc(t.checkpoint)}</span>` : ''}</li>`);
    else if (t.checkpoint) ev.push(`<li><span class="sa-k">Mốc kiểm chứng</span>${esc(t.checkpoint)}</li>`);
    const s = srcLine(t); if (s) ev.push(s);
    return `<li class="sa-item" data-id="${esc(t.id)}">${badge(t.sign)}<div class="sa-body"><div class="sa-ttl">${esc(t.title)}</div>${t.text ? `<p class="sa-txt">${esc(t.text)}</p>` : ''}${ev.length ? `<ul class="sa-ev">${ev.join('')}</ul>` : ''}${actLink(t)}</div></li>`;
  }).join('');
  const cats = v.showCatalysts ? cfg.catalysts.filter(c => !c.hidden && c.title) : [];
  const catHtml = cats.length ? `<div class="sa-cat"><div class="sa-h"><h3>${esc(v.catalystTitle || 'Catalyst quan trọng')}</h3></div><ol class="sa-cat-list">${cats.map(c => {
    const s = srcLine(c);
    return `<li class="sa-citem" data-id="${esc(c.id)}">${badge(c.sign)}<div class="sa-body"><div class="sa-ttl">${c.when ? `<span class="sa-when">${esc(dmy(c.when))}</span>` : ''}${esc(c.title)}${c.status && CSTATUS[c.status] ? `<span class="sa-cst sa-cst-${c.status}">${CSTATUS[c.status]}</span>` : ''}</div>${c.note ? `<p class="sa-txt">${esc(c.note)}</p>` : ''}${s ? `<ul class="sa-ev">${s}</ul>` : ''}${actLink(c)}</div></li>`;
  }).join('')}</ol></div>` : '';
  const empty = `<p class="sa-empty">Chưa có luận điểm cho kỳ này.${canEdit() ? ' Điền trên Google Sheet; dashboard cập nhật mỗi sáng thứ Hai.' : ''}</p>`;
  root.innerHTML = `
    <div class="sa-l">
      <div class="sa-h"><h2>${esc(v.leftTitle || 'Đánh giá ngành')}</h2>${ill}</div>
      <div class="sa-score sa-${cfg.stance}">${badge(cfg.stance, true)}<div><div class="sa-num">${scoreHtml}</div><div class="sa-st">${st.t}</div></div></div>
      ${meta ? `<p class="sa-meta">${meta}</p>` : ''}
      ${loadError && canEdit() ? `<p class="sa-draft">Không đọc được ${esc(DATA_PATH)} (${esc(loadError.message)}).</p>` : ''}
    </div>
    <div class="sa-r">
      <div class="sa-h"><h3>${esc(v.rightTitle || 'Luận điểm chính')}</h3>
        <div class="sa-tools"><div class="sa-seg" role="group" aria-label="Kiểu hiển thị"><button type="button" data-mode="compact" aria-pressed="${mode === 'compact'}">Gọn</button><button type="button" data-mode="full" aria-pressed="${mode === 'full'}">Đầy đủ</button></div>
        ${canEdit() ? (SHEET_URL ? `<a class="sa-edit-btn" href="${esc(SHEET_URL)}" target="_blank" rel="noopener" title="Analyst được chia sẻ quyền sửa file mới điền được; lên web mỗi sáng thứ Hai">Điền trên Google Sheet ↗</a>` : '<span class="sa-edit-btn" aria-disabled="true">Chưa cài link Google Sheet</span>') : ''}</div></div>
      ${list.length ? `<ol class="sa-list">${items}</ol>` : empty}
      <p class="sa-legend"><span>${badge('positive')}Tích cực</span><span>${badge('neutral')}Trung lập</span><span>${badge('negative')}Tiêu cực</span></p>
    </div>
    ${catHtml}`;
  root.querySelectorAll('.sa-seg button').forEach(b => b.addEventListener('click', () => { lsSet(VIEW_KEY, b.dataset.mode); render(); }));
  root.querySelectorAll('a.sa-act').forEach(a => a.addEventListener('click', e => {
    if (isExternal(a.dataset.saTarget) || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); go(a.dataset.saTarget);
  }));
}

/* ---------- Gắn vào trang: sub-tab Triển vọng của Tổng quan ngành (30/11/2026) ----------
   Tìm nút sub-tab có nhãn "Triển vọng" (Bia: "Luận điểm đầu tư") trên thanh .ov-nav của tab mt1, lấy pane theo
   aria-controls (dự phòng: data-sub / data-ov / data-section / data-xd-tab), đặt khối ngay dưới tiêu đề pane.
   Ngành mà engine chưa có Triển vọng thì thẻ do sector-overview.js dựng từ outlook-config.js (§42.2); không tìm được
   sub-tab Triển vọng nào thì đặt dự phòng đầu tab Tổng quan (chỗ Bản tin dữ liệu cũ). Bản tin dữ liệu #dataBrief bỏ hẳn
   (ẩn bằng CSS từ lần vẽ đầu, giữ trong DOM vì vài script ngành còn đọc). */
const OUTLOOK = /^\s*(\d+\s*)?(Triển vọng|Luận điểm đầu tư)/i;
const ownText = b => [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() || b.textContent;
function outlookPane(pane) {
  const btn = [...pane.querySelectorAll('.ov-nav [role=tab], .ov-nav button, .ov-nav a')].find(b => b.closest('.majorpane') === pane && OUTLOOK.test(ownText(b)));
  if (!btn) return null;
  const id = btn.getAttribute('aria-controls'), key = btn.dataset.sub || btn.dataset.ov || btn.dataset.section || btn.dataset.xdTab;
  let p = id && document.getElementById(id);
  if (!p && key) p = pane.querySelector(`[data-sub="${CSS.escape(key)}"]:not(button):not(a):not([role=tab])`) || document.getElementById('mt1-' + key) || document.getElementById('of-mt1-' + key);
  return p && pane.contains(p) && p !== btn ? p : null;
}
function place(pane, target) {
  if (target) {
    root.classList.add('sa-in-pane');
    const put = () => { const head = target.querySelector(':scope > .pp-head, :scope > header, :scope > .sectionhead, :scope > .ov-head'); if (head) head.after(root); else target.prepend(root); };
    put();
    // Khung dựng lại nội dung lúc mở thẻ (vd. sector-overview.js fill() ghi innerHTML): khối rơi khỏi trang thì gắn lại.
    // Chỉ theo dõi childList của khung và chỉ ghi khi khối đã rời trang, nên không tự kích lại vòng lặp.
    if ('MutationObserver' in window) new MutationObserver(() => { if (!root.isConnected && target.isConnected) put(); }).observe(target, {childList: true});
    return;
  }
  const brief = document.getElementById('dataBrief');
  if (brief && pane.contains(brief)) brief.before(root);
  else { const sec = pane.querySelector(':scope > .rf-section, :scope > section'); const navEl = sec?.querySelector(':scope > .ov-nav'); if (navEl) navEl.before(root); else pane.prepend(root); }
}
function mount() {
  if (document.getElementById('sectorAssessment')) return;
  const pane = document.querySelector('.majorpane[data-tab="mt1"]'); if (!pane) return;
  const brief = document.getElementById('dataBrief');
  if (brief) { brief.hidden = true; brief.classList.add('sa-replaced'); }
  root = el('section'); root.id = 'sectorAssessment'; root.setAttribute('aria-label', 'Đánh giá ngành');
  // Chờ thanh sub-tab ổn định rồi mới đặt: khung ngành có thể dựng .ov-nav muộn (trang không có SectorBoot), và lớp
  // sector-overview.js (§42.2) gộp Tổng quan về 2 thẻ + dựng thẻ Triển vọng cho ngành chưa có — nó báo xong bằng
  // html[data-ov-two="ok"] (lỗi: data-ov-two-error). Chờ tối đa ~15 giây rồi mới đặt dự phòng đầu tab.
  const ovLayer = !!document.querySelector('script[src*="sector-overview.js"]');
  const ovDone = () => { const d = document.documentElement.dataset; return d.ovTwo === 'ok' || !!d.ovTwoError || pane.querySelector('.ov-nav')?.dataset.ovTwo === 'done'; };
  let tries = 0;
  const attempt = () => {
    const waitOv = ovLayer && !ovDone(), target = waitOv ? null : outlookPane(pane);
    if (!target && (waitOv || !pane.querySelector('.ov-nav')) && ++tries < 100) { setTimeout(attempt, 150); return; }
    place(pane, target); render(); mountMode();
    window.SectorAssessment = {config: current, published: () => published, targets, go, render, repo: REPO, path: DATA_PATH, placement: target ? target.id || 'outlook' : 'top'};
  };
  attempt();
}
// Nút gạt hiện ngay khi có thanh đầu trang, không chờ dữ liệu đánh giá.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(mountMode, 0)); else setTimeout(mountMode, 0);
if (window.SectorBoot) SectorBoot.add(1250, () => ready.then(mount));
else ready.then(() => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : mount());
})();
