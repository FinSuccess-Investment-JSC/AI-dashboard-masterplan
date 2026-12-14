// Nhật ký chuyên viên cho dashboard ngành (người dùng chốt 11/12/2026, cùng ý tưởng tab cùng tên của Stock Dashboard).
// Thêm tab lớn "Nhật ký chuyên viên" vào trang có .majortabs; dữ liệu <Ngành>/journal.json
// {sector, entries:[{id,date,type,title,bodyHtml,body,author,status,src,ts}]}.
// AI (job GitLab sector-journal, updates/sector-journal-routine.md) soạn nháp status:"draft" khi giá biến động mạnh,
// khi EIA/OPEC/IEA… ra báo cáo hoặc đổi dự báo, và bản tổng hợp tuần. Nháp chỉ analyst thấy; bấm Duyệt mới đăng.
// Analyst mở khóa bằng token GitLab (quyền api trên repo AI-dashboard-masterplan), ghi qua GitLab Files API;
// pipeline pages tự phát hành sau vài phút. Nguồn duy nhất: assets/sector-journal.js → scripts/sync_sector_journal.py.
(function () {
  'use strict';
  var nav = document.querySelector('nav.majortabs');
  if (!nav || document.getElementById('pane-mtj')) return;
  var SECTOR = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  var PROJECT = 'finsuccess%2FAI-dashboard-masterplan', API = 'https://gitlab.fisc.vn/api/v4/projects/' + PROJECT;
  var TKEY = 'fs_sector_analyst_token', LKEY = 'fs_sector_journal_local:' + SECTOR;
  var TYPES = [['note', 'Short note'], ['data', 'Biến động giá & số liệu'], ['outlook', 'Báo cáo & dự báo'], ['rumor', 'Tin đồn — chưa xác minh'], ['weekly', 'Tổng hợp tuần']];
  var tname = function (t) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][0] === t) return TYPES[i][1]; return 'Short note'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmtD = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || ''); };
  var today = function () { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); };
  var token = function () { try { return localStorage.getItem(TKEY) || ''; } catch (e) { return ''; } };
  var TAGS = /^(B|STRONG|I|EM|U|S|BR|P|DIV|SPAN|UL|OL|LI|H3|H4|A|BLOCKQUOTE|SUB|SUP)$/;
  function clean(html) {
    var t = document.createElement('template'); t.innerHTML = html || '';
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) return;
        if (c.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED)$/.test(c.tagName)) { c.remove(); return; }
        walk(c);
        if (!TAGS.test(c.tagName)) { while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c); c.remove(); return; }
        [].slice.call(c.attributes).forEach(function (a) {
          if (c.tagName === 'A' && a.name === 'href' && /^https?:\/\//i.test(a.value)) { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
          else if (!(c.tagName === 'A' && (a.name === 'target' || a.name === 'rel'))) c.removeAttribute(a.name);
        });
      });
    })(t.content);
    return t.innerHTML;
  }
  var bodyOf = function (e) { return e.bodyHtml ? clean(e.bodyHtml) : esc(e.body || '').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>'); };

  // Tab + pane. research-layout.js và các lớp khác dựng lại thanh tab sau khi tải, nên nút được gắn lại
  // mỗi khi thanh tab đổi (MutationObserver chỉ thêm khi thiếu, không tự lặp) và tự bật/tắt pane của mình.
  var btn = document.createElement('button'); btn.className = 'majortabbtn fsj-tab'; btn.type = 'button'; btn.dataset.tab = 'mtj';
  btn.setAttribute('role', 'tab');
  var pane = document.createElement('div'); pane.className = 'majorpane'; pane.dataset.tab = 'mtj'; pane.id = 'pane-mtj'; pane.setAttribute('role', 'tabpanel');
  var lastPane = document.querySelectorAll('.majorpane'); lastPane = lastPane[lastPane.length - 1];
  (lastPane ? lastPane.parentNode : document.body).insertBefore(pane, lastPane ? lastPane.nextSibling : null);
  function showMine() {
    document.querySelectorAll('.majorpane').forEach(function (x) { x.classList.toggle('active', x === pane); x.hidden = x !== pane; });
    document.querySelectorAll('.majortabbtn').forEach(function (x) { x.classList.toggle('active', x === btn); x.setAttribute('aria-selected', x === btn ? 'true' : 'false'); });
    if (location.hash !== '#mtj') { history.replaceState(null, '', '#mtj'); window.scrollTo({ top: 0 }); }
  }
  btn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); want = true; showMine(); });
  function attach() {
    var n = document.querySelector('.majortabbtn:not(.fsj-tab)'); n = n && n.parentElement; if (!n) return;
    if (btn.parentElement !== n) { n.appendChild(btn); }
    var k = [].filter.call(n.querySelectorAll('.majortabbtn'), function (b) { return b !== btn; }).length;
    var label = (/^\d+\./.test((n.querySelector('.majortabbtn') || {}).textContent || '') ? (k + 1) + '. ' : '') + 'Nhật ký chuyên viên';
    if (btn.textContent !== label) btn.textContent = label;
    if (!n._fsjObs) { n._fsjObs = new MutationObserver(function () { if (!n.contains(btn)) attach(); }); n._fsjObs.observe(n, { childList: true }); }
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.majortabbtn'); if (b && b !== btn) { want = false; pane.classList.remove('active'); pane.hidden = true; btn.classList.remove('active'); btn.setAttribute('aria-selected', 'false'); }
  }, true);
  // Mở thẳng bằng #mtj: lớp tab của trang có thể chọn lại tab 1 sau khi tải; giữ tab Nhật ký cho tới khi người dùng bấm tab khác.
  var want = location.hash === '#mtj';
  new MutationObserver(function () { if (want && (pane.hidden || !pane.classList.contains('active'))) showMine(); }).observe(pane, { attributes: true, attributeFilter: ['hidden', 'class'] });
  var tries = 0; (function loop() { attach(); if (want) showMine(); if (++tries < 20) setTimeout(loop, 250); })();

  var pub = [], filter = 'all', q = '', openIds = {}, fileSha = null;
  function local() { try { return JSON.parse(localStorage.getItem(LKEY) || '{}'); } catch (e) { return {}; } }
  function entries() {
    var map = {}; pub.forEach(function (e) { map[e.id] = e; });
    var loc = local(); Object.keys(loc).forEach(function (id) { var e = loc[id], p = map[id]; if (!p || (e.ts || '') > (p.ts || '')) map[id] = e; });
    var an = !!token();
    return Object.keys(map).map(function (k) { return map[k]; }).filter(function (e) { return !e.deleted && (e.status !== 'draft' || an); })
      .sort(function (a, b) { return ((b.date || '') + (b.ts || '')).localeCompare((a.date || '') + (a.ts || '')); });
  }
  var chip = 'border:1px solid #D6DDE8;border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer;';
  function render() {
    var all = entries(), an = !!token(), list = all.filter(function (e) {
      if (filter !== 'all' && e.type !== filter) return false;
      return !q || ((e.title || '') + ' ' + (e.body || '')).toLowerCase().indexOf(q) >= 0;
    });
    pane.innerHTML = '<h2 class="sec">Nhật ký chuyên viên — cập nhật ngành mới nhất</h2><div class="card fsj-card" style="padding:20px 24px">'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px">'
      + [['all', 'Tất cả']].concat(TYPES).map(function (t) { var on = filter === t[0]; return '<button type="button" class="fsj-f" data-f="' + t[0] + '" style="' + chip + 'background:' + (on ? '#1D2678;color:#fff' : '#fff;color:#334155') + '">' + esc(t[0] === 'rumor' ? 'Tin đồn' : t[1]) + '</button>'; }).join('')
      + '<input type="search" class="fsj-q" placeholder="Tìm trong nhật ký…" value="' + esc(q) + '" style="margin-left:auto;min-width:180px;padding:6px 10px;border:1px solid #D6DDE8;border-radius:8px;font:inherit;font-size:13px">'
      + '<button type="button" class="fsj-new" style="border:0;border-radius:8px;padding:7px 14px;background:#1D2678;color:#fff;font-weight:600;cursor:pointer">＋ Viết ghi chú</button></div>'
      + '<div class="fsj-form"></div>'
      + (list.length ? list.map(function (e, i) {
        if (!(e.id in openIds)) openIds[e.id] = i === 0 && !q;
        var draft = e.status === 'draft';
        return '<details class="fsj-item" data-id="' + esc(e.id) + '"' + (q || openIds[e.id] ? ' open' : '') + ' style="border:1px solid #E1E6EE;border-radius:10px;margin:10px 0;background:#fff">'
          + '<summary style="list-style:none;cursor:pointer;padding:12px 14px;display:block"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;font-size:12.5px;color:#64748B">'
          + '<b style="color:#243878">' + fmtD(e.date) + '</b>'
          + '<span style="border-radius:6px;padding:1px 8px;font-weight:600;' + (e.type === 'rumor' ? 'background:#FFF4D6;color:#8A6100' : 'background:#E6F6F6;color:#1D6F72') + '">' + esc(tname(e.type)) + '</span>'
          + (e.author ? '<span>' + esc(e.author) + '</span>' : '')
          + (draft ? '<span title="Bản nháp do AI soạn, chỉ analyst thấy." style="border-radius:6px;padding:1px 8px;background:#FDE8EE;color:#861C52;font-weight:600">Nháp AI — chờ duyệt</span>' : '')
          + (an ? '<span style="margin-left:auto;display:inline-flex;gap:10px">' + (draft ? '<a href="#" data-ok="' + esc(e.id) + '" style="font-weight:700;color:#1D6F72">Duyệt</a>' : '') + '<a href="#" data-edit="' + esc(e.id) + '">Sửa</a><a href="#" data-del="' + esc(e.id) + '" style="color:#a33a48">Xóa</a></span>' : '')
          + '</div><div style="font-weight:650;font-size:16px;color:#243878;margin-top:6px">' + esc(e.title || (e.body || '').split('\n')[0].slice(0, 90)) + '</div></summary>'
          + '<div class="fsj-body" style="font-size:14.5px;line-height:1.6;color:#334155;padding:10px 14px 14px;border-top:1px solid #EEF2F7;overflow-wrap:anywhere">' + bodyOf(e) + '</div></details>';
      }).join('') : '<p style="color:#64748B;margin:8px 0">' + (all.length ? 'Không có ghi chú khớp bộ lọc.' : 'Chưa có ghi chú nào.') + '</p>')
      + '<p style="font-size:12px;color:#64748B;margin:12px 0 0">Ghi chú của chuyên viên FinSuccess, không phải khuyến nghị đầu tư. Tin đồn chưa được xác minh.</p></div>';
  }

  // GitLab Files API
  var FPATH = encodeURIComponent(SECTOR + '/journal.json');
  function api(method, url, body) {
    return fetch(API + url, { method: method, headers: Object.assign({ 'PRIVATE-TOKEN': token() }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (r.status === 404 && method === 'GET') return null; if (!r.ok) throw Object.assign(new Error(r.statusText), { status: r.status }); return r.json(); });
  }
  var b64e = function (s) { return btoa(unescape(encodeURIComponent(s))); }, b64d = function (s) { return decodeURIComponent(escape(atob(s.replace(/\s/g, '')))); };
  function toast(msg, ok) {
    var t = document.createElement('div'); t.textContent = msg;
    t.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:10001;max-width:380px;padding:10px 14px;border-radius:10px;color:#fff;font-size:13.5px;box-shadow:0 6px 20px rgba(15,23,42,.25);background:' + (ok === false ? '#a33a48' : '#1D2678');
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }
  function save(x, attempt) {
    var loc = local(); loc[x.id] = x; try { localStorage.setItem(LKEY, JSON.stringify(loc)); } catch (e) {}
    render(); toast('Đang lưu…');
    api('GET', '/repository/files/' + FPATH + '?ref=main').then(function (cur) {
      var doc = cur ? JSON.parse(b64d(cur.content)) : { sector: SECTOR, entries: [] };
      doc.entries = (doc.entries || []).filter(function (e) { return e.id !== x.id; });
      if (!x.deleted) doc.entries.push(x);
      doc.entries.sort(function (a, b) { return ((b.date || '') + (b.ts || '')).localeCompare((a.date || '') + (a.ts || '')); });
      return api(cur ? 'PUT' : 'POST', '/repository/files/' + FPATH, { branch: 'main', content: b64e(JSON.stringify(doc, null, 1) + '\n'), encoding: 'base64',
        commit_message: 'Nhật ký ngành ' + SECTOR + ': ' + (x.deleted ? 'xóa ' : x.status === 'draft' ? 'sửa nháp ' : '') + (x.title || x.date), last_commit_id: cur ? cur.last_commit_id : undefined });
    }).then(function () { toast('Đã lưu. Trang công khai cập nhật sau vài phút.'); })
      .catch(function (e) {
        if ((e.status === 400 || e.status === 409) && !attempt) return save(x, 1);
        toast('Chưa lưu được (' + (e.status === 401 || e.status === 403 ? 'token không hợp lệ' : 'lỗi mạng') + '). Ghi chú vẫn giữ trên trình duyệt này.', false);
      });
  }
  function unlock() {
    if (token()) return true;
    var t = window.prompt('Token analyst (GitLab, quyền api trên repo dashboard ngành):');
    if (!t) return false; try { localStorage.setItem(TKEY, t.trim()); } catch (e) {} render(); return true;
  }
  function form(e) {
    e = e || { id: '', date: today(), type: 'note', title: '', body: '', author: (localStorage.getItem('fs_journal_author') || '') };
    var inp = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #D6DDE8;border-radius:8px;font:inherit;font-size:14px';
    var box = pane.querySelector('.fsj-form');
    box.innerHTML = '<form style="background:#F8FAFC;border:1px solid #E1E6EE;border-radius:10px;padding:14px;margin-bottom:12px;display:grid;gap:10px">'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">'
      + '<label>Ngày<input name="date" type="date" required value="' + esc(e.date) + '" style="' + inp + '"></label>'
      + '<label>Loại<select name="type" style="' + inp + '">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === e.type ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>'
      + '<label>Người viết<input name="author" value="' + esc(e.author) + '" style="' + inp + '"></label></div>'
      + '<label>Tiêu đề<input name="title" value="' + esc(e.title) + '" style="' + inp + '"></label>'
      + '<label>Nội dung<div class="fsj-ed" contenteditable="true" style="' + inp + ';min-height:160px;background:#fff;line-height:1.6">' + bodyOf(e) + '</div></label>'
      + '<div style="display:flex;gap:8px"><button type="submit" style="border:0;border-radius:8px;padding:8px 16px;background:#1D2678;color:#fff;font-weight:600;cursor:pointer">' + (e.status === 'draft' ? 'Lưu nháp' : 'Đăng') + '</button>'
      + '<button type="button" class="fsj-cancel" style="border:1px solid #D6DDE8;border-radius:8px;padding:8px 16px;background:#fff;cursor:pointer">Hủy</button></div></form>';
    var f = box.querySelector('form'), ed = box.querySelector('.fsj-ed');
    box.querySelector('.fsj-cancel').onclick = function () { box.innerHTML = ''; };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var x = Object.assign({}, e, { id: e.id || ('m' + Date.now().toString(36)), date: f.date.value, type: f.type.value, title: f.title.value.trim(),
        bodyHtml: clean(ed.innerHTML), body: ed.innerText.trim(), author: f.author.value.trim(), ts: new Date().toISOString() });
      if (!x.body) { ed.focus(); return; }
      try { localStorage.setItem('fs_journal_author', x.author); } catch (er) {}
      box.innerHTML = ''; save(x);
    };
  }
  pane.addEventListener('click', function (ev) {
    var t = ev.target, f = t.closest('.fsj-f');
    if (f) { filter = f.dataset.f; render(); return; }
    if (t.closest('.fsj-new')) { if (unlock()) form(); return; }
    var id = t.getAttribute && (t.getAttribute('data-ok') || t.getAttribute('data-edit') || t.getAttribute('data-del'));
    if (!id) return; ev.preventDefault();
    var e = entries().filter(function (x) { return x.id === id; })[0]; if (!e) return;
    if (t.hasAttribute('data-ok')) { var a = Object.assign({}, e, { ts: new Date().toISOString(), approvedAt: today() }); delete a.status; save(a); }
    else if (t.hasAttribute('data-edit')) form(e);
    else if (window.confirm('Xóa ghi chú này?')) save(Object.assign({}, e, { deleted: true, ts: new Date().toISOString() }));
  });
  pane.addEventListener('toggle', function (ev) { var d = ev.target; if (d.classList && d.classList.contains('fsj-item') && !q) openIds[d.dataset.id] = d.open; }, true);
  pane.addEventListener('input', function (ev) { if (ev.target.classList.contains('fsj-q')) { q = ev.target.value.toLowerCase(); var pos = ev.target.selectionStart; render(); var n = pane.querySelector('.fsj-q'); n.focus(); n.setSelectionRange(pos, pos); } });

  render();
  fetch('journal.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.entries) { pub = d.entries; render(); } }).catch(function () {});
})();
