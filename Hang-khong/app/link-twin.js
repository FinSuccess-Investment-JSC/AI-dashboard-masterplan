/* Thẻ dẫn "Xem chart ở …" → vẽ lại chính chart đó tại chỗ (30/11/2026, người dùng: "đưa dữ liệu ra chứ đừng nối link").
   Dùng chung cho mọi khung ngành: tìm <a> có dòng nhỏ "Xem chart ở", mở phần tử đích theo href (#id câu hỏi / thẻ / sub-tab),
   lấy tối đa 2 thẻ có dữ liệu trong đó, chép tiêu đề, dòng nguồn, bảng; chart ChartTypes được VẼ LẠI từ model gốc (ChartTypes.model),
   SVG tĩnh chép nguyên. Thẻ gốc giữ ở chỗ cũ. Chạy lặp lại không nhân bản (data-lt-done). Không sửa dữ liệu, không thêm số mới. */
(() => {
'use strict';
let seq = 0;
const isLink = a => /^\s*Xem chart ở/i.test(a.querySelector('small')?.textContent || '');
// Thẻ có dữ liệu: chart, bảng, sơ đồ HTML — hoặc nhiều nội dung ngoài tiêu đề (sơ đồ, thẻ chỉ tiêu dựng bằng HTML).
const hasData = c => c.querySelector('canvas,svg,table,[id^="ch"],.rf-tiles,.rf-models,.dc') || [...c.children].filter(n => !n.matches('.chart-title,.chart-sub,.update-badge,.pw-src,.source-note,button')).reduce((a, n) => a + n.textContent.trim().length, 0) > 150;
function target(a) {
  const id = (a.getAttribute('href') || '').split('#')[1]; return id ? document.getElementById(id) : null;
}
// Đích là cả sub-tab hoặc câu hỏi nhiều thẻ: chọn thẻ có tiêu đề trùng nhiều từ nhất với tiêu đề + mô tả của thẻ dẫn
// (bỏ khối Đánh giá ngành, Vị trí trong chu kỳ). Không trùng từ nào → 2 thẻ đầu có dữ liệu.
const words = t => new Set(String(t || '').toLocaleLowerCase('vi').normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length >= 3 && !STOP.has(w)));
const STOP = new Set(['các', 'của', 'theo', 'với', 'trong', 'cho', 'một', 'những', 'được', 'đang', 'mới', 'nhất', 'chart', 'xem']);
const SKIP = c => c.closest('.sa-card,.sa-box,[data-assessment],.research-hero,.db') || /^(Luận điểm chính|Vị trí trong chu kỳ|Đánh giá ngành)/i.test(c.querySelector('.chart-title,h3,h4')?.textContent.trim() || '');
function cardsOf(t, hint) {
  if (t.matches('.card') && hasData(t)) return [t];
  const cs = [...t.querySelectorAll('.card')].filter(c => hasData(c) && !c.closest('.lt-twin') && !c.parentElement.closest('.card') && !SKIP(c));
  if (cs.length <= 2) return cs;
  const w = words(hint), score = c => { const cw = words((c.querySelector('.chart-title')?.textContent || '') + ' ' + (c.querySelector('.chart-sub')?.textContent || '')); let k = 0; w.forEach(x => { if (cw.has(x)) k++; }); return k; };
  const ranked = cs.map((c, i) => [c, score(c), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]);
  if (!ranked[0][1]) return cs.slice(0, 2);
  return ranked.filter(r => r[1] >= Math.max(2, ranked[0][1] - 1)).slice(0, 2).map(r => r[0]).concat(ranked[0][1] < 2 ? [ranked[0][0]] : []).filter((c, i, a) => a.indexOf(c) === i).slice(0, 2);
}
const remountCv = [];
function twinCard(src) {
  const ct = window.ChartTypes, marked = [];
  src.querySelectorAll('[id]').forEach(n => { if (ct?.model?.(n.id)) { n.dataset.ltSrc = n.id; marked.push(n); } });
  // Canvas Chart.js vẽ trực tiếp (không qua ChartTypes): đánh dấu để dựng lại chart mới từ cấu hình chart gốc.
  const cvs = [...src.querySelectorAll('canvas')].filter(c => !c.closest('[data-lt-src]') && window.Chart?.getChart?.(c));
  cvs.forEach((c, i) => { c.dataset.ltCv = i; });
  const card = src.cloneNode(true);
  marked.forEach(n => delete n.dataset.ltSrc); cvs.forEach(c => delete c.dataset.ltCv);
  card.querySelectorAll('canvas[data-lt-cv]').forEach(c => {
    const ch = window.Chart.getChart(cvs[+c.dataset.ltCv]), fresh = document.createElement('canvas');
    fresh.className = c.className; c.replaceWith(fresh);
    remountCv.push([fresh, ch]);
  });
  card.removeAttribute('data-block-id'); card.removeAttribute('id'); card.hidden = false; card.classList.add('lt-card');
  card.querySelectorAll('.ct-switch,.chart-insight,.fs-arr-handle,.fs-arr-size,.update-badge').forEach(n => n.remove());
  const remount = [];
  card.querySelectorAll('[data-lt-src]').forEach(n => {
    const host = document.createElement('div'); host.id = n.dataset.ltSrc + '-lt' + (++seq); host.className = n.className;
    remount.push([host, n.dataset.ltSrc]); n.replaceWith(host);
  });
  card.querySelectorAll('[id]').forEach(n => { if (!remount.some(([h]) => h === n)) n.removeAttribute('id'); });
  card.querySelectorAll('[data-block-id]').forEach(n => n.removeAttribute('data-block-id'));
  card.querySelectorAll('details[open]').forEach(d => { d.open = false; });
  return [card, remount];
}
function run() {
  const links = [...document.querySelectorAll('a')].filter(a => !a.dataset.ltDone && isLink(a));
  links.forEach(a => {
    a.dataset.ltDone = '1';
    const t = target(a); if (!t) return;
    const cards = cardsOf(t, (a.querySelector('b')?.textContent || '') + ' ' + (a.querySelector('span')?.textContent || '')); if (!cards.length) return;
    const title = (a.querySelector('b')?.textContent || '').replace(/\s*→\s*$/, '').trim();
    const where = (a.querySelector('small')?.textContent || '').replace(/^\s*Xem chart ở\s*/i, '').trim();
    const box = document.createElement('section'); box.className = 'lt-twin';
    box.innerHTML = `<header class="lt-head"><b></b><small></small></header><div class="lt-grid"></div>`;
    box.querySelector('b').textContent = title; box.querySelector('small').textContent = where ? 'Cùng số với ' + where : '';
    const grid = box.querySelector('.lt-grid'), todo = [];
    cards.forEach(c => { const [card, rm] = twinCard(c); grid.append(card); todo.push(...rm); });
    if (cards.length > 1) grid.classList.add('lt-two');
    a.replaceWith(box);
    todo.forEach(([host, srcId]) => {
      try { const m = JSON.parse(JSON.stringify(window.ChartTypes.model(srcId))); m.key = host.id; window.ChartTypes.mount(host, m, () => {}); }
      catch (e) { console.warn('link-twin', srcId, e); }
    });
    remountCv.splice(0).forEach(([cv, ch]) => {
      try { new window.Chart(cv, {type: ch.config.type, data: JSON.parse(JSON.stringify(ch.config.data)), options: ch.config.options, plugins: ch.config.plugins}); }
      catch (e) { console.warn('link-twin canvas', e); }
    });
  });
}
const st = document.createElement('style'); st.textContent = '.lt-twin{margin:6px 0 4px;border:1px solid var(--line,#e3e7f0);border-radius:12px;padding:10px 12px;background:var(--card,#fff)}\n.lt-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 6px}.lt-head b{font-size:14px;color:var(--ink,#1d2333)}.lt-head small{font-size:11.5px;color:var(--muted,#6b7a90)}\n.lt-grid{display:grid;gap:12px}.lt-grid.lt-two{grid-template-columns:repeat(2,minmax(0,1fr))}.lt-card{margin:0!important;box-shadow:none!important}\n@media (max-width:900px){.lt-grid.lt-two{grid-template-columns:minmax(0,1fr)}}'; document.head.append(st);
const go = () => { run(); setTimeout(run, 1500); setTimeout(run, 4000); };
window.addEventListener('rf:frame', () => setTimeout(run, 50));
if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
