/* Dệt may · 0.1 → 0.2: bấm hoặc Enter/Space trên khâu của sơ đồ chuỗi giá trị thì chọn phân khúc tương ứng ở 0.2 (sector-present.js).
   Chỉ thêm hành vi bấm; rê chuột/focus làm nổi luồng của textile-overview.js giữ nguyên. Không đọc/ghi dữ liệu. */
(() => {
'use strict';
const SEG = {raw: 'fiber', spin: 'fiber', weave: 'weave', sew: 'sew', dist: 'market'};
function open(node) {
  const seg = SEG[node.dataset.k]; if (!seg) return;
  const btn = document.querySelector(`#sp-dm-sel .sp-l1 [data-sp-seg="${seg}"]`); if (!btn) return;
  btn.click();
  const sec = document.getElementById('tov-sel'); if (sec) sec.scrollIntoView({block: 'start', behavior: 'smooth'});
}
document.addEventListener('click', e => { const n = e.target.closest && e.target.closest('.tov-stage'); if (n) open(n); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const n = e.target.closest && e.target.closest('.tov-stage'); if (n) { e.preventDefault(); open(n); }
});
// Đầu pane Triển vọng phải đứng trên khung Đánh giá ngành (khung này được dựng sau đầu pane): chỉ đổi vị trí node của lớp trình bày.
function headFirst() { const p = document.getElementById('of-mt1-outlook'), h = p && p.querySelector(':scope > .sp-head'); if (h && p.firstElementChild !== h) p.prepend(h); }
[0, 400, 1500, 3500, 6000].forEach(t => setTimeout(headFirst, t));
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.tabbtn, .majortabbtn')) setTimeout(headFirst, 250); });
})();
