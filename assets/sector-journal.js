// Nhật ký chuyên viên cho dashboard ngành (người dùng chốt 11/12/2026, cùng ý tưởng tab cùng tên của Stock Dashboard).
// Thêm tab lớn "Nhật ký chuyên viên" vào trang có .majortabs; dữ liệu <Ngành>/journal.json
// {sector, entries:[{id,date,type,title,bodyHtml,body,author,status,src,ts}]}.
// AI (job GitLab sector-journal, updates/sector-journal-routine.md) soạn nháp status:"draft" khi giá biến động mạnh,
// khi EIA/OPEC/IEA… ra báo cáo hoặc đổi dự báo, và bản tổng hợp tuần. Nháp chỉ analyst thấy; bấm Duyệt mới đăng.
// Analyst mở khóa bằng mật khẩu analyst (như Stock: token GitLab mã hóa trong assets/analyst-vault*.json), ghi qua GitLab Files API;
// pipeline pages tự phát hành sau vài phút.
// 18/12/2026: giao diện và trình soạn thảo theo Nhật ký của Stock dashboard (định dạng như Word, khung ảnh đơn/đôi,
// bảng, phóng ảnh, mũi tên đóng/mở, nút analyst ẩn với khách, tự thử lại khi gửi hỏng + nút Gửi lại).
// 18/12/2026: chế độ "AI tóm tắt tài liệu" như Stock: file tải lên inbox/_nhatky/<Ngành>/<id>/ (pages bỏ qua thư mục _),
// kèm huong-dan.txt; mục needsSummary + files, job GitLab sector-journal-summary viết tóm tắt (routine phần C), analyst duyệt. Nguồn duy nhất: assets/sector-journal.js → scripts/sync_sector_journal.py.
// Tài liệu đính kèm cho khách đọc ngay trong ghi chú (18/12/2026, chép từ note-files.js của Stock dashboard, đổi sang GitLab).
// entry.attach = [{n, f: '<Ngành>/note-files/<id>/<file>'} | {n, u: 'https://…'}]. File nằm trong thư mục ngành nên pages
// công khai; analyst vừa đăng (pages chưa chạy xong) thì đọc thẳng từ repo bằng token đang mở.
// PDF vẽ bằng pdf.js, Word bằng docx-preview, HTML (lưu đuôi .html.txt) chạy trong iframe sandbox.
(function () {
  if (window.FSNoteFiles) return;
  var CDN = 'https://cdn.jsdelivr.net/npm/', PDFV = 'pdfjs-dist@3.11.174/';
  var EXT = ['pdf', 'docx', 'html', 'htm'], MAX = 20 * 1024 * 1024, MAXN = 5;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SECT = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  var GL = 'https://gitlab.fisc.vn/api/v4/projects/finsuccess%2FAI-dashboard-masterplan', TKEY = 'fs_sector_analyst_token';
  var gtok = function () { try { return localStorage.getItem(TKEY) || ''; } catch (e) { return ''; } };
  var PATH = /^([\w-]+)\/note-files\/([\w-]+)\/([\w-]+\.(?:pdf|docx|html\.txt))$/;
  var libs = {}, bytes = {};
  function lib(u) {
    return libs[u] || (libs[u] = new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = CDN + u; s.onload = ok;
      s.onerror = function () { delete libs[u]; s.remove(); fail(new Error('lib')); }; document.head.appendChild(s);
    }));
  }
  function kind(a) {
    if (a.u) return 'link';
    return /\.pdf$/.test(a.f) ? 'pdf' : /\.docx$/.test(a.f) ? 'docx' : 'html';
  }
  function valid(a) { var p; return !!a && (a.u ? /^https:\/\/[^\s"'<>]+$/i.test(a.u) : !!(p = PATH.exec(a.f || '')) && p[1] === SECT); }
  function url(a) {
    var m = PATH.exec(a.f);
    return 'note-files/' + m[2] + '/' + m[3];
  }
  // Link chỉ nhúng được khi trang đích cho phép; trang khác hiện thẻ link mở tab mới, không để khung trắng.
  function embedUrl(u) {
    var x; try { x = new URL(u); } catch (e) { return ''; }
    var h = x.hostname, m;
    if (h === 'pages.fisc.vn' || /\.github\.io$/.test(h)) return u;
    if (h === 'drive.google.com' && (m = /\/file\/d\/([\w-]+)/.exec(x.pathname))) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    if (h === 'docs.google.com' && (m = /^\/(document|spreadsheets|presentation)\/d\/([\w-]+)/.exec(x.pathname)) && m[2] !== 'e') return 'https://docs.google.com/' + m[1] + '/d/' + m[2] + '/preview';
    if (/(^|\.)youtube\.com$/.test(h) && /^[\w-]{11}$/.test(x.searchParams.get('v') || '')) return 'https://www.youtube.com/embed/' + x.searchParams.get('v');
    if (h === 'youtu.be' && /^\/[\w-]{11}$/.test(x.pathname)) return 'https://www.youtube.com/embed' + x.pathname;
    return '';
  }
  function html(list) {
    list = (list || []).filter(valid); if (!list.length) return '';
    var first = true;
    return '<div class="fsn">' + list.map(function (a) {
      var k = kind(a), em = k === 'link' ? embedUrl(a.u) : 'x', host = ''; if (a.u) { try { host = new URL(a.u).hostname; } catch (e) {} }
      var tag = '<span class="fsn-k">' + { pdf: 'PDF', docx: 'Word', html: 'HTML', link: 'Link' }[k] + '</span><b>' + esc(a.n || host || 'Tài liệu') + '</b>';
      if (!em) return '<a class="fsn-l" href="' + esc(a.u) + '" target="_blank" rel="noopener noreferrer">' + tag + '<i>' + esc(host) + ' · Mở ↗</i></a>';
      var open = first; first = false;
      return '<details class="fsn-d"' + (open ? ' open' : '') + '><summary>' + tag + '<i>Đọc tại đây ▾</i></summary><div class="fsn-v" data-k="' + k + '" data-s="' + esc(a.u ? em : a.f) + '"></div>'
        + (k === 'html' ? '' : '<p><a href="' + esc(a.u || url(a)) + '" target="_blank" rel="noopener noreferrer">' + (k === 'docx' ? 'Tải file Word ↓' : 'Mở tab mới ↗') + '</a></p>') + '</details>';
    }).join('') + '</div>';
  }
  // Bản trên website; analyst vừa đăng (website chưa build) thì đọc thẳng từ repo bằng key đang mở.
  function load(f) {
    if (bytes[f]) return bytes[f];
    var p = fetch(url({ f: f })).then(function (r) { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); }).catch(function (er) {
      var key = gtok(); if (!key) throw er;
      return fetch(GL + '/repository/files/' + encodeURIComponent(f) + '/raw?ref=main', { headers: { 'PRIVATE-TOKEN': key } })
        .then(function (r) { if (!r.ok) throw er; return r.arrayBuffer(); });
    });
    bytes[f] = p; p.catch(function () { delete bytes[f]; });
    return p;
  }
  function frame(v, sandbox) {
    var fr = document.createElement('iframe'); fr.title = 'Tài liệu đính kèm'; if (sandbox != null) fr.setAttribute('sandbox', sandbox);
    v.textContent = ''; v.appendChild(fr); return fr;
  }
  function blank(fr, css) {
    var d = fr.contentDocument; d.open(); d.write('<!DOCTYPE html><meta charset="utf-8"><style>' + css + '</style><p hidden>'); d.close(); return d;   // không viết thẻ đóng body: build chèn script theo chuỗi đó
  }
  function pdf(v, buf) {
    var fr, d;
    return lib(PDFV + 'build/pdf.min.js').then(function () {
      var L = window.pdfjsLib; L.GlobalWorkerOptions.workerSrc = CDN + PDFV + 'build/pdf.worker.min.js';
      // ownerDocument: font của PDF phải nạp vào đúng document chứa canvas, không thì chữ thành ô vuông.
      fr = frame(v); d = blank(fr, 'body{margin:0;padding:10px;background:#E9EDF3}div{margin:0 auto 10px;max-width:1000px;background:#fff;box-shadow:0 1px 4px rgba(15,23,42,.2)}canvas{display:block;width:100%}');
      return L.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false, ownerDocument: d, cMapUrl: CDN + PDFV + 'cmaps/', cMapPacked: true, standardFontDataUrl: CDN + PDFV + 'standard_fonts/' }).promise;
    }).then(function (doc) {
      return doc.getPage(1).then(function (p1) {
        var vp = p1.getViewport({ scale: 1 }), box = [], done = {};
        var draw = function (n) {
          if (n > doc.numPages || done[n]) return; done[n] = true;
          doc.getPage(n).then(function (p) {
            var b = box[n - 1], w = b.clientWidth || 800, s = p.getViewport({ scale: 1 });
            var q = p.getViewport({ scale: w * Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)) / s.width }), c = d.createElement('canvas');
            c.width = q.width; c.height = q.height; b.style.aspectRatio = s.width + '/' + s.height;
            return p.render({ canvasContext: c.getContext('2d'), viewport: q }).promise.then(function () { b.appendChild(c); });
          }).catch(function () { done[n] = false; });
        };
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var n = +e.target.dataset.n; draw(n); draw(n + 1); } }); });
        for (var i = 1; i <= doc.numPages; i++) { var b = d.createElement('div'); b.dataset.n = i; b.style.aspectRatio = vp.width + '/' + vp.height; d.body.appendChild(b); box.push(b); io.observe(b); }
      });
    });
  }
  function docx(v, buf) {
    return lib('jszip@3.10.1/dist/jszip.min.js').then(function () { return lib('docx-preview@0.3.5/dist/docx-preview.min.js'); }).then(function () {
      // sandbox không có allow-scripts: link javascript: trong file không chạy được.
      var fr = frame(v, 'allow-same-origin allow-popups'), d = blank(fr, 'body{margin:0;background:#E9EDF3}.docx-wrapper{background:none!important;padding:10px!important}.docx-wrapper>section.docx{margin-bottom:10px!important;max-width:100%;box-sizing:border-box}@media(max-width:700px){.docx-wrapper>section.docx{padding:18px!important;min-height:0!important}}img{max-width:100%}');
      var base = d.createElement('base'); base.target = '_blank'; d.head.appendChild(base);
      var st = d.createElement('div'); d.head.appendChild(st);
      return window.docx.renderAsync(new Blob([buf]), d.body, st, { ignoreWidth: v.clientWidth < 700, ignoreHeight: v.clientWidth < 700, useBase64URL: true });
    });
  }
  function show(v) {
    var k = v.dataset.k, s = v.dataset.s;
    if (k === 'link') { var fr = frame(v, 'allow-scripts allow-same-origin allow-popups allow-forms allow-presentation'); fr.allowFullscreen = true; fr.referrerPolicy = 'strict-origin-when-cross-origin'; fr.src = s; return; }
    v.textContent = 'Đang mở tài liệu…';
    load(s).then(function (buf) {
      if (k === 'pdf') return pdf(v, buf);
      if (k === 'docx') return docx(v, buf);
      frame(v, 'allow-scripts allow-popups').srcdoc = new TextDecoder().decode(buf);
    }).catch(function (e) {
      v.textContent = e && e.message === 'http' ? 'Tài liệu đang được đưa lên, tải lại trang sau vài phút.' : 'Không mở được tài liệu ở đây. Thử link bên dưới.';
    });
  }
  // Chỉ tải khi khung thật sự hiện ra (tab, ghi chú và mục tài liệu đều đang mở).
  var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seen.unobserve(e.target); show(e.target); } }); });
  function mount(root) { root.querySelectorAll('.fsn-v').forEach(function (v) { if (!v.firstChild) seen.observe(v); }); }

  // Phần đính kèm trong form: danh sách hiện có + file mới + link. onerr nhận câu báo lỗi.
  function editor(host, list) {
    var items = (list || []).filter(valid).map(function (a) { return Object.assign({}, a); });
    host.innerHTML = '<div class="fsn-e"><b>Đính kèm cho khách đọc <em>không bắt buộc</em></b><div class="fsn-r"></div><div class="fsn-b"><button type="button" data-a="file">＋ File PDF, Word, HTML</button><button type="button" data-a="link">＋ Link</button></div>'
      + '<span class="fsn-h"></span><input type="file" multiple hidden accept=".pdf,.docx,.html,.htm"></div>';
    var rows = host.querySelector('.fsn-r'), hint = host.querySelector('.fsn-h'), pick = host.querySelector('input[type=file]');
    var HINT = 'Hiện trong ghi chú, khách đọc và tải được. Tối đa ' + MAXN + ' mục, mỗi file 20 MB. Không đính kèm báo cáo của CTCK khác.';
    var say = function (t) { hint.textContent = t || HINT; hint.style.color = t ? '#a33a48' : ''; };
    var draw = function () {
      rows.innerHTML = items.map(function (a, i) {
        return '<div data-i="' + i + '"><span class="fsn-k">' + (a.u != null ? 'Link' : a.file ? a.ext.toUpperCase() : { pdf: 'PDF', docx: 'Word', html: 'HTML' }[kind(a)]) + '</span>'
          + (a.u != null ? '<input data-p="u" type="text" inputmode="url" aria-label="Địa chỉ link" placeholder="https://…" value="' + esc(a.u) + '">' : '')
          + '<input data-p="n" type="text" aria-label="Tên hiển thị" placeholder="Tên hiển thị" value="' + esc(a.n || '') + '"><button type="button" data-a="del" aria-label="Bỏ mục này">×</button></div>';
      }).join('');
    };
    var room = function () { if (items.length < MAXN) return true; say('Tối đa ' + MAXN + ' mục mỗi ghi chú.'); return false; };
    var add = function (files) {
      say();
      [].forEach.call(files, function (f) {
        var ext = (/\.([a-z0-9]+)$/i.exec(f.name) || ['', ''])[1].toLowerCase();
        if (EXT.indexOf(ext) < 0) return say('“' + f.name + '” chưa hiện được trên trang. Lưu lại thành PDF hoặc DOCX.');
        if (!f.size || f.size > MAX) return say('“' + f.name + '” ' + (f.size ? 'lớn hơn 20 MB.' : 'là file rỗng.'));
        if (room()) items.push({ n: f.name.replace(/\.[^.]+$/, ''), file: f, ext: ext });
      });
      draw();
    };
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-a]'); if (!b) return;
      if (b.dataset.a === 'file') pick.click();
      else if (b.dataset.a === 'link') { say(); if (room()) { items.push({ n: '', u: '' }); draw(); rows.lastChild.querySelector('input').focus(); } }
      else { items.splice(+b.parentNode.dataset.i, 1); say(); draw(); }
    });
    rows.addEventListener('input', function (ev) { items[+ev.target.parentNode.dataset.i][ev.target.dataset.p] = ev.target.value; });
    rows.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') ev.preventDefault(); });
    pick.onchange = function () { add(pick.files); pick.value = ''; };
    say(); draw();
    return {
      // false khi có link sai; bỏ qua dòng link để trống.
      ok: function () {
        items = items.filter(function (a) { return a.u == null || a.u.trim(); });
        items.forEach(function (a) { if (a.u != null) a.u = a.u.trim(); }); draw();
        var bad = items.some(function (a) { return a.u != null && !valid(a); }); say(bad ? 'Link phải bắt đầu bằng https://' : ''); return !bad;
      },
      count: function () { return items.length; },
      // Tải file mới lên repo, trả về danh sách attach để lưu vào ghi chú. [skip ci]: chỉ lần lưu ghi chú sau đó mới build.
      upload: function (tk, id, progress) {
        var run = Date.now().toString(36), news = items.filter(function (a) { return a.file; });
        return news.reduce(function (p, a, i) {
          return p.then(function () {
            progress('Đang tải tài liệu ' + (i + 1) + '/' + news.length + '…');
            return new Promise(function (ok, fail) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = fail; r.readAsDataURL(a.file); });
          }).then(function (b64) {
            var f = tk + '/note-files/' + id + '/' + run + '-' + (i + 1) + '.' + (/^html?$/.test(a.ext) ? 'html.txt' : a.ext);
            return fetch(GL + '/repository/files/' + encodeURIComponent(f), { method: 'POST', headers: { 'PRIVATE-TOKEN': gtok(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ branch: 'main', encoding: 'base64', content: b64, commit_message: 'Nhật ký ngành ' + tk + ': tài liệu đính kèm [skip ci]' }) })
              .then(function (r) { if (!r.ok) throw Object.assign(new Error(r.statusText), { status: r.status }); a.f = f; delete a.file; delete a.ext; });
          });
        }, Promise.resolve()).then(function () { return items.map(function (a) { return a.u != null ? { n: (a.n || '').trim(), u: a.u } : { n: (a.n || '').trim(), f: a.f }; }); });
      }
    };
  }
  var st = document.createElement('style');
  st.textContent = '.fsn{padding:0 14px 14px 34px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px}.fsn-d,.fsn-l{border:1px solid #D6DDE8;border-radius:8px;background:#F8FAFC;font-size:14px}.fsn-d>summary,.fsn-l{display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;list-style:none;text-decoration:none;color:#243878}.fsn-d>summary::-webkit-details-marker{display:none}.fsn b{flex:1;min-width:0;font-weight:600;overflow-wrap:anywhere}.fsn i{font-style:normal;font-size:12.5px;color:#64748B;white-space:nowrap}.fsn-d[open]>summary i{visibility:hidden}.fsn-k{border-radius:6px;padding:1px 8px;background:#E8EBF7;color:#1D2678;font-size:12px;font-weight:600}.fsn-v{min-height:60px;padding:0;color:#64748B;text-align:center;line-height:60px}.fsn-v iframe{display:block;width:100%;height:720px;border:0;border-top:1px solid #D6DDE8;background:#fff}.fsn-d p{margin:0;padding:7px 12px;font-size:12.5px;text-align:right;border-top:1px solid #D6DDE8}@media(max-width:600px){.fsn{padding-left:14px}.fsn-v iframe{height:520px}}'
    + '.fsn-e{border:1px solid #D6DDE8;border-radius:8px;background:#fff;padding:10px 12px;display:grid;gap:8px}.fsn-e>b{font-weight:600;color:#243878;font-size:14px}.fsn-r{display:grid;gap:6px}.fsn-r:empty{display:none}.fsn-r>div{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.fsn-r input{flex:1 1 180px;min-width:0;padding:6px 9px;border:1px solid #D6DDE8;border-radius:6px;font:inherit;font-size:13.5px}.fsn-b{display:flex;flex-wrap:wrap;gap:8px}.fsn-e button{border:1px solid #D6DDE8;border-radius:6px;background:#F8FAFC;color:#243878;font:inherit;font-size:13px;font-weight:600;padding:6px 12px;cursor:pointer}.fsn-h{color:#64748B;font-size:12.5px}';
  document.head.appendChild(st);
  window.FSNoteFiles = { html: html, mount: mount, editor: editor };
})();
(function () {
  'use strict';
  var nav = document.querySelector('nav.majortabs');
  if (!nav || document.getElementById('pane-mtj')) return;
  var SECTOR = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  var PROJECT = 'finsuccess%2FAI-dashboard-masterplan', API = 'https://gitlab.fisc.vn/api/v4/projects/' + PROJECT;
  var FN = window.FSNoteFiles, TKEY = 'fs_sector_analyst_token', LKEY = 'fs_sector_journal_local:' + SECTOR;
  var TYPES = [['note', 'Short note'], ['data', 'Biến động giá & số liệu'], ['outlook', 'Báo cáo & dự báo'], ['rumor', 'Tin đồn — chưa xác minh'], ['weekly', 'Tổng hợp tuần']];
  var tname = function (t) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][0] === t) return TYPES[i][1]; return 'Short note'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmtD = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || ''); };
  var today = function () { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); };
  var token = function () { try { return localStorage.getItem(TKEY) || ''; } catch (e) { return ''; } };
  var TAGS = /^(B|STRONG|I|EM|U|S|STRIKE|BR|P|DIV|SPAN|FONT|UL|OL|LI|H3|H4|A|BLOCKQUOTE|SUB|SUP|IMG|TABLE|THEAD|TBODY|TR|TH|TD)$/;
  var IMGSRC = /^(data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=\s]+|https:\/\/[^\s"'<>]+)$/i;
  var CSS = /^(color|background-color|text-align|font-weight|font-style|text-decoration|text-decoration-line|font-size|text-transform)$/;
  function clean(html) {
    var t = document.createElement('template'); t.innerHTML = html || '';
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) return;
        if (c.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED)$/.test(c.tagName)) { c.remove(); return; }
        walk(c);
        if (!TAGS.test(c.tagName)) { while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c); c.remove(); return; }
        [].slice.call(c.attributes).forEach(function (a) {
          var k = a.name.toLowerCase();
          if (k === 'style') { var keep = []; String(a.value).split(';').forEach(function (d) { var i = d.indexOf(':'), p = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim(); if (i > 0 && CSS.test(p) && !/url|expression|[<>]/i.test(v)) keep.push(p + ':' + v); }); if (keep.length) c.setAttribute('style', keep.join(';')); else c.removeAttribute('style'); }
          else if (k === 'href' && c.tagName === 'A' && /^https?:\/\//i.test(a.value)) { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
          else if ((k === 'color' || k === 'size') && c.tagName === 'FONT') {}
          else if (c.tagName === 'IMG' && k === 'src' && IMGSRC.test(a.value)) {}
          else if (c.tagName === 'IMG' && k === 'data-w' && /^(s|m|l)$/.test(a.value)) {}
          else if (c.tagName === 'DIV' && ((k === 'data-fr' && /^[12]$/.test(a.value)) || k === 'data-sl' || (k === 'data-r' && /^\d{1,3}(\.\d+)?$/.test(a.value)))) {}
          else if (!(c.tagName === 'A' && (k === 'target' || k === 'rel'))) c.removeAttribute(a.name);
        });
      });
    })(t.content);
    [].forEach.call(t.content.querySelectorAll('img'), function (i) { if (!i.getAttribute('src')) i.remove(); else i.removeAttribute('style'); });
    [].forEach.call(t.content.querySelectorAll('[data-fr]'), layFrame);
    return t.innerHTML;
  }
  // Khung ảnh (15/12/2026, mọi mã): <div data-fr="1|2"><div data-sl data-r="tỷ lệ rộng/cao"><img></div>…</div>.
  // Khung đôi chia bề ngang theo tỷ lệ từng ảnh để hai ảnh cao bằng nhau mà không cắt; mỗi ô giữ trong 30–70%.
  function slotsOf(fr) { return [].filter.call(fr.children, function (x) { return x.hasAttribute('data-sl'); }); }
  function layFrame(fr) {
    var sl = slotsOf(fr), r = sl.map(function (x) { return parseFloat(x.getAttribute('data-r')) || 0; });
    if (sl.length !== 2) { sl.forEach(function (x) { x.removeAttribute('style'); }); return; }
    var a = r[0] || r[1] || 1, b = r[1] || r[0] || 1, w = Math.max(0.3, Math.min(0.7, a / (a + b)));
    sl[0].style.flex = w.toFixed(4) + ' 1 0px'; sl[1].style.flex = (1 - w).toFixed(4) + ' 1 0px';
  }
  if (!document.getElementById('fsjCss')) { var st = document.createElement('style'); st.id = 'fsjCss'; st.textContent = '.fsj-body table,.fsj-ed table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse;margin:8px 0;font-size:13.5px;line-height:1.45}.fsj-body th,.fsj-ed th{text-align:left;font-size:12px;font-weight:600;color:#64748B}.fsj-body th,.fsj-body td,.fsj-ed th,.fsj-ed td{padding:7px 10px;border-bottom:1px solid #E3E8F0;vertical-align:top}.fsj-body h3,.fsj-ed h3{font-size:18px;color:#243878;margin:10px 0 4px}.fsj-body h4,.fsj-ed h4{font-size:15.5px;color:#243878;margin:8px 0 4px}.fsj-body p,.fsj-ed p{margin:0 0 6px}.fsj-body blockquote,.fsj-ed blockquote{margin:6px 0;padding:4px 12px;border-left:3px solid #27AF95;background:#F8FAFC}.fsj-body ul,.fsj-body ol,.fsj-ed ul,.fsj-ed ol{margin:4px 0 6px;padding-left:22px}.fsj-item>summary::-webkit-details-marker{display:none}.fsj-item[open] .fsj-car{transform:rotate(90deg)}.fsj-item>summary:hover{background:#F8FAFC;border-radius:10px}.fsj-tb button:hover{border-color:#D6DDE8!important;background:#EEF2F7!important}.fsj-body img,.fsj-ed img{display:block;max-width:100%;height:auto;margin:8px 0;border-radius:6px;border:1px solid #E3E8F0;cursor:zoom-in}.fsj-body img[data-w=s],.fsj-ed img[data-w=s]{max-width:40%}.fsj-body img[data-w=m],.fsj-ed img[data-w=m]{max-width:70%}.fsj-ed img{cursor:pointer}.fsj-body,.fsj-ed{overflow-wrap:anywhere;min-width:0}.fsj-form,.fsj-form form{max-width:100%;min-width:0;box-sizing:border-box}.fsj-body [data-fr],.fsj-ed [data-fr]{display:flex;gap:10px;margin:12px 0;position:relative}.fsj-body [data-sl],.fsj-ed [data-sl]{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;position:relative}.fsj-body [data-sl] img,.fsj-ed [data-sl] img{width:100%;max-width:100%;height:auto;max-height:620px;object-fit:contain;margin:0;box-sizing:border-box}@media(max-width:600px){.fsj-body [data-fr]{flex-direction:column}.fsj-body [data-sl]{flex:none!important}}.fsj-ed [data-sl]{cursor:pointer;border-radius:8px;outline:0;user-select:none;-webkit-user-select:none}.fsj-ed [data-sl]:not([data-r]){min-height:170px;border:2px dashed #B9C4D6;background:#F8FAFC}.fsj-ed [data-sl]:not([data-r])::before{content:"Bấm chọn khung rồi Ctrl/⌘+V để dán ảnh\\A Nhấp đúp để chọn file · hoặc kéo thả ảnh vào";white-space:pre-line;text-align:center;font-size:13px;line-height:1.7;color:#64748B;padding:10px}.fsj-ed [data-sl].on{box-shadow:0 0 0 3px #59C5C8}.fsj-ed [data-sl].on:not([data-r]){border-color:#27AF95;background:#E6F6F6}.fsj-ed [data-sl].on:not([data-r])::before{content:"Đang chọn khung này: Ctrl/⌘+V để dán ảnh\\A Nhấp đúp để chọn file · hoặc kéo thả ảnh vào";color:#1D2678;font-weight:600}.fsj-ed [data-sl].busy{opacity:.5}.fsj-frb{position:absolute;top:8px;right:8px;z-index:2;display:none;gap:4px}.fsj-ed [data-fr]:hover .fsj-frb,.fsj-ed [data-fr]:focus-within .fsj-frb{display:flex}.fsj-frb button{height:26px;padding:0 9px;border:1px solid #D6DDE8;border-radius:6px;background:#fff;color:#243878;font:600 12px Inter,Arial,sans-serif;cursor:pointer}.fsj-frb button::before{content:attr(data-t)}.fsj-zoom{position:fixed;inset:0;z-index:10000;background:rgba(15,23,42,.82);display:flex;align-items:center;justify-content:center;cursor:zoom-out;padding:24px}.fsj-fm label,.fsj-lb{font-size:13.5px;font-weight:600;color:#243878}.fsj-fm label>input,.fsj-fm label>select,.fsj-fm label>textarea{margin-top:4px;font-weight:400!important;color:#334155}.fsj-fm label>input:not([type=file]):not([type=checkbox]),.fsj-fm label>select{height:40px}.fsj-fm em{font-style:normal;font-weight:400;color:#64748B;font-size:12.5px}.fsj-hint{display:block;margin-top:4px;color:#64748B;font-size:12.5px;font-weight:400}.fsj-ai{display:grid;gap:14px}.fsj-mode{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.fsj-mode button{text-align:left;padding:10px 14px;border:1px solid #D6DDE8;border-radius:10px;background:#fff;color:#243878;font:inherit;cursor:pointer}.fsj-mode b{display:block;font-size:14.5px;font-weight:600}.fsj-mode span{font-size:12.5px;color:#64748B}.fsj-mode button.on{border-color:#1D2678;box-shadow:inset 0 0 0 1px #1D2678;background:#EEF1FB}.fsj-up input::file-selector-button{margin-right:10px;padding:5px 12px;border:1px solid #D6DDE8;border-radius:6px;background:#F8FAFC;color:#243878;font:600 13px Inter,Arial,sans-serif;cursor:pointer}.fsj-zoom img{max-width:96vw;max-height:92vh;border-radius:8px;background:#fff}'; document.head.appendChild(st); }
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
          + '<span class="fsj-car" style="color:#243878;display:inline-block;width:12px;font-size:14px;line-height:1;transition:transform .15s">▸</span><b style="color:#243878">' + fmtD(e.date) + '</b>'
          + '<span style="border-radius:6px;padding:1px 8px;font-weight:600;' + (e.type === 'rumor' ? 'background:#FFF4D6;color:#8A6100' : 'background:#E6F6F6;color:#1D6F72') + '">' + esc(tname(e.type)) + '</span>'
          + (e.author ? '<span>' + esc(e.author) + '</span>' : '')
          + (e.community ? '<span style="border-radius:6px;padding:1px 8px;background:#E8EBF7;color:#1D2678;font-weight:600">Cộng đồng</span>' : '')
          + (e.premier ? '<span style="border-radius:6px;padding:1px 8px;background:#FFF4D6;color:#7A5A00;font-weight:600">Premier</span>' : '')
          + (draft || e.unsent ? '<span title="Bản nháp do AI soạn, chỉ analyst thấy. Bấm Duyệt để đăng cho khách." style="border-radius:6px;padding:1px 8px;background:#FDE8EE;color:#861C52;font-weight:600">' + (e.unsent ? (sending[e.id] ? 'Đang gửi…' : 'Chưa gửi được') : e.needsSummary ? aiState(e) : 'Nháp AI — chờ duyệt') + '</span>' : '')
          + (e.summaryError && an ? '<span style="color:#a33a48">AI chưa tóm tắt được: ' + esc(e.summaryError) + '</span>' : '')
          + (an ? '<span style="margin-left:auto;display:inline-flex;gap:10px">' + (e.unsent && !sending[e.id] ? '<a href="#" data-send="' + esc(e.id) + '" style="font-weight:700;color:#861C52">Gửi lại</a>' : '') + (draft && !e.needsSummary ? '<a href="#" data-ok="' + esc(e.id) + '" style="font-weight:700;color:#1D6F72">Duyệt</a>' : '') + (draft && (!e.needsSummary || e.summaryError) && e.files && e.files.length ? '<a href="#" data-redo="' + esc(e.id) + '" title="Hướng dẫn AI cách viết rồi tóm tắt lại">Tóm tắt lại</a>' : '') + '<a href="#" data-edit="' + esc(e.id) + '">Sửa</a><a href="#" data-del="' + esc(e.id) + '" style="color:#a33a48">Xóa</a></span>' : '')
          + '</div><div style="font-weight:650;font-size:16px;color:#243878;margin:6px 0 0 20px">' + esc(e.title || (e.body || '').split('\n')[0].slice(0, 90) || (e.attach && e.attach[0] && e.attach[0].n) || '') + '</div></summary>'
          + '<div class="fsj-body" style="font-size:14.5px;line-height:1.6;color:#334155;padding:10px 14px 14px 34px;border-top:1px solid #EEF2F7;overflow-wrap:anywhere">' + bodyOf(e) + '</div>' + (FN ? FN.html(e.attach) : '') + '</details>';
      }).join('') : '<p style="color:#64748B;margin:8px 0">' + (all.length ? 'Không có ghi chú khớp bộ lọc.' : 'Chưa có ghi chú nào.') + '</p>')
      + '<p style="font-size:12px;color:#64748B;margin:12px 0 0">Ghi chú của chuyên viên FinSuccess, không phải khuyến nghị đầu tư. Tin đồn chưa được xác minh.</p></div>';
    if (FN) FN.mount(pane);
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
  // Bản lưu trên máy mang cờ unsent tới khi GitLab nhận: gửi hỏng hoặc đóng trang giữa chừng thì hiện
  // "Chưa gửi được" + nút Gửi lại (như Stock dashboard). GitLab có lúc từ chối khi nhánh vừa nhận commit khác: thử lại tối đa 4 lần.
  var sending = {};
  function keepLocal(x) { var loc = local(); loc[x.id] = x; try { localStorage.setItem(LKEY, JSON.stringify(loc)); } catch (e) {} }
  function refresh() { if (!pane.querySelector('.fsj-form form')) render(); }
  // Tiến độ AI tóm tắt: chữ trên nhãn + theo dõi journal.json trên GitLab mỗi phút, xong/lỗi thì báo.
  function mins(t) { var m = Math.max(0, Math.round((Date.now() - Date.parse(t || '')) / 60000)); return isNaN(m) ? '' : m < 60 ? m + ' phút' : Math.floor(m / 60) + ' giờ ' + (m % 60) + ' phút'; }
  function aiState(e) {
    if (e.summaryError) return 'AI chưa tóm tắt được';
    if (e.summaryStartedAt) return 'AI đang đọc tài liệu… ' + mins(e.summaryStartedAt);
    return 'Đã gửi, chờ AI nhận (' + mins(e.ts) + ')';
  }
  var watchT = null;
  function watchAI() {
    if (watchT || !token()) return;
    var pend = function () { return entries().filter(function (e) { return e.needsSummary; }); };
    if (!pend().length) return;
    watchT = setInterval(function () {
      var before = {}; pend().forEach(function (e) { before[e.id] = e.summaryError || ''; });
      if (!Object.keys(before).length) { clearInterval(watchT); watchT = null; return; }
      api('GET', '/repository/files/' + FPATH + '?ref=main').then(function (cur) {
        if (!cur) return; var d = JSON.parse(b64d(cur.content)); pub = d.entries || pub;
        entries().forEach(function (e) {
          if (!(e.id in before)) return;
          var nm = e.title || 'ghi chú';
          if (!e.needsSummary) toast('AI đã tóm tắt xong: ' + nm + '. Mở mục để đọc rồi bấm Duyệt.');
          else if (e.summaryError && e.summaryError !== before[e.id]) toast('AI chưa tóm tắt được ' + nm + ': ' + e.summaryError, false);
        });
        refresh();
      }).catch(function () { refresh(); });
    }, 60000);
  }   // đang mở form thì không vẽ lại, tránh mất chữ
  function save(x, attempt) {
    attempt = attempt || 0; delete x.unsent; sending[x.id] = true;
    keepLocal(Object.assign({}, x, { unsent: true })); if (attempt) refresh(); else { render(); toast('Đang đăng ghi chú…'); }
    api('GET', '/repository/files/' + FPATH + '?ref=main').then(function (cur) {
      var doc = cur ? JSON.parse(b64d(cur.content)) : { sector: SECTOR, entries: [] };
      doc.entries = (doc.entries || []).filter(function (e) { return e.id !== x.id; });
      if (!x.deleted) doc.entries.push(x);
      doc.entries.sort(function (a, b) { return ((b.date || '') + (b.ts || '')).localeCompare((a.date || '') + (a.ts || '')); });
      return api(cur ? 'PUT' : 'POST', '/repository/files/' + FPATH, { branch: 'main', content: b64e(JSON.stringify(doc, null, 1) + '\n'), encoding: 'base64',
        commit_message: 'Nhật ký ngành ' + SECTOR + ': ' + (x.deleted ? 'xóa ' : x.status === 'draft' ? 'sửa nháp ' : '') + (x.title || x.date), last_commit_id: cur ? cur.last_commit_id : undefined });
    }).then(function () { delete sending[x.id]; keepLocal(x); refresh(); toast(x.deleted ? 'Đã xóa. Trang công khai cập nhật sau vài phút.' : x.needsSummary ? (watchAI(), 'Đã gửi. AI đọc và tóm tắt khoảng 10–20 phút; trang tự báo khi xong, nhãn trên mục cho biết tiến độ.') : x.status === 'draft' ? 'Đã lưu nháp.' : 'Đã đăng. Mọi người thấy sau khoảng 5–10 phút.'); })
      .catch(function (e) {
        var auth = e.status === 401 || e.status === 403;
        if (!auth && attempt < 4) { setTimeout(function () { save(x, attempt + 1); }, 1500 * (attempt + 1)); return; }
        delete sending[x.id]; if (auth) dropToken(); refresh();
        toast(auth ? 'Key analyst hết hiệu lực trên trình duyệt này. Ghi chú vẫn được giữ: bấm ＋ Viết ghi chú để nhập lại mật khẩu, rồi bấm Gửi lại.' : 'Chưa đăng được (lỗi mạng). Ghi chú vẫn lưu trên trình duyệt này, bấm Gửi lại ở ghi chú để thử tiếp.', false);
      });
  }
  // Mở khóa bằng mật khẩu analyst như Stock dashboard: token GitLab được mã hóa bằng mật khẩu (PBKDF2 + AES-GCM).
  // assets/analyst-vault-sector.json (nếu có, tạo bằng scripts/make_sector_vault.py) được thử trước, sau đó
  // assets/analyst-vault.json (bản sao vault của Stock, cùng mật khẩu). Token giải mã phải ghi được repo dashboard ngành.
  var NEED = 'Key sau mật khẩu analyst chưa có quyền ghi repo dashboard ngành (finsuccess/AI-dashboard-masterplan). Cần chạy scripts/make_sector_vault.py --tao-token trong repo ngành (một lần).';
  function dropToken() { try { localStorage.removeItem(TKEY); } catch (e) {} }
  var vaults = null;
  function getVaults() {
    return vaults || (vaults = Promise.all(['analyst-vault-sector.json', 'analyst-vault.json'].map(function (n) {
      return fetch('../assets/' + n + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    })).then(function (l) { return l.filter(function (v) { return v && v.ct; }); }));
  }
  function b64bytes(x) { var b = atob(x), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function openVault(v, pass) {
    var c = window.crypto.subtle;
    return c.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return c.deriveKey({ name: 'PBKDF2', salt: b64bytes(v.salt), iterations: v.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (k) { return c.decrypt({ name: 'AES-GCM', iv: b64bytes(v.iv) }, k, b64bytes(v.ct)); }).then(function (buf) { return new TextDecoder().decode(buf); });
  }
  // 'ok' | 'ro' (chỉ đọc) | 'no' (không mở được repo) | 'net'
  function canWrite(t) {
    return fetch(API, { headers: { 'PRIVATE-TOKEN': t } }).then(function (r) { return r.ok ? r.json().then(function (p) {
      var pa = p.permissions || {}, lv = Math.max((pa.project_access || {}).access_level || 0, (pa.group_access || {}).access_level || 0);
      return lv && lv < 40 ? 'ro' : 'ok';
    }) : r.status === 401 || r.status === 403 || r.status === 404 ? 'no' : 'net'; }, function () { return 'net'; });
  }
  // Thử lần lượt các vault: vault nào giải mã được và ghi được repo thì dùng. Trả về '' khi xong, hoặc câu báo lỗi.
  function tryPass(pass) {
    return getVaults().then(function (vs) {
      if (!vs.length) return 'Trang chưa có khóa analyst, tải lại trang sau vài phút.';
      var opened = false, why = '';
      return vs.reduce(function (p, v) {
        return p.then(function (done) {
          if (done) return true;
          return openVault(v, pass).then(function (t) {
            opened = true;
            return canWrite(t).then(function (st) { if (st === 'ok') { try { localStorage.setItem(TKEY, t); } catch (e) {} return true; } why = st; return false; });
          }, function () { return false; });
        });
      }, Promise.resolve(false)).then(function (ok) {
        return ok ? '' : !opened ? 'Mật khẩu không đúng.' : why === 'net' ? 'Chưa kiểm được key (lỗi mạng), thử lại.' : NEED;
      });
    });
  }
  function unlock() {
    if (token()) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var m = document.createElement('div');
      m.style.cssText = 'position:fixed;inset:0;z-index:10002;background:rgba(15,20,60,.45);display:flex;align-items:center;justify-content:center;padding:16px';
      m.innerHTML = '<form style="background:#fff;color:#1b1f3a;border-radius:12px;padding:20px 22px;width:min(400px,100%);box-shadow:0 12px 40px rgba(0,0,0,.25);font-size:14px;line-height:1.5">'
        + '<div style="font-weight:700;color:#1D2678;font-size:16px;margin-bottom:6px">Mở khóa chức năng analyst</div>'
        + '<label style="display:block;margin:8px 0 4px">Mật khẩu analyst<input type="password" autocomplete="current-password" style="display:block;margin-top:4px;width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #c9cfe8;border-radius:8px;font:inherit"></label>'
        + '<div role="alert" style="color:#a33a48;font-size:13px;min-height:18px;margin-top:6px"></div>'
        + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button type="button" style="border:0;border-radius:8px;padding:8px 14px;background:#e8ebf7;color:#1D2678;font-weight:600;cursor:pointer">Hủy</button>'
        + '<button type="submit" style="border:0;border-radius:8px;padding:8px 14px;background:#1D2678;color:#fff;font-weight:600;cursor:pointer">Mở khóa</button></div></form>';
      document.body.appendChild(m);
      var input = m.querySelector('input'), err = m.querySelector('[role=alert]'), ok = m.querySelector('[type=submit]');
      var done = function (v) { m.remove(); document.removeEventListener('keydown', onKey); if (v) { render(); watchAI(); } resolve(v); };
      var onKey = function (e) { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      m.querySelector('[type=button]').onclick = function () { done(false); };
      m.addEventListener('click', function (e) { if (e.target === m) done(false); });
      m.querySelector('form').onsubmit = function (e) {
        e.preventDefault();
        if (!input.value) { err.textContent = 'Nhập mật khẩu.'; return; }
        ok.disabled = true; ok.textContent = 'Đang kiểm tra…'; err.textContent = '';
        tryPass(input.value).then(function (msg) {
          if (!msg) return done(true);
          ok.disabled = false; ok.textContent = 'Mở khóa'; err.textContent = msg; input.select();
        });
      };
      getVaults(); setTimeout(function () { input.focus(); }, 0);
    });
  }
  var FILE_EXT = ['pdf', 'docx', 'pptx', 'xlsx', 'txt', 'png', 'jpg', 'jpeg', 'webp'], MAX_FILES = 5, MAX_FILE = 40 * 1024 * 1024;
  var FILE_HINT = 'PDF, Word, PowerPoint, Excel hoặc ảnh; tối đa 5 file, mỗi file 40 MB. Khách không thấy file này.';
  var GUIDE_HINT = 'Để trống thì AI viết một đoạn 4–6 câu.';
  function form(e, redo) {
    e = e || { id: '', date: today(), type: TYPES.some(function (t) { return t[0] === filter; }) ? filter : 'note', title: '', body: '', author: (localStorage.getItem('fs_journal_author') || '') };
    var inp = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #D6DDE8;border-radius:8px;font:inherit;font-size:14px';
    var box = pane.querySelector('.fsj-form'), draft = e.status === 'draft';
    box.innerHTML = '<form class="fsj-fm" style="background:#F8FAFC;border:1px solid #E1E6EE;border-radius:10px;padding:16px;margin-bottom:12px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px">'
      + '<div class="fsj-mode" role="group" aria-label="Cách soạn ghi chú"><button type="button" data-m="self"><b>Tự viết</b><span>Bấm đăng là lên trang</span></button><button type="button" data-m="ai"><b>AI tóm tắt tài liệu</b><span>AI soạn nháp, bạn duyệt rồi mới đăng</span></button></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">'
      + '<label>Ngày<input name="date" type="date" required value="' + esc(e.date) + '" style="' + inp + '"></label>'
      + '<label>Loại<select name="type" style="' + inp + '">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === e.type ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>'
      + '<label>Người viết<select name="author" required style="' + inp + '"><option value="">— Chọn người viết —</option>' + (function (L) { if (e.author && L.indexOf(e.author) < 0) L = L.concat([e.author]); return L.map(function (n) { return '<option' + (n === e.author ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join(''); })(["Thanh Nhàn", "Thảo Nguyên", "Đức Nguyên", "Lê Đức Anh", "Trạng Nguyễn", "Trung Nguyễn", "Huy Vũ", "Khoa Nguyễn", "Minh Đức", "Dự Lê", "FinSuccess"]) + '</select></label></div>'
      + '<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#243878"><input type="checkbox" name="community"' + (e.community ? ' checked' : '') + '> Đăng lên Cộng đồng fisc.vn <em>(mặc định không đăng; bỏ tick hoặc xóa ghi chú thì bài bị gỡ)</em></label>'
      + '<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#243878"><input type="checkbox" name="premier"' + (e.premier ? ' checked' : '') + '> Đăng lên Premier fisc.vn <em>(mặc định không đăng; bỏ tick hoặc xóa ghi chú thì bài bị gỡ)</em></label>'
      + '<label>Tiêu đề<input name="title" value="' + esc(e.title) + '" placeholder="vd. Short note ngành ' + fmtD(today()) + '" style="' + inp + '"></label>'
      + '<div class="fsj-ai"><label class="fsj-up">Tài liệu cho AI đọc<input name="files" type="file" multiple accept="' + FILE_EXT.map(function (x) { return '.' + x; }).join(',') + '" style="' + inp + ';background:#fff"><span class="fsj-upn fsj-hint">' + FILE_HINT + '</span></label>'
      + '<label>Bạn muốn AI viết thế nào? <em>không bắt buộc</em><textarea name="guide" rows="3" placeholder="vd. Cung – cầu → giá → tác động lên biên các DN trong ngành → rủi ro. Gạch đầu dòng." style="' + inp + ';resize:vertical"></textarea><span class="fsj-hint">' + GUIDE_HINT + '</span></label></div>'
      + '<div><span class="fsj-lb">Nội dung</span><div class="fsj-tb" style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0 0;padding:6px;border:1px solid #D6DDE8;border-bottom:0;border-radius:8px 8px 0 0;background:#fff">'
      + [['undo','↶','Hoàn tác (Ctrl+Z)'],['redo','↷','Làm lại'],['|'],['bold','<b>B</b>','In đậm (Ctrl+B)'],['italic','<i>I</i>','In nghiêng (Ctrl+I)'],['underline','<u>U</u>','Gạch chân (Ctrl+U)'],['strikeThrough','<s>S</s>','Gạch ngang'],['upper','AA','IN HOA vùng chọn'],['lower','aa','chữ thường vùng chọn'],['|']].concat([['fr1','▭ Khung đơn','Chèn khung một ảnh dài hết bề ngang, rồi Ctrl/⌘+V để dán ảnh'],['fr2','▯▯ Khung đôi','Chèn khung hai ảnh cạnh nhau, rồi Ctrl/⌘+V lần lượt từng ảnh']]).concat([['|'],['h3','H1','Tiêu đề lớn'],['h4','H2','Tiêu đề nhỏ'],['p','¶','Đoạn thường'],['big','A+','Chữ to hơn'],['small','A−','Chữ nhỏ hơn'],['|'],['insertUnorderedList','•','Danh sách chấm'],['insertOrderedList','1.','Danh sách số'],['outdent','⇤','Giảm thụt lề'],['indent','⇥','Tăng thụt lề'],['blockquote','❝','Trích dẫn'],['|'],['justifyLeft','<svg width="14" height="12" viewBox="0 0 14 12" stroke="currentColor" stroke-width="1.6"><line x1="0" y1="1" x2="14" y2="1"/><line x1="0" y1="4" x2="9" y2="4"/><line x1="0" y1="8" x2="14" y2="8"/><line x1="0" y1="11" x2="9" y2="11"/></svg>','Căn trái'],['justifyCenter','<svg width="14" height="12" viewBox="0 0 14 12" stroke="currentColor" stroke-width="1.6"><line x1="0" y1="1" x2="14" y2="1"/><line x1="2" y1="4" x2="11" y2="4"/><line x1="0" y1="8" x2="14" y2="8"/><line x1="2" y1="11" x2="11" y2="11"/></svg>','Căn giữa'],['justifyRight','<svg width="14" height="12" viewBox="0 0 14 12" stroke="currentColor" stroke-width="1.6"><line x1="0" y1="1" x2="14" y2="1"/><line x1="5" y1="4" x2="14" y2="4"/><line x1="0" y1="8" x2="14" y2="8"/><line x1="5" y1="11" x2="14" y2="11"/></svg>','Căn phải'],['|'],['link','🔗','Chèn link'],['removeFormat','⌫','Xóa định dạng']]).map(function (b) {
          return b[0] === '|' ? '<span style="width:1px;height:20px;background:#E3E8F0;margin:0 3px"></span>' : '<button type="button" data-cmd="' + b[0] + '" title="' + b[2] + '" style="min-width:30px;height:30px;padding:0 7px;white-space:nowrap;border:1px solid transparent;border-radius:6px;background:#F8FAFC;color:#243878;font:inherit;font-size:13px;cursor:pointer">' + b[1] + '</button>';
        }).join('')
      + '<label title="Màu chữ" style="display:inline-flex;align-items:center;gap:2px;font-size:13px;color:#243878">A<input type="color" data-color="foreColor" value="#861C52" style="width:26px;height:26px;border:0;padding:0;background:none;cursor:pointer"></label>'
      + '<label title="Tô nền chữ" style="display:inline-flex;align-items:center;gap:2px;font-size:13px;color:#243878">🖍<input type="color" data-color="hiliteColor" value="#FFD45D" style="width:26px;height:26px;border:0;padding:0;background:none;cursor:pointer"></label>'
      + ['#1D2678','#2938A8','#27AF95','#861C52','#C0392B','#334155'].map(function (c) { return '<button type="button" data-swatch="' + c + '" title="Màu chữ ' + c + '" style="width:18px;height:18px;border-radius:50%;border:1px solid #fff;box-shadow:0 0 0 1px #D6DDE8;background:' + c + ';cursor:pointer;padding:0"></button>'; }).join('')
      + '</div><div class="fsj-ed" contenteditable="true" style="' + inp + ';border-radius:0 0 8px 8px;min-height:180px;max-height:520px;overflow-y:auto;overflow-x:hidden;background:#fff;line-height:1.6">' + bodyOf(e) + '</div></div>'
      + '<div class="fsj-att"></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end"><span class="fsj-next fsj-hint" style="flex:1 1 220px;margin:0"></span>'
      + '<button type="button" class="fsj-cancel" style="border:0;border-radius:8px;padding:8px 14px;background:#e8ebf7;color:#1D2678;font-weight:600;cursor:pointer">Hủy</button>'
      + '<button type="submit" style="border:0;border-radius:8px;padding:8px 14px;background:#1D2678;color:#fff;font-weight:600;cursor:pointer"></button></div></form>';
    var f = box.querySelector('form');
    box.querySelector('.fsj-cancel').onclick = function () { box.innerHTML = ''; };
    var ed = box.querySelector('.fsj-ed'), saved = null;
    try { document.execCommand('styleWithCSS', false, true); } catch (er) {}
    var keepSel = function () { var g = getSelection(); if (g.rangeCount && ed.contains(g.anchorNode)) saved = g.getRangeAt(0).cloneRange(); };
    var restore = function () { ed.focus(); if (saved) { var g = getSelection(); g.removeAllRanges(); g.addRange(saved); } };
    ed.addEventListener('keyup', keepSel); ed.addEventListener('mouseup', keepSel); ed.addEventListener('input', keepSel); document.addEventListener('selectionchange', function () { if (document.activeElement === ed) keepSel(); });
    // Dán từ Word/web: giữ định dạng nhưng lọc thẻ không an toàn.
    // Ảnh: nén về tối đa 1400px (JPEG 0,85; PNG nhỏ giữ nguyên) rồi chèn dạng data URI.
    var readImg = function (file, done) {
      if (!file || !/^image\//.test(file.type)) return done(null);
      var rd = new FileReader();
      rd.onerror = function () { done(null); };
      rd.onload = function () {
        var im = new Image(); im.onerror = function () { done(null); };
        im.onload = function () {
          var k = Math.min(1, 1400 / Math.max(im.width, im.height)), src = rd.result;
          if (k < 1 || src.length > 400000) { var cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); src = cv.toDataURL('image/jpeg', 0.85); }
          done(src, im.width / im.height);
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(file);
    };
    var addImg = function (file) { readImg(file, function (src) { if (!src) return; restore(); document.execCommand('insertHTML', false, '<img src="' + src + '" data-w="l"><p><br></p>'); keepSel(); }); };
    // Khung ảnh: chọn ô rồi dán; dán xong tự nhảy sang ô trống kế tiếp của khung.
    // Nút điều khiển không chứa chữ (nhãn vẽ bằng CSS) để không lẫn vào nội dung chữ của ghi chú.
    var cur = null, pickSlot = null;
    var isImg = function (x) { return /^image\//.test(x.type); };
    var pick = function (sl) { if (cur) cur.classList.remove('on'); cur = sl || null; if (cur) { cur.classList.add('on'); cur.focus({ preventScroll: true }); } };
    var newSlot = function () { var d = document.createElement('div'); d.setAttribute('data-sl', ''); return d; };
    var dress = function (fr) {
      fr.contentEditable = 'false';
      slotsOf(fr).forEach(function (x) { x.tabIndex = 0; if (!x.querySelector('img')) x.removeAttribute('data-r'); else if (!x.getAttribute('data-r')) x.setAttribute('data-r', '1'); });
      [].forEach.call(fr.querySelectorAll('.fsj-frb'), function (x) { x.remove(); });
      var two = slotsOf(fr).length === 2, bar = document.createElement('div'); bar.className = 'fsj-frb';
      [two ? ['one', 'Thành khung đơn'] : ['two', 'Thành khung đôi']].concat(two ? [['swap', '⇄ Đổi chỗ']] : [], [['del', '× Xóa khung']]).forEach(function (b) { var n = document.createElement('button'); n.type = 'button'; n.dataset.f = b[0]; n.dataset.t = b[1]; n.setAttribute('aria-label', b[1]); bar.appendChild(n); });
      fr.appendChild(bar); layFrame(fr);
    };
    // Luôn có dòng gõ chữ được ở trước và sau khung.
    var blank = function () { var p = document.createElement('p'); p.innerHTML = '<br>'; return p; };
    var dressAll = function () {
      [].forEach.call(ed.querySelectorAll('[data-fr]'), function (fr) {
        dress(fr);
        if (!fr.previousSibling) fr.parentNode.insertBefore(blank(), fr);
        if (!fr.nextSibling || (fr.nextSibling.nodeType === 1 && fr.nextSibling.hasAttribute('data-fr'))) fr.parentNode.insertBefore(blank(), fr.nextSibling);
      });
    };
    // Bản lưu: bỏ nút, bỏ ô trống; khung đôi chỉ có một ảnh thì thành khung đơn.
    var edHtml = function () {
      var c = ed.cloneNode(true);
      [].forEach.call(c.querySelectorAll('.fsj-frb'), function (x) { x.remove(); });
      [].forEach.call(c.querySelectorAll('[data-fr]'), function (fr) {
        slotsOf(fr).forEach(function (x) { if (!x.querySelector('img')) x.remove(); });
        var n = slotsOf(fr).length; if (!n) { fr.remove(); return; }
        fr.setAttribute('data-fr', n);
      });
      // Khung đã có khoảng cách riêng: bỏ các dòng trống sát trước/sau khung.
      var empty = function (x) { return x && x.nodeType === 1 && /^(P|DIV)$/.test(x.tagName) && !x.textContent.trim() && !x.querySelector('img'); };
      [].forEach.call(c.querySelectorAll('[data-fr]'), function (fr) { while (empty(fr.previousSibling)) fr.previousSibling.remove(); while (empty(fr.nextSibling)) fr.nextSibling.remove(); });
      return c.innerHTML;
    };
    var setSlot = function (sl, src, ratio) {
      sl.classList.remove('busy'); if (!src) return;
      [].forEach.call(sl.querySelectorAll('img'), function (x) { x.remove(); });
      var im = document.createElement('img'); im.src = src; im.setAttribute('data-w', 'l'); im.draggable = false; sl.appendChild(im);
      sl.setAttribute('data-r', Math.max(0.05, Math.min(99, ratio || 1)).toFixed(3));
      if (sl.parentNode) layFrame(sl.parentNode);
    };
    var fill = function (sl, files) {
      var all = slotsOf(sl.parentNode), free = function (x) { return !x.querySelector('img') && !x.classList.contains('busy'); };
      var to = [sl].concat(all.filter(function (x) { return x !== sl && free(x); })), rest = files.slice(to.length);
      files.slice(0, to.length).forEach(function (file, i) { to[i].classList.add('busy'); readImg(file, function (src, k) { setSlot(to[i], src, k); }); });
      pick(all.filter(free)[0] || sl);
      rest.forEach(addImg);
    };
    var addFrame = function (n) {
      var fr = document.createElement('div'); fr.setAttribute('data-fr', n); for (var i = 0; i < n; i++) fr.appendChild(newSlot());
      var g = getSelection(), at = cur && ed.contains(cur) ? cur : g.rangeCount && ed.contains(g.anchorNode) ? g.anchorNode : null;
      if (at === ed) at = ed.childNodes[Math.max(0, g.anchorOffset - 1)] || null;
      while (at && at.parentNode !== ed) at = at.parentNode;
      var bare = at && at.nodeType === 1 && at.tagName !== 'BR' && !at.hasAttribute('data-fr') && !at.textContent.trim() && !at.querySelector('img');
      ed.insertBefore(fr, bare ? at : at ? at.nextSibling : null);
      dressAll(); pick(slotsOf(fr)[0]); fr.scrollIntoView({ block: 'nearest' });
    };
    var delFrame = function (fr) { var nx = fr.nextSibling; pick(null); fr.remove(); ed.focus(); if (nx) { var g = getSelection(), rg = document.createRange(); rg.setStart(nx, 0); rg.collapse(true); g.removeAllRanges(); g.addRange(rg); keepSel(); } };
    dressAll();
    ed.addEventListener('mousedown', function (ev) {
      if (ev.target.closest('.fsj-frb')) { ev.preventDefault(); return; }
      var sl = ev.target.closest('[data-sl]'); if (sl) ev.preventDefault(); pick(sl);
    });
    ed.addEventListener('focusin', function (ev) { var sl = ev.target.closest('[data-sl]'); if (sl !== cur && !ev.target.closest('.fsj-frb')) pick(sl); });
    ed.addEventListener('dblclick', function (ev) { var sl = ev.target.closest('[data-sl]'); if (sl) { pickSlot = sl; picker.click(); } });
    ed.addEventListener('click', function (ev) {
      var b = ev.target.closest('.fsj-frb button'); if (!b) return;
      var fr = b.closest('[data-fr]'), sl = slotsOf(fr), f = b.dataset.f;
      if (f === 'del') { delFrame(fr); return; }
      if (f === 'swap') fr.insertBefore(sl[1], sl[0]);
      else if (f === 'two') { fr.insertBefore(newSlot(), sl[0].nextSibling); fr.setAttribute('data-fr', 2); }
      else {   // hai ảnh → tách thành hai khung đơn, không mất ảnh nào
        var keep = sl.filter(function (x) { return x.querySelector('img'); });
        if (keep.length === 2) { var f2 = document.createElement('div'); f2.setAttribute('data-fr', 1); f2.appendChild(sl[1]); fr.parentNode.insertBefore(f2, fr.nextSibling); }
        else (keep[0] === sl[0] || !keep.length ? sl[1] : sl[0]).remove();
        fr.setAttribute('data-fr', 1);
      }
      dressAll(); pick(slotsOf(fr).filter(function (x) { return !x.querySelector('img'); })[0] || slotsOf(fr)[0]);
    });
    ed.addEventListener('keydown', function (ev) {
      if (!cur || document.activeElement !== cur) return;
      if (ev.key === 'Backspace' || ev.key === 'Delete') {
        ev.preventDefault(); var im = cur.querySelector('img');
        if (im) { im.remove(); cur.removeAttribute('data-r'); layFrame(cur.parentNode); } else delFrame(cur.parentNode);
      } else if (ev.key === 'Enter') { ev.preventDefault(); pickSlot = cur; picker.click(); }
    });
    // Bắt ở document: ô ảnh không phải vùng gõ chữ nên sự kiện dán có thể không đi qua ô.
    var onPaste = function (ev) {
      if (!ed.isConnected) { document.removeEventListener('paste', onPaste, true); return; }
      if (!cur || document.activeElement !== cur || !ev.clipboardData) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      var fs = [].filter.call(ev.clipboardData.files || [], isImg);
      if (fs.length) { fill(cur, fs); return; }
      var m = /<img[^>]+src=["']([^"']+)["']/i.exec(ev.clipboardData.getData('text/html') || ''), sl = cur;
      var u = m && m[1].replace(/&amp;/g, '&');
      if (u && IMGSRC.test(u)) { sl.classList.add('busy'); var im = new Image(); im.onload = function () { setSlot(sl, u, im.width / im.height); }; im.onerror = function () { setSlot(sl, null); }; im.src = u; return; }
      toast('Chưa thấy ảnh trong bộ nhớ tạm. Chép ảnh rồi dán lại.', false);
    };
    document.addEventListener('paste', onPaste, true);
    ed.addEventListener('dragover', function (ev) { if (ev.target.closest && ev.target.closest('[data-sl]')) ev.preventDefault(); });
    ed.addEventListener('drop', function (ev) {
      var sl = ev.target.closest && ev.target.closest('[data-sl]'); if (!sl) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      var fs = [].filter.call((ev.dataTransfer && ev.dataTransfer.files) || [], isImg); if (fs.length) fill(sl, fs);
    });
    var picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/*'; picker.multiple = true; picker.style.display = 'none'; box.appendChild(picker);
    picker.onchange = function () { var fs = [].filter.call(picker.files, isImg); if (pickSlot && pickSlot.isConnected && fs.length) fill(pickSlot, fs); else fs.forEach(addImg); pickSlot = null; picker.value = ''; };
    ed.addEventListener('drop', function (ev) { var fs = ev.dataTransfer && [].filter.call(ev.dataTransfer.files || [], function (x) { return /^image\//.test(x.type); }); if (!fs || !fs.length) return; ev.preventDefault(); fs.forEach(addImg); });
    // Bấm ảnh trong khung soạn: đổi cỡ lớn → vừa → nhỏ.
    ed.addEventListener('click', function (ev) { var im = ev.target.closest && ev.target.closest('img'); if (!im || im.closest('[data-fr]')) return; var o = { l: 'm', m: 's', s: 'l' }; im.setAttribute('data-w', o[im.getAttribute('data-w') || 'l'] || 'm'); });
    ed.addEventListener('paste', function (ev) {
      var cd = ev.clipboardData; if (!cd) return;
      var files = [].filter.call(cd.files || [], function (x) { return /^image\//.test(x.type); });
      var hh = cd.getData('text/html') || '';
      if (files.length && !/<img[^>]+src=["']?(data:image|https:)/i.test(hh)) { ev.preventDefault(); files.forEach(addImg); return; }
    });
    ed.addEventListener('paste', function (ev) { if (ev.defaultPrevented) return; var h = ev.clipboardData && ev.clipboardData.getData('text/html'); if (!h) return; ev.preventDefault(); document.execCommand('insertHTML', false, clean(h.replace(/<!--[\s\S]*?-->/g, ''))); dressAll(); });
    var tb = box.querySelector('.fsj-tb');
    tb.addEventListener('mousedown', function (ev) { if (ev.target.closest('button')) ev.preventDefault(); });
    var caseSel = function (up) { var g = getSelection(); if (!g.rangeCount || g.isCollapsed) return; var t = g.toString(); document.execCommand('insertText', false, up ? t.toLocaleUpperCase('vi') : t.toLocaleLowerCase('vi')); };
    var size = function (d) { var g = getSelection(); if (!g.rangeCount || g.isCollapsed) return; var n = g.anchorNode.nodeType === 3 ? g.anchorNode.parentNode : g.anchorNode; var cur = parseFloat(getComputedStyle(n).fontSize) || 14.5; var sp = document.createElement('span'); sp.style.fontSize = Math.max(10, Math.min(32, cur + d)) + 'px'; sp.appendChild(g.getRangeAt(0).extractContents()); g.getRangeAt(0).insertNode(sp); };
    tb.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.cmd === 'fr1' || b.dataset.cmd === 'fr2') { if (!cur) restore(); addFrame(b.dataset.cmd === 'fr1' ? 1 : 2); return; }
      restore();
      var c = b.dataset.cmd, sw = b.dataset.swatch;
      if (sw) document.execCommand('foreColor', false, sw);
      else if (c === 'upper' || c === 'lower') caseSel(c === 'upper');
      else if (c === 'big' || c === 'small') size(c === 'big' ? 2 : -2);
      else if (c === 'h3' || c === 'h4' || c === 'p' || c === 'blockquote') document.execCommand('formatBlock', false, '<' + c + '>');
      else if (c === 'link') { var u = window.prompt('Địa chỉ link (https://…)'); if (u && /^https?:\/\//i.test(u)) document.execCommand('createLink', false, u); }
      else document.execCommand(c, false, null);
      keepSel();
    });
    tb.addEventListener('input', function (ev) { var k = ev.target.dataset.color; if (!k) return; restore(); if (!document.execCommand(k, false, ev.target.value) && k === 'hiliteColor') document.execCommand('backColor', false, ev.target.value); keepSel(); });

    var ah = box.querySelector('.fsj-att'), att = FN ? FN.editor(ah, e.attach) : null;
    var up = f.files, upn = box.querySelector('.fsj-upn'), send = f.querySelector('[type=submit]'), guide = f.guide;
    var mode = redo ? 'ai' : 'self', oldGuide = '', guideSha = null;
    var DIR = 'inbox/_nhatky/' + SECTOR + '/';
    var picked = function () { return mode === 'ai' ? [].slice.call(up.files) : []; };
    var ext = function (n) { return (/\.([a-z0-9]+)$/i.exec(n) || ['', ''])[1].toLowerCase(); };
    var badFiles = function () {
      var fs = picked(), bad;
      if (fs.length > MAX_FILES) return 'Chọn tối đa ' + MAX_FILES + ' file mỗi ghi chú.';
      if ((bad = fs.filter(function (x) { return FILE_EXT.indexOf(ext(x.name)) < 0; })[0])) return 'Chưa đọc được định dạng của “' + bad.name + '”. Lưu lại thành PDF, DOCX, PPTX hoặc XLSX.';
      if ((bad = fs.filter(function (x) { return x.size > MAX_FILE; })[0])) return '“' + bad.name + '” lớn hơn 40 MB.';
      if (fs.some(function (x) { return !x.size; })) return 'Có file rỗng, chọn lại file.';
      return '';
    };
    var upState = function () {
      var ai = mode === 'ai', err = badFiles();
      upn.textContent = err || FILE_HINT; upn.style.color = err ? '#a33a48' : '';
      box.querySelector('.fsj-ai').style.display = ai ? '' : 'none';
      box.querySelectorAll('.fsj-mode button').forEach(function (b) { var on = b.dataset.m === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      box.querySelector('.fsj-lb').innerHTML = ai ? 'Ghi chú thêm của bạn <em>không bắt buộc, nằm dưới phần AI viết</em>' : 'Nội dung';
      send.textContent = ai ? 'Gửi AI tóm tắt' : draft ? 'Lưu nháp' : 'Đăng cho mọi người';
      box.querySelector('.fsj-next').textContent = ai ? 'Bản nháp hiện sau khoảng 10–20 phút, chỉ analyst thấy cho tới khi bấm Duyệt.' : draft ? 'Vẫn là nháp, bấm Duyệt ở ghi chú để đăng.' : 'Khách thấy sau khoảng 5–10 phút.';
    };
    box.querySelectorAll('.fsj-mode button').forEach(function (b) { b.onclick = function () { mode = b.dataset.m; upState(); }; });
    up.addEventListener('change', upState);
    var gfile = function (id) { return encodeURIComponent(DIR + id + '/huong-dan.txt'); };
    var guideReady = Promise.resolve();
    if (e.id && e.files && e.files.length) guideReady = api('GET', '/repository/files/' + gfile(e.id) + '?ref=main').then(function (r) {
      if (!r) return; guideSha = true; oldGuide = b64d(r.content).trim(); if (!guide.value) guide.value = oldGuide;
    }).catch(function () {});
    upState();
    f.onsubmit = function (ev) {
      ev.preventDefault();
      if (send.disabled) return;
      if (!token()) { unlock().then(function (ok) { if (ok) f.requestSubmit(); }); return; }
      var ai = mode === 'ai', files = picked(), gtxt = guide.value.trim();
      if (files.length && badFiles()) { up.focus(); return; }
      if (att && !att.ok()) { ah.scrollIntoView({ block: 'center' }); return; }
      if (ai && !files.length && !(e.files && e.files.length)) { upn.textContent = 'Chọn ít nhất một tài liệu để AI đọc, hoặc chuyển sang “Tự viết”.'; upn.style.color = '#a33a48'; up.focus(); return; }
      var x = Object.assign({}, e, { id: e.id || ('m' + Date.now().toString(36)), date: f.date.value, type: f.type.value, title: f.title.value.trim(),
        bodyHtml: clean(edHtml()), body: ed.innerText.trim(), author: f.author.value.trim(), ts: new Date().toISOString() });
      // Cộng đồng / Premier fisc.vn: chỉ đăng khi tick (18/12/2026), mặc định không tick.
      if (f.community.checked) x.community = true; else delete x.community;
      if (f.premier.checked) x.premier = true; else delete x.premier;
      delete x.unsent;
      if (!ai && !x.body && !ed.querySelector('img') && !(att && att.count())) { ed.focus(); return; }
      try { localStorage.setItem('fs_journal_author', x.author); } catch (er) {}
      var done = function () { document.removeEventListener('paste', onPaste, true); box.innerHTML = ''; save(x); };
      send.disabled = true;
      (att ? att.upload(SECTOR, x.id, function (t) { send.textContent = t; }) : Promise.resolve([])).then(function (list) {
      if (list.length) x.attach = list; else delete x.attach;
      if (!ai) { done(); return; }
      // Tên file trong repo là số thứ tự: không để lộ tên file gốc trong journal.json (trang công khai đọc file này).
      var run = Date.now().toString(36), paths = [];
      return files.reduce(function (p, file, i) {
        return p.then(function () {
          send.textContent = 'Đang tải file ' + (i + 1) + '/' + files.length + '…';
          return new Promise(function (ok, fail) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = fail; r.readAsDataURL(file); });
        }).then(function (b64) {
          var fp = DIR + x.id + '/' + run + '-' + (i + 1) + '.' + ext(file.name);
          return api('POST', '/repository/files/' + encodeURIComponent(fp), { branch: 'main', encoding: 'base64', content: b64, commit_message: 'Nhật ký ngành ' + SECTOR + ': file chờ tóm tắt' }).then(function () { paths.push(fp); });
        });
      }, guideReady).then(function () {
        if (gtxt === oldGuide) return;
        send.textContent = 'Đang gửi hướng dẫn…';
        return api(guideSha ? 'PUT' : 'POST', '/repository/files/' + gfile(x.id), { branch: 'main', encoding: 'base64', content: b64e(gtxt + '\n'), commit_message: 'Nhật ký ngành ' + SECTOR + ': hướng dẫn AI tóm tắt' });
      }).then(function () {
        if (paths.length) x.files = (x.files || []).concat(paths);
        x.needsSummary = true; x.status = 'draft'; delete x.summaryError; delete x.summaryStartedAt; delete x.summaryFailedAt; x.ts = new Date().toISOString();
        done();
      });
      }).catch(function (er) {
        send.disabled = false; upState();
        if (er && (er.status === 401 || er.status === 403)) { dropToken(); toast('Key analyst hết hiệu lực trên trình duyệt này. Nội dung vẫn còn trong khung: bấm gửi lại sẽ hỏi lại mật khẩu.', false); return; }
        toast((ai ? 'Chưa gửi được cho AI (' : 'Chưa tải được tài liệu (') + '' + ( er && er.status === 413 ? 'file quá lớn' : 'lỗi mạng') + '). Nội dung vẫn còn trong khung, bấm gửi lại.', false);
      });
    };
    if (redo) guide.focus(); else
    ed.focus();
  }
  pane.addEventListener('click', function (ev) {
    var t = ev.target, f = t.closest('.fsj-f');
    var zi = t.closest && t.closest('.fsj-body img');
    if (zi) { var z = document.createElement('div'); z.className = 'fsj-zoom'; z.innerHTML = '<img alt="">'; z.firstChild.src = zi.src; var close = function () { z.remove(); document.removeEventListener('keydown', esc1); }; var esc1 = function (k) { if (k.key === 'Escape') close(); }; z.onclick = close; document.addEventListener('keydown', esc1); document.body.appendChild(z); return; }
    if (f) { filter = f.dataset.f; render(); return; }
    if (t.closest('.fsj-new')) { unlock().then(function (ok) { if (ok) form(); }); return; }
    var id = t.getAttribute && (t.getAttribute('data-ok') || t.getAttribute('data-edit') || t.getAttribute('data-del') || t.getAttribute('data-send') || t.getAttribute('data-redo'));
    if (!id) return; ev.preventDefault();
    var e = entries().filter(function (x) { return x.id === id; })[0]; if (!e) return;
    if (t.hasAttribute('data-send')) save(Object.assign({}, e, { ts: new Date().toISOString() }));
    else if (t.hasAttribute('data-ok')) { var a = Object.assign({}, e, { ts: new Date().toISOString(), approvedAt: today() }); delete a.status; delete a.files; save(a); }
    else if (t.hasAttribute('data-edit') || t.hasAttribute('data-redo')) { form(e, t.hasAttribute('data-redo')); pane.scrollIntoView({ behavior: 'smooth' }); }
    else if (window.confirm('Xóa ghi chú này cho mọi người?')) save(Object.assign({}, e, { deleted: true, ts: new Date().toISOString() }));
  });
  pane.addEventListener('toggle', function (ev) { var d = ev.target; if (d.classList && d.classList.contains('fsj-item') && !q) openIds[d.dataset.id] = d.open; }, true);
  pane.addEventListener('input', function (ev) { if (ev.target.classList.contains('fsj-q')) { q = ev.target.value.toLowerCase(); var pos = ev.target.selectionStart; render(); var n = pane.querySelector('.fsj-q'); n.focus(); n.setSelectionRange(pos, pos); } });

  render();
  fetch('journal.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.entries) { pub = d.entries; render(); } watchAI(); }).catch(function () { watchAI(); });
})();
