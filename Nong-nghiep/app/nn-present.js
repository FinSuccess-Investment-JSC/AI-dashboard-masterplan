/* Nông nghiệp · sắp lại Triển vọng cho khớp khung chung (14/12/2026). Chỉ đổi nhãn số mục và thứ tự khối, không đổi dữ liệu:
   khối gốc "2.1 Giả thuyết…" và "2.2 Lịch dữ liệu…" (agri.js outlook()) đứng sau 1.1–1.2 của lớp trình bày, nên đánh số lại
   1.3 (lịch dữ liệu) và 1.4 (giả thuyết, nhận định lưu trữ). Gán id mới #nn-ov-cal / #nn-ov-hyp; không có id cũ nào bị đổi. */
(function () {
  'use strict';
  function run() {
    var p = document.getElementById('nn-ov-outlook'); if (!p) return;
    var secs = Array.prototype.filter.call(p.children, function (c) { return c.matches('section.ov-sec'); });
    var hyp = secs.find(function (s) { var n = s.querySelector('.ov-num'); return n && /^(2\.1|1\.4)$/.test(n.textContent.trim()); });
    var cal = secs.find(function (s) { var n = s.querySelector('.ov-num'); return n && /^(2\.2|1\.3)$/.test(n.textContent.trim()); });
    if (!hyp || !cal) return;
    hyp.id = 'nn-ov-hyp'; cal.id = 'nn-ov-cal';
    hyp.querySelector('.ov-num').textContent = '1.4';
    cal.querySelector('.ov-num').textContent = '1.3';
    hyp.before(cal);
  }
  // Đầu pane của lớp trình bày đứng ngay dưới header gốc (khối Đánh giá ngành do sector-assessment.js chèn sau đó).
  function heads() {
    document.querySelectorAll('#nn-ov-outlook > .sp-head, #nn-ov-map > .sp-head').forEach(function (h) {
      var hd = h.parentElement.querySelector(':scope > .ov-head'); if (hd && hd.nextElementSibling !== h) hd.after(h);
    });
  }
  function all() { run(); heads(); }
  if (window.SectorBoot) { SectorBoot.add(2040, run); SectorBoot.add(2060, heads); addEventListener('load', function () { setTimeout(heads, 400); setTimeout(heads, 1800); }); } else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
