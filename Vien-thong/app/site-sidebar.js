/* Thanh ngành bên trái (26/11/2026), mẫu chung chép vào mọi gói bằng scripts/sync_site_sidebar.py — sửa ở đây rồi chạy lại script.
   Cây ngành lấy từ data/site-nav.js (window.FS_SITE_NAV); đường dẫn lấy từ site-navigation.js (window.DashboardSite.href).
   Luôn hiện: máy tính, máy tính bảng là cột trái cố định; điện thoại (<768px) là dải ngành ngang dính đầu trang.
   Trang nhúng trong website tổng terminal.fisc.vn (html.fs-embed) cũng dựng thanh (30/11/2026): menu website tổng không có danh sách ngành.
   Khi nhúng: ẩn logo trong thanh (website tổng đã có logo), ô tra cứu vẫn dời vào thanh như khi mở thẳng. */
(() => {
  'use strict';
  const root = document.documentElement, NAV = window.FS_SITE_NAV;
  if (!NAV) return;
  root.classList.add('fs-has-sidebar');
  const OPEN = 'fs_sb_open_v1', SHUT = 'fs_sb_collapsed_v1';
  // Thu gọn / mở thanh (máy tính, máy tính bảng): nhớ lựa chọn; đặt lớp ngay từ đầu để không xô bố cục.
  try { if (localStorage.getItem(SHUT) === '1') root.classList.add('fs-sb-collapsed'); } catch (e) { /* mặc định mở */ }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const mobile = matchMedia('(max-width: 767px)');
  let opened = {};
  try { opened = JSON.parse(localStorage.getItem(OPEN) || '{}') || {}; } catch (e) { /* mặc định đóng */ }
  const saveOpen = () => { try { localStorage.setItem(OPEN, JSON.stringify(opened)); } catch (e) { /* chỉ phiên này */ } };

  function hrefOf(it) {
    const S = window.DashboardSite; if (!it.key || !S) return null;
    try {
      const u = new URL(S.href(it.key), location.href);
      if (it.sub) u.searchParams.set('sub', it.sub);
      if (it.hash) u.hash = it.hash;
      return u.href;
    } catch (e) { return null; }
  }
  function current() {
    return {key: document.querySelector('[data-site-navigation]')?.dataset.siteNavigation || '', sub: new URLSearchParams(location.search).get('sub') || ''};
  }
  // Mục đang xem: ngành con có sub khớp được ưu tiên; không khớp con nào thì tô ngành cha.
  function activeItem(cur) {
    const all = [];
    const walk = (items, trail) => items.forEach(it => { all.push({it, path: trail.concat(it)}); if (it.children) walk(it.children, trail.concat(it)); });
    NAV.groups.forEach(g => walk(g.items, []));
    const m = all.find(x => x.it.key === cur.key && x.it.sub && x.it.sub === cur.sub) || all.find(x => x.it.key === cur.key && !x.it.sub);
    return m ? {hit: m.it, path: m.path} : {hit: null, path: []};
  }
  // Tiêu đề nhóm đầu ("Ngành") có thể là mục bấm được (NAV.groups[0].key, vd. sectorintel): bấm chữ mở trang tổng quan, chevron riêng mở/đóng danh sách.
  const ROOT_ID = 'root', rootKey = NAV.groups[0].key || '';
  const groupId = it => 'g-' + it.label.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/gi, '-').toLowerCase();

  // Biểu tượng đường nét (kiểu Lucide, ISC) nhúng sẵn, không tải từ ngoài.
  const ICONS = {
    bank: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    candle: '<path d="M9 5v4"/><rect width="4" height="6" x="7" y="9" rx="1"/><path d="M9 15v2"/><path d="M17 3v2"/><rect width="4" height="8" x="15" y="5" rx="1"/><path d="M17 13v3"/><path d="M3 3v18h18"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    beam: '<path d="M5 4h14"/><path d="M5 20h14"/><path d="M12 4v16"/>',
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    factory: '<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1"/><path d="M12 18h1"/><path d="M7 18h1"/>',
    crane: '<path d="M3 21h18"/><path d="M7 21V7"/><path d="M7 7l12-3"/><path d="M7 7 3 10"/><path d="M17 4.5V10"/><rect x="15" y="10" width="4" height="4" rx="1"/>',
    hardhat: '<path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M14 6a6 6 0 0 1 6 6v3"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><rect x="2" y="15" width="20" height="4" rx="1"/>',
    bricks: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 9v6"/><path d="M16 15v6"/><path d="M16 3v6"/><path d="M3 15h18"/><path d="M3 9h18"/><path d="M8 15v6"/><path d="M8 3v6"/>',
    bottle: '<path d="M10 2h4"/><path d="M10 2v3l-2 3v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8l-2-3V2"/><path d="M8 13h8"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    anchor: '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
    ship: '<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    fish: '<path d="M3 12c3-5 9-7 14-4l4-3v14l-4-3c-5 3-11 1-14-4z"/><path d="M8.5 11h.01"/>',
    shrimp: '<path d="M19 8c-1-3-4-4-7-3-4 1-6 5-6 8 0 3 2 5 4 5"/><path d="m10 18-3 2"/><path d="m19 8 2 2"/><path d="M16 9h.01"/>',
    flask: '<path d="M10 2v7.31"/><path d="M14 9.3V1.99"/><path d="M8.5 2h7"/><path d="M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.52 16h12.96"/>',
    sack: '<path d="M8 3h8l-1 4h2l2 14H5L7 7h2z"/><path d="M9 13h6"/>',
    atom: '<circle cx="12" cy="12" r="1"/><path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z"/><path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    cube: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
    carton: '<path d="M8 2h8l2 5v15H6V7z"/><path d="M6 7h12"/>',
    beer: '<path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M9 12v6"/><path d="M13 12v6"/><path d="M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z"/><path d="M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/>',
    pig: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    tower: '<path d="M4.9 16.1C1 12.2 1 5.8 4.9 1.9"/><path d="M7.8 4.7a6.14 6.14 0 0 0-.8 7.5"/><circle cx="12" cy="9" r="2"/><path d="M16.2 4.8c2 2 2.26 5.11.8 7.47"/><path d="M19.1 1.9a9.96 9.96 0 0 1 0 14.1"/><path d="M9.5 18h5"/><path d="m8 22 4-11 4 11"/>'
  };
  const ico = it => ICONS[it.icon] ? `<i class="fs-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[it.icon]}</svg></i>` : '<i></i>';

  function itemHtml(it, act, depth) {
    const on = it === act.hit, cls = 'fs-sb-i' + (on ? ' on' : '') + (it.soon ? ' soon' : '') + (depth ? ' kid' : '');
    if (it.soon) return `<li><span class="${cls}" aria-disabled="true">${ico(it)}<span>${esc(it.label)}</span><small>Sắp có</small></span></li>`;
    const href = hrefOf(it);
    if (!it.children) return `<li><a class="${cls}" href="${esc(href || '#')}"${on ? ' aria-current="page"' : ''}>${ico(it)}<span>${esc(it.label)}</span></a></li>`;
    const id = groupId(it), inPath = act.path.includes(it), open = inPath || opened[id] === true;
    const head = href
      ? `<div class="fs-sb-par${on ? ' on' : ''}"><a class="fs-sb-i${on ? ' on' : ''}" href="${esc(href)}"${on ? ' aria-current="page"' : ''}>${ico(it)}<span>${esc(it.label)}</span></a><button type="button" class="fs-sb-tog" data-g="${id}" aria-expanded="${open}" aria-controls="fs-sb-${id}" aria-label="Mở ngành con của ${esc(it.label)}"></button></div>`
      : `<button type="button" class="fs-sb-i fs-sb-grp${inPath ? ' in' : ''}" data-g="${id}" aria-expanded="${open}" aria-controls="fs-sb-${id}">${ico(it)}<span>${esc(it.label)}</span><b class="fs-sb-chev" aria-hidden="true"></b></button>`;
    return `<li class="fs-sb-node">${head}<ul class="fs-sb-kids" id="fs-sb-${id}"${open ? '' : ' hidden'}>${it.children.map(c => itemHtml(c, act, depth + 1)).join('')}</ul></li>`;
  }

  // Điện thoại: dải ngang. Hàng 1 là ngành và nhóm; chạm nhóm thì hàng 2 hiện ngành con.
  function stripHtml(act) {
    const top = NAV.groups[0].items.filter(it => !it.soon);
    const lead = rootKey ? `<a class="fs-sbchip lead${act.root ? ' on' : ''}" href="${esc(hrefOf({key: rootKey}) || '#')}"${act.root ? ' aria-current="page"' : ''}>${esc(NAV.groups[0].short || NAV.groups[0].title)}</a>` : '';
    const chip = (it, extra) => {
      const on = it === act.hit || (it.children && act.path.includes(it));
      if (it.children) return `<button type="button" class="fs-sbchip grp${on ? ' on' : ''}" data-g="${groupId(it)}" aria-expanded="false">${esc(it.label)}<b class="fs-sb-chev" aria-hidden="true"></b></button>`;
      return `<a class="fs-sbchip${on ? ' on' : ''}" href="${esc(hrefOf(it) || '#')}"${it === act.hit ? ' aria-current="page"' : ''}>${esc(extra || it.label)}</a>`;
    };
    const subs = top.filter(it => it.children).map(it => {
      const kids = it.children.filter(c => !c.soon), all = it.key ? [chip({key: it.key, label: 'Toàn ngành'}, 'Toàn ngành')] : [];
      return `<div class="fs-strip-sub" data-g="${groupId(it)}" hidden>${all.join('')}${kids.map(c => chip(c)).join('')}</div>`;
    }).join('');
    return `<div class="fs-strip-row">${lead}${top.map(it => chip(it)).join('')}</div>${subs}`;
  }

  function build() {
    if (document.querySelector('.fs-sb')) return;
    const cur = current(), act = activeItem(cur);
    act.root = !!rootKey && cur.key === rootKey;
    const rootOpen = opened[ROOT_ID] !== false;
    const groupHead = (g, gi) => {
      const ico = gi ? '' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14h12M4 12V7M8 12V3M12 12V9" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
      if (gi || !rootKey) return `<div class="fs-sb-h${gi ? ' sub' : ''}">${ico}${esc(g.title)}</div>`;
      const h = hrefOf({key: rootKey}) || '#';
      return `<div class="fs-sb-h link${act.root ? ' on' : ''}"><a class="fs-sb-hlink" href="${esc(h)}" title="${esc(g.hint || g.title)}"${act.root ? ' aria-current="page"' : ''}>${ico}${esc(g.title)}</a><button type="button" class="fs-sb-tog" data-g="${ROOT_ID}" aria-expanded="${rootOpen}" aria-controls="fs-sb-${ROOT_ID}" aria-label="Mở hoặc đóng danh sách ngành"></button></div>`;
    };
    const homeA = document.querySelector('.fs-brandbar a[data-site-route="home"]'), logo = homeA?.querySelector('img');
    const sb = document.createElement('aside'); sb.className = 'fs-sb'; sb.setAttribute('aria-label', 'Danh mục ngành');
    sb.innerHTML = `<div class="fs-sb-top"><a class="fs-sb-logo" href="${esc(homeA?.href || hrefOf({key: 'home'}) || '../')}" aria-label="FinSuccess · trang tổng">${logo ? `<img src="${esc(logo.src)}" alt="FinSuccess">` : 'FinSuccess'}</a>`
      + '<button type="button" class="fs-sb-fold" aria-controls="fs-sb-body"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>'
      + '<button type="button" class="fs-sb-rail" aria-label="Mở thanh ngành"><span>Ngành</span></button>'
      + '<div class="fs-sb-search"></div><nav class="fs-sb-tree" id="fs-sb-body" aria-label="Ngành">'
      + NAV.groups.map((g, gi) => groupHead(g, gi) + `<ul${!gi && rootKey ? ` id="fs-sb-${ROOT_ID}"${rootOpen ? '' : ' hidden'}` : ''}>${g.items.map(it => itemHtml(it, act, 0)).join('')}</ul>`).join('')
      + '</nav>';
    document.body.prepend(sb);
    const strip = document.createElement('nav'); strip.className = 'fs-strip'; strip.setAttribute('aria-label', 'Danh mục ngành'); strip.innerHTML = stripHtml(act);
    const bar = document.querySelector('.fs-brandbar');
    if (bar) bar.after(strip); else document.body.prepend(strip);
    // Trang bọc iframe (Ngân hàng, Chứng khoán) ẩn mọi con của body ngoài danh sách giữ lại: thanh ngành luôn hiện.
    [sb, strip].forEach(el => { el.hidden = false; new MutationObserver(() => { if (el.hidden) el.hidden = false; }).observe(el, {attributes: true, attributeFilter: ['hidden']}); });

    // Đường dẫn trên đầu trang: Ngành › nhóm › ngành con.
    const inner = bar?.querySelector('.in');
    if (inner && act.path.length && !inner.querySelector('.fs-navpath')) {
      const crumb = document.createElement('nav'); crumb.className = 'fs-navpath'; crumb.setAttribute('aria-label', 'Đang xem');
      crumb.innerHTML = '<span>Ngành</span>' + act.path.map((it, i) => { const h = hrefOf(it), last = i === act.path.length - 1; return '<b aria-hidden="true">›</b>' + (h && !last ? `<a href="${esc(h)}">${esc(it.label)}</a>` : `<span${last ? ' aria-current="page"' : ''}>${esc(it.label)}</span>`); }).join('');
      inner.prepend(crumb);
    }

    // Nháy một nhịp lúc bấm xuống (chuột/chạm) hoặc gõ phím: thấy ngay mục đã nhận lệnh, kể cả khi trang kế tiếp tải chậm.
    const flash = e => {
      const el = e.target.closest && e.target.closest('a.fs-sb-i, button.fs-sb-i, .fs-sb-tog, .fs-sbchip'); if (!el || el.classList.contains('soon')) return;
      el.classList.remove('fs-flash'); void el.offsetWidth; el.classList.add('fs-flash');
      clearTimeout(el._fl); el._fl = setTimeout(() => el.classList.remove('fs-flash'), 480);
    };
    sb.addEventListener('pointerdown', e => { if (e.button === 0 || e.pointerType !== 'mouse') flash(e); });
    strip.addEventListener('pointerdown', e => { if (e.button === 0 || e.pointerType !== 'mouse') flash(e); });
    sb.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) flash(e); });
    strip.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) flash(e); });
    sb.addEventListener('click', e => {
      const t = e.target.closest('[data-g]'); if (!t || t.closest('.fs-strip')) return;
      const id = t.dataset.g, kids = sb.querySelector('#fs-sb-' + id), open = kids.hidden;
      kids.hidden = !open; sb.querySelectorAll(`[data-g="${id}"]`).forEach(b => b.setAttribute('aria-expanded', String(open)));
      opened[id] = open; saveOpen();
    });
    strip.addEventListener('click', e => {
      const b = e.target.closest('button.fs-sbchip'); if (!b) return;
      const id = b.dataset.g, row = strip.querySelector(`.fs-strip-sub[data-g="${id}"]`), open = row.hidden;
      strip.querySelectorAll('.fs-strip-sub').forEach(r => { r.hidden = true; });
      strip.querySelectorAll('button.fs-sbchip').forEach(x => x.setAttribute('aria-expanded', 'false'));
      row.hidden = !open; b.setAttribute('aria-expanded', String(open)); measure();
    });
    // Nhóm chứa ngành đang xem mở sẵn hàng con trên điện thoại.
    const grp = strip.querySelector('button.fs-sbchip.on'); if (grp && act.path.length > 1) grp.click();

    // Ô tra cứu: trong thanh trái trên máy tính, trở lại đầu trang trên điện thoại.
    const search = document.querySelector('.fs-search.fs-search-inline');
    const collapsed = () => root.classList.contains('fs-sb-collapsed');
    const place = () => {
      if (!search || !inner) return;
      if (mobile.matches || collapsed()) { if (search.parentElement !== inner) inner.insertBefore(search, inner.querySelector('.fs-theme')); }
      else if (search.parentElement !== sb.querySelector('.fs-sb-search')) sb.querySelector('.fs-sb-search').append(search);
    };
    place(); mobile.addEventListener?.('change', () => { place(); measure(); });

    // Nút « thu thanh về một dải hẹp bên trái; bấm dải hẹp để mở lại. Nhớ lựa chọn cho các lần mở trang sau.
    const fold = sb.querySelector('.fs-sb-fold'), rail = sb.querySelector('.fs-sb-rail');
    const syncFold = () => {
      const c = collapsed();
      fold.setAttribute('aria-expanded', String(!c)); fold.setAttribute('aria-label', c ? 'Mở thanh ngành' : 'Thu gọn thanh ngành'); fold.title = c ? 'Mở thanh ngành' : 'Thu gọn thanh ngành';
    };
    const setCollapsed = c => {
      root.classList.toggle('fs-sb-collapsed', c);
      try { localStorage.setItem(SHUT, c ? '1' : '0'); } catch (e) { /* chỉ phiên này */ }
      syncFold(); place();
      // Chart vẽ theo bề rộng khung: báo đổi kích thước sau khi lề trái đổi xong.
      setTimeout(() => dispatchEvent(new Event('resize')), 220);
      (c ? rail : fold).focus({preventScroll: true});
    };
    fold.addEventListener('click', () => setCollapsed(!collapsed()));
    rail.addEventListener('click', () => setCollapsed(false));
    syncFold();

    // Thanh tab lớn dính ngay dưới dải ngành trên điện thoại.
    function measure() { root.style.setProperty('--fs-strip-h', (mobile.matches ? strip.offsetHeight : 0) + 'px'); }
    measure(); addEventListener('resize', measure);
    // Sau khi trang tải xong (bố cục đã ổn định): đưa mục đang xem vào tầm nhìn của dải ngang / cột trái, không cuộn trang.
    const reveal = () => {
      const on = strip.querySelector('.fs-sbchip.on'); if (on && mobile.matches) on.parentElement.scrollLeft = on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2;
      const a = sb.querySelector('.fs-sb-i.on'), tr = sb.querySelector('.fs-sb-tree');
      if (a && !mobile.matches && tr.clientHeight > 200) { const ra = a.getBoundingClientRect(), rt = tr.getBoundingClientRect(); if (ra.bottom > rt.bottom - 8) tr.scrollTop += ra.bottom - rt.bottom + rt.height / 3; }
    };
    if (document.readyState === 'complete') setTimeout(reveal, 0); else addEventListener('load', () => setTimeout(reveal, 0), {once: true});

    // Trang tự đổi ?sub= khi bấm sub-tab (Thủy sản Cá tra/Tôm): tô lại mục đang xem.
    const resync = () => setTimeout(() => {
      const c = current(); if (c.sub === cur.sub && c.key === cur.key) return;
      cur.sub = c.sub; const a2 = activeItem(c);
      sb.querySelectorAll('.fs-sb-i.on,.fs-sb-par.on').forEach(n => { n.classList.remove('on'); n.removeAttribute('aria-current'); });
      sb.querySelectorAll('a.fs-sb-i').forEach(n => { if (a2.hit && n.getAttribute('href') === hrefOf(a2.hit)) { n.classList.add('on'); n.setAttribute('aria-current', 'page'); } });
    }, 0);
    document.addEventListener('click', resync); addEventListener('popstate', resync);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
