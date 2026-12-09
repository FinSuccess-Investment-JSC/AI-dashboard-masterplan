/* Nhãn nguồn dữ liệu (02/12/2026, người dùng: "mấy cái dữ liệu lấy nguồn từ bên VNDirect cũng là của WiData, ghi nguồn là WiData hết").
   Dữ liệu BCTC quý, giá, P/E, P/B, vốn hóa theo phiên lấy qua API VNDirect (finfo, dstock) do WiData cung cấp → hiển thị "WiData".
   Giữ nguyên chỗ trích báo cáo phân tích của Chứng khoán VNDirect (tác giả, không phải nguồn dữ liệu):
   "… Update (VNDirect)", "VNDirect dự báo", "VNDirect sector report", "via VNDirect", "VNDirect BCDHCD…", "VNDirect dd/mm/yyyy".
   Đổi chữ hiển thị (nút văn bản + title/aria-label), không đổi dữ liệu. Chạy lại khi trang dựng thêm nội dung (MutationObserver).
   Bỏ mọi liên kết ra ngoài (02/12/2026, người dùng: "tất cả các link nguồn, chỉ để text, tuyệt đối kh để link gốc, để tránh
   ngta bấm vào"): <a> trỏ tới host khác trang này mất href/target, thành chữ thường (.fs-nolink). Liên kết nội bộ giữ nguyên.
   Ngoại lệ (09/12/2026, người dùng chốt cho dữ liệu đấu thầu, AI_WORKSPACE/DECISIONS.md): link nằm trong khối có thuộc tính
   [data-fs-keep-links] giữ nguyên để người đọc mở được tài liệu gốc (bài báo, BCTN, CBTT) của từng gói thầu. Hiện chỉ khối
   FSProcurementView (sub-tab "Trúng thầu", Dau-thau/app/procurement.js) gắn thuộc tính này; trang không có nó thì không đổi gì. */
(() => {
  'use strict';
  if (window.FsSourceLabel) return;
  window.FsSourceLabel = true;
  const NAME = 'WiData';
  const KEEP = /(update\s*\(vndirect\)|vndirect\s+(dự báo|sector report|bcdhcd|\d{1,2}\/\d{1,2}\/\d{4})|via vndirect|báo cáo (ngành|phân tích)[^.]{0,30}vndirect)/i;
  const HIT = /VNDirect(\s+(finfo|dstock))?/gi;
  const swap = s => (KEEP.test(s) ? s : s.replace(HIT, NAME).replace(/WiData\s*·\s*WiData/g, NAME));
  function fixText(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => (/vndirect/i.test(n.nodeValue) && !n.parentElement?.closest('script,style') ? 1 : 3)});
    const list = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) list.push(n);
    list.forEach(n => {
      const v = swap(n.nodeValue);
      if (v === n.nodeValue) return;
      n.nodeValue = v;
    });
    unlink(root);
    (root.querySelectorAll ? root.querySelectorAll('[title*="VNDirect" i],[aria-label*="VNDirect" i],[data-tip*="VNDirect" i]') : []).forEach(el => {
      ['title', 'aria-label', 'data-tip'].forEach(k => { const v = el.getAttribute(k); if (v && /vndirect/i.test(v)) el.setAttribute(k, swap(v)); });
    });
  }
  const isExt = a => { if (a.closest?.('[data-fs-keep-links]')) return false; try { const u = new URL(a.getAttribute('href'), location.href); return /^https?:$/.test(u.protocol) && u.host !== location.host; } catch (_) { return false; } };
  function unlink(root) {
    const list = root.matches?.('a[href]') ? [root] : [...(root.querySelectorAll ? root.querySelectorAll('a[href]') : [])];
    list.forEach(a => {
      if (!isExt(a)) return;
      a.removeAttribute('href'); a.removeAttribute('target'); a.removeAttribute('rel');
      a.classList.add('fs-nolink'); a.removeAttribute('tabindex');
    });
  }
  const css = document.createElement('style');
  css.textContent = 'a.fs-nolink,a.fs-nolink:hover{color:inherit!important;text-decoration:none!important;cursor:inherit!important}';
  document.head.append(css);
  // Chặn cả lúc bấm vào link chưa kịp gỡ (vd. vừa dựng xong).
  document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && isExt(a)) { e.preventDefault(); unlink(a); } }, true);
  let busy = false, queued = new Set();
  const flush = () => { busy = false; const q = [...queued]; queued = new Set(); q.forEach(n => n && n.isConnected && fixText(n)); };
  const mo = new MutationObserver(ms => {
    ms.forEach(m => {
      if (m.type === 'characterData') { if (/vndirect/i.test(m.target.nodeValue || '')) queued.add(m.target.parentElement || document.body); }
      else if (m.type === 'attributes') { if (m.target.matches?.('a[href]') && isExt(m.target)) queued.add(m.target); }
      else m.addedNodes.forEach(n => { if (n.nodeType === 1 ? /vndirect/i.test(n.textContent || '') || n.querySelector?.('[title*="VNDirect" i],a[href]') || n.matches?.('a[href]') : /vndirect/i.test(n.nodeValue || '')) queued.add(n.nodeType === 1 ? n : n.parentElement); });
    });
    if (queued.size && !busy) { busy = true; setTimeout(flush, 0); }
  });
  const start = () => { fixText(document.body); mo.observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href']}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
