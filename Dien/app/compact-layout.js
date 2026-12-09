/* Bố cục gọn cho dashboard ngành (01/12/2026, học bố cục DNL IQ — xem compact-layout.css).
   1) Dải nhận diện ngành cạnh tên ngành: số mã, vốn hóa, P/E và P/B trung vị hiện tại so trung vị 5 năm (VNDirect theo phiên).
      Danh sách mã lấy từ window.<NGÀNH>_FIN.companies, định giá từ window.COMPANY_VALUATION; thiếu dữ liệu thì bỏ dải.
   2) Hàng tab con (.ov-nav/.pp-nav) dạng viên thuốc, bên phải: ngày dữ liệu của tab con + bộ chọn "Số kỳ" chung
      (đặt giá trị cho mọi ô Số kỳ của chart-types.js trong tab con đang mở).
   3) Đánh dấu ô lưới: thẻ chart = .cl-cell (nửa hàng), sơ đồ/bản đồ/bảng rộng = .cl-wide (cả hàng);
      dãy ô lẻ thì chart đầu (chart chính) trải cả hàng để không hở lưới.
   Chạy qua SectorBoot/DienBoot (mốc 2100, sau mọi module dựng bố cục); trang không có boot thì chạy sau DOMContentLoaded. */
(() => {
  'use strict';
  if (window.FsCompact) return;
  // Trang dùng chung một bộ BCTC với ngành khác (Xây dựng · VLXD dùng XD_FIN): data-groups trên thẻ script chọn nhóm của trang.
  const GROUPS = (document.currentScript && document.currentScript.dataset.groups || '').split(',').map(x => x.trim()).filter(Boolean);
  const root = document.documentElement;
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const med = a => { const s = a.filter(fin).sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const dmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };

  /* ---------- 1 · dải nhận diện ---------- */
  function finData() {
    for (const k of Object.keys(window)) {
      if (!/^[A-Z][A-Z0-9_]*_FIN$/.test(k)) continue;
      const d = window[k];
      if (d && Array.isArray(d.companies) && d.companies.some(c => c && c.ticker)) return d;
    }
    return null;
  }
  function idStrip() {
    const band = document.querySelector('header.fs-titleband'), h1 = band && band.querySelector('h1');
    if (!h1 || band.querySelector('.cl-id')) return;
    const F = finData(), CV = window.COMPANY_VALUATION && window.COMPANY_VALUATION.companies;
    if (!F || !CV) return;
    const rows = [...new Set(F.companies.filter(c => !GROUPS.length || GROUPS.includes(c.group)).map(c => c.ticker))].map(t => CV[t]).filter(v => v && fin(v.market_cap));
    if (rows.length < 3) return;
    const cap = rows.reduce((s, v) => s + v.market_cap, 0);
    const pe = med(rows.map(v => v.pe > 0 ? v.pe : null)), pe5 = med(rows.map(v => v.median5 && v.median5.pe > 0 ? v.median5.pe : null));
    const pb = med(rows.map(v => v.pb > 0 ? v.pb : null)), pb5 = med(rows.map(v => v.median5 && v.median5.pb > 0 ? v.median5.pb : null));
    const date = rows.map(v => v.date || '').sort().pop();
    const li = (k, v, title) => `<li${title ? ` title="${title}"` : ''}><span class="k">${k}</span><span class="v">${v}</span></li>`;
    const ul = el('ul', 'cl-id');
    ul.setAttribute('aria-label', 'Chỉ số ngành');
    ul.innerHTML = li('Số mã niêm yết', `${rows.length}<small>mã</small>`)
      + li('Vốn hóa ngành', `${nf(cap / 1000, 0)}<small>nghìn tỷ đ</small>`, 'Tổng vốn hóa các mã trong danh sách doanh nghiệp của ngành')
      + (fin(pe) ? li('P/E trung vị', `${nf(pe)}<small>lần</small>${fin(pe5) ? `<em>5 năm: ${nf(pe5)}</em>` : ''}`, 'Trung vị P/E các mã (P/E dương) · 5 năm: trung vị các trung vị P/E 5 năm của từng mã') : '')
      + (fin(pb) ? li('P/B trung vị', `${nf(pb, 2)}<small>lần</small>${fin(pb5) ? `<em>5 năm: ${nf(pb5, 2)}</em>` : ''}`, 'Trung vị P/B các mã · 5 năm: trung vị các trung vị P/B 5 năm của từng mã') : '');
    const row = el('div', 'cl-idrow');
    h1.replaceWith(row);
    row.append(h1, ul, el('span', 'cl-idsrc', `Nguồn: VNDirect${date ? ' · ' + dmy(date) : ''}`));
  }

  /* ---------- 2 · hàng tab con + số kỳ chung ---------- */
  const COUNTS = [[3, '3'], [5, '5'], [8, '8'], [10, '10'], [0, 'Tất cả']];
  let chosen = null;
  // Không bọc/dời thanh tab con: code chuyển tab con của nhiều ngành tìm khối nội dung qua nav.parentElement
  // (bọc nav vào khung mới từng làm tab con Phân bón, Cao su, Hóa chất… không đổi được nội dung — sửa 02/12/2026).
  // Bộ công cụ (ngày dữ liệu + Số kỳ) là phần tử anh em ngay sau nav, đặt cùng hàng bằng position:absolute.
  const hostOf = nav => nav.parentElement;
  const panesOf = nav => [...hostOf(nav).children].filter(n => n.matches('.pane-subpane, .pp-pane, .ov-pane'));
  const activePane = nav => panesOf(nav).find(p => p.classList.contains('active') && !p.hidden) || panesOf(nav).find(p => !p.hidden && getComputedStyle(p).display !== 'none');
  function pickValue(sel, want) {
    if (want === 0) return '0';
    const vals = [...sel.options].map(o => Number(o.value)).filter(v => v > 0);
    return vals.includes(want) ? String(want) : (vals.every(v => v < want) ? '0' : String(Math.max(...vals.filter(v => v < want))));
  }
  function applyCount(pane) {
    if (chosen == null || !pane) return;
    pane.querySelectorAll('.ct-switch select[data-ct-count]').forEach(sel => {
      const v = pickValue(sel, chosen);
      if (sel.value === v) return;
      sel.value = v;
      sel.dispatchEvent(new Event('change', {bubbles: true}));
    });
  }
  // Chừa chỗ cho bộ công cụ theo tab con có dòng "Dữ liệu mới nhất" dài nhất, không đổi khi chuyển tab con:
  // trước đây chừa theo tab con đang mở nên hàng tab xuống dòng khác nhau mỗi lần chuyển, trang nhảy (03/12/2026).
  function reserve(nav) {
    const tools = nav._clTools, at = tools.querySelector('.cl-asof'), per = tools.querySelector('.cl-period');
    const texts = panesOf(nav).map(p => { const a = p.querySelector(':scope > .pp-head .pp-asof, :scope > .ov-head .ov-asof'); return a ? a.textContent.trim() : ''; });
    const key = innerWidth + '|' + hostOf(nav).clientWidth + '|' + texts.join('|');
    if (nav._clW && nav._clW.key === key) return nav._clW.w;
    const keepPos = tools.style.position; tools.style.position = 'absolute'; // đo ở dạng cạnh hàng tab (khi xếp dưới hàng tab, khối này rộng cả hàng)
    at.style.cssText = 'overflow:hidden;text-overflow:ellipsis;min-width:0'; per.style.flexShrink = '0'; tools.style.maxWidth = '';
    const keepT = at.textContent, keepH = per.hidden; let w = 0;
    per.hidden = false;
    texts.forEach(t => { at.textContent = t; w = Math.max(w, tools.offsetWidth); });
    at.textContent = keepT; per.hidden = keepH; tools.style.position = keepPos;
    // Không chừa quá 40% bề ngang hàng tab: dòng ngày dữ liệu dài thì cắt "…", rê chuột xem đủ.
    w = Math.min(w, Math.round(hostOf(nav).clientWidth * .4));
    tools.style.maxWidth = w + 'px';
    nav._clW = {key, w};
    return w;
  }
  function unstick(tools) { tools.classList.remove('cl-sticky'); tools.style.top = ''; tools.style.removeProperty('margin-top'); tools.style.removeProperty('margin-bottom'); }
  function place(nav) {
    const tools = nav._clTools; if (!tools || !nav.offsetHeight) return;
    if (matchMedia('(max-width:760px)').matches) { unstick(tools); nav.style.paddingRight = ''; return; }
    // Hàng tab con dính (sticky): offsetTop khi đang dính là vị trí đã trượt xuống, bộ chọn Số kỳ từng rơi vào giữa nội dung (02/12/2026).
    // Đo vị trí gốc bằng cách tạm tắt sticky.
    // Hàng tab con luôn một hàng (tab Chính sách không rớt xuống dòng dưới): đủ chỗ cho bộ chọn Số kỳ cùng hàng thì để cùng hàng, không đủ thì xếp bộ chọn dưới hàng tab.
    nav.classList.remove('cl-stack'); nav.style.removeProperty('padding-right');
    const vt = [...nav.querySelectorAll('.tabbtn')].filter(b => b.getClientRects().length), nr0 = nav.getBoundingClientRect();
    const need = vt.length ? vt[vt.length - 1].getBoundingClientRect().right - nr0.left + nav.scrollLeft : 0, room = hostOf(nav).clientWidth - reserve(nav) - 16;
    const stack = need > room; nav.classList.toggle('cl-stack', stack);
    if (stack) { unstick(tools); return; }
    // Bộ chọn Số kỳ nằm cùng hàng và dính cùng hàng tab con (04/12/2026): sticky + margin âm để chồng lên đúng hàng tab.
    const cs = getComputedStyle(nav), Hn = nav.offsetHeight, Ht = tools.offsetHeight, Mb = parseFloat(cs.marginBottom) || 0, off = (Hn - Ht) / 2;
    tools.classList.add('cl-sticky');
    const navTop = nav.style.top;   // nav dính theo --geography-top (calc): bộ chọn Số kỳ bám cùng công thức để không lệch hàng khi biến đổi giá trị
    tools.style.top = navTop.includes('var(') ? `calc(${navTop} + ${Math.round(off)}px)` : Math.round((parseFloat(cs.top) || 0) + off) + 'px';
    tools.style.setProperty('margin-top', Math.round(off - Hn - Mb) + 'px', 'important');
    tools.style.setProperty('margin-bottom', Math.round(off + Mb) + 'px', 'important');
    const pr = (reserve(nav) + 16) + 'px';
    if (nav.style.paddingRight !== pr) nav.style.setProperty('padding-right', pr, 'important');
  }
  function syncTools(nav) {
    const tools = nav._clTools;
    if (!tools) return;
    const pane = activePane(nav);
    const asof = pane && pane.querySelector(':scope > .pp-head .pp-asof, :scope > .ov-head .ov-asof');
    const at = tools.querySelector('.cl-asof'), atx = asof ? asof.textContent.trim() : '';
    if (at.textContent !== atx) { at.textContent = atx; at.title = atx; }
    const has = !!(pane && pane.querySelector('.ct-switch select[data-ct-count]'));
    tools.querySelector('.cl-period').hidden = !has;
    if (pane) { pane.classList.toggle('cl-has-period', has); applyCount(pane); }
    tools.querySelectorAll('.cl-period button').forEach(b => { const v = String(chosen != null && Number(b.dataset.n) === chosen); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); });
    place(nav);
  }
  const navs = () => [...document.querySelectorAll('.cl-nav')];
  function subRows() {
    document.querySelectorAll('.ov-nav, .pp-nav').forEach(nav => {
      nav.querySelectorAll('.tabbtn').forEach(b => b.classList.toggle('cl-policy', /chính sách/i.test(b.textContent))); // khung nổi bật cho tab Chính sách
      if (nav._clTools || !panesOf(nav).length) return;
      const tools = el('div', 'cl-tools');
      const per = el('div', 'cl-period');
      per.setAttribute('role', 'group');
      per.setAttribute('aria-label', 'Số kỳ hiển thị cho mọi chart trong tab');
      per.innerHTML = '<span>Số kỳ</span>' + COUNTS.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="false">${t}</button>`).join('');
      per.addEventListener('click', e => {
        const b = e.target.closest('button[data-n]'); if (!b) return;
        chosen = Number(b.dataset.n);
        try { sessionStorage.setItem('fs-cl-count:' + location.pathname, String(chosen)); } catch (_) {}
        navs().forEach(syncTools);
      });
      tools.append(el('span', 'cl-asof'), per);
      nav._clTools = tools;
      nav.classList.add('cl-nav');
      nav.parentElement.classList.add('cl-navhost');
      nav.after(tools);
      nav.addEventListener('click', () => setTimeout(() => { syncTools(nav); cells(); }, 30));
      syncTools(nav);
    });
  }
  addEventListener('resize', () => navs().forEach(place));

  /* ---------- 3 · ô lưới ---------- */
  const WIDE = '.vm-scroll, .leaflet-container, .vt-wrap, .vc-wrap, .pf-filter, .pp-kpis, .kpis, iframe, .cl-wide-src';
  const visible = n => !n.hidden && getComputedStyle(n).display !== 'none';
  // Bảng rộng đang hiện (bảng ẩn sau nút "Bảng" không tính); tab con đang ẩn sẽ được tính lại khi mở.
  function wideTable(n) { return [...n.querySelectorAll('table')].some(t => t.getClientRects().length && (t.rows[0] ? t.rows[0].cells.length : 0) >= 6); }
  const isWide = n => n.matches(WIDE) || !!n.querySelector(WIDE) || wideTable(n);
  function items(panel) {
    const out = [];
    [...panel.children].forEach(c => {
      if (c.matches('.pp-ph') || !visible(c)) return;
      if (c.matches('.grid.two:not(.fs-arr-grid)')) [...c.children].forEach(g => { if (visible(g)) out.push(g); });
      else out.push(c);
    });
    return out;
  }
  // Chỉ đổi class khi kết quả khác (classList.add/remove luôn ghi lại thuộc tính → trình duyệt tính lại giao diện cả trang),
  // và chỉ tính các câu hỏi đang hiện: câu hỏi trong tab ẩn đo sai (bảng ẩn) và được tính khi tab đó mở (02/12/2026, đổi tab khựng).
  const shown = n => (n.checkVisibility ? n.checkVisibility() : !!n.offsetParent);
  function cells() {
    const panels = [...document.querySelectorAll('.pp-panel.pp-q')].filter(shown);
    panels.forEach(panel => {
      const list = items(panel), want = new Map();
      let run = [];
      // Dãy lẻ: chart đầu (chart chính của câu hỏi) trải cả hàng, các chart sau xếp từng cặp.
      const close = () => { if (run.length % 2) want.set(run[0], 'wide'); run = []; };
      list.forEach(n => {
        const card = n.matches('.card') || n.querySelector(':scope > .card');
        if (!card || isWide(n)) { want.set(n, 'wide'); close(); return; }
        want.set(n, 'cell'); run.push(n);
      });
      close();
      want.forEach((k, n) => { n.classList.toggle('cl-cell', k === 'cell'); n.classList.toggle('cl-wide', k === 'wide'); });
      panel.classList.toggle('cl-one', list.length === 1 && want.get(list[0]) === 'wide' && !isWide(list[0]));
    });
    // Hai câu hỏi liền nhau chỉ có một chart thường → đứng cạnh nhau (nửa hàng mỗi câu).
    new Set(panels.map(p => p.parentElement)).forEach(box => {
      box.classList.toggle('cl-qgrid', true);
      let run = [];
      const close = () => { run.forEach((p, i) => p.classList.toggle('cl-solo', !(run.length % 2 && i === run.length - 1))); run = []; };
      [...box.children].forEach(n => {
        if (!visible(n)) return;
        if (n.matches('.pp-panel.pp-q.cl-one')) run.push(n);
        else { n.classList.toggle('cl-solo', false); close(); }
      });
      close();
    });
  }


  function init() {
    try { ofTop(); } catch (e) { console.error('[compact] of-top', e); }
    root.classList.add('fs-compact');
    try { const s = sessionStorage.getItem('fs-cl-count:' + location.pathname); if (s != null && s !== '') chosen = Number(s); } catch (_) {}
    try { idStrip(); } catch (e) { console.error('[compact] id', e); }
    try { cells(); } catch (e) { console.error('[compact] cells', e); }
    try { subRows(); } catch (e) { console.error('[compact] subrow', e); }
    document.addEventListener('click', e => { if (e.target.closest?.('.majortabbtn')) setTimeout(() => { cells(); navs().forEach(syncTools); }, 60); });
  }
  // Thanh tab con (pp-nav/ov-nav dùng top:var(--of-top)) dính ngay dưới thanh tab chính. Trang nào chưa tự đặt --of-top thì tính ở đây,
  // nếu không thanh tab con dính ở top:0 và bị thanh tab chính che khi cuộn (09/12/2026). Trang tự đặt giá trị riêng thì giữ nguyên.
  let clOfTop = null;
  function ofTop() {
    const r = document.documentElement, m = document.querySelector('nav.majortabs, .majortabs'); if (!m) return;
    const cur = r.style.getPropertyValue('--of-top'); if (cur && cur !== clOfTop) return;
    const cs = getComputedStyle(m), v = (cs.position === 'sticky' ? Math.round((parseFloat(cs.top) || 0) + m.offsetHeight + 4) : 0) + 'px';
    clOfTop = v; if (cur !== v) r.style.setProperty('--of-top', v);
  }
  addEventListener('resize', ofTop);
  const refresh = () => { try { ofTop(); idStrip(); cells(); subRows(); } catch (e) { console.error('[compact]', e); } };
  window.FsCompact = {refresh};
  // Một số khung (thanh tab con, câu hỏi) dựng muộn hơn mốc boot: chạy lại khi trang báo đã dựng xong.
  window.addEventListener('dien:ready', refresh);
  window.addEventListener('sector:ready', refresh);
  window.addEventListener('load', refresh);
  const boot = window.SectorBoot || window.DienBoot;
  if (boot) boot.add(2100, init);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
  else setTimeout(init, 0);
})();
