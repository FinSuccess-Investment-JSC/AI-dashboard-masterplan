/* Vật liệu xây dựng · 0.2 Vật liệu được tiêu thụ ở giai đoạn nào của dự án? (03/12/2026, người dùng gửi spec)
   Construction Lifecycle Map dạng Gantt: hai biểu đồ (dân dụng & công nghiệp; giao thông) cùng cột tên vật liệu.
   Tọa độ chỉ để bố cục minh họa (không phải thời gian, khối lượng); không hiện số lên giao diện.
   Dữ liệu tách: GROUPS (màu nhóm, đồng bộ vlxd-chain), CHARTS (giai đoạn + thanh), USE (tooltip). xd-frame.js gọi window.MatLife.draw(). */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const GROUPS = {
  struct: {name: 'Vật liệu kết cấu & nền móng', color: '#53688D', track: '#EEF1F6'},
  finish: {name: 'Vật liệu hoàn thiện', color: '#65928F', track: '#EDF3F2'},
  road: {name: 'Vật liệu mặt đường', color: '#A18A55', track: '#F4F1E8'}
};
const USE = {
  fill: 'San nền, nâng cao độ mặt bằng.', stone: 'Cốt liệu bê tông, nền móng, cấp phối đá dăm.', sand: 'Bê tông, vữa xây, vữa trát.',
  cement: 'Bê tông, vữa xây dựng, gia cố nền và móng.', glass: 'Cửa kính, mặt dựng, bao che công trình.', tile: 'Hoàn thiện sàn, tường và bề mặt.',
  sanitary: 'Lắp đặt thiết bị vệ sinh.', asphalt: 'Thi công các lớp mặt đường bê tông nhựa.'
};
const CHARTS = [
  {id: 'civil', title: 'Công trình dân dụng và công nghiệp', stages: ['San lấp', 'Nền móng', 'Kết cấu', 'Bao che', 'Hoàn thiện'], bars: [
    ['fill', 'Cát san lấp', 0, 1.1, 'struct'], ['stone', 'Đá xây dựng', 0.5, 3.1, 'struct'], ['sand', 'Cát xây dựng', 0.8, 4.6, 'struct'],
    ['cement', 'Xi măng', 0.8, 4.8, 'struct'], ['glass', 'Kính xây dựng', 3.1, 4.8, 'finish'], ['tile', 'Gạch ốp lát', 3.7, 5, 'finish'], ['sanitary', 'Sứ vệ sinh', 4.2, 5, 'finish']]},
  {id: 'road', title: 'Công trình giao thông (mặt đường bê tông nhựa)', stages: ['San lấp', 'Nền đường', 'Móng đường', 'Thi công mặt đường'], bars: [
    ['fill', 'Cát san lấp', 0, 1.5, 'struct'], ['stone', 'Đá xây dựng', 1, 3.8, 'struct'], ['cement', 'Xi măng', 0.8, 3.3, 'struct'], ['asphalt', 'Nhựa đường', 3, 4, 'road']]}
];
let tip = null;
const tipEl = () => tip || (tip = Object.assign(document.createElement('div'), {className: 'ml-tip', role: 'tooltip', hidden: true}), document.body.append(tip), tip);

function chart(C) {
  const n = C.stages.length, pct = v => (v / n * 100).toFixed(3) + '%';
  const sec = document.createElement('div'); sec.className = 'ml-ch'; sec.style.setProperty('--n', n);
  sec.innerHTML = `<h4 class="ml-t">${esc(C.title)}</h4>
    <div class="ml-row ml-hd"><span></span><div class="ml-stages">${C.stages.map((s, i) => `<b data-i="${i}">${esc(s)}</b>`).join('')}</div></div>
    ${C.bars.map(([id, name, a, b, g]) => `<div class="ml-row" data-id="${id}"><span class="ml-name">${esc(name)}</span>
      <div class="ml-track" style="--tr:${GROUPS[g].track}">${C.stages.slice(1).map((_, i) => `<i class="ml-sep" style="left:${pct(i + 1)}"></i>`).join('')}
        <div class="ml-bar" tabindex="0" data-a="${a}" data-b="${b}" data-id="${id}" style="left:${pct(a)};width:${pct(b - a)};--c:${GROUPS[g].color}" aria-label="${esc(name)}: ${esc(USE[id])}"></div></div></div>`).join('')}
    <div class="ml-row ml-ax"><span></span><div><small>Khởi công</small><small>Bàn giao</small></div></div>`;
  const tp = tipEl();
  const on = bar => {
    sec.classList.add('ml-on'); sec.querySelectorAll('.ml-bar').forEach(x => x.classList.toggle('ml-hit', x === bar));
    const a = +bar.dataset.a, b = +bar.dataset.b;
    sec.querySelectorAll('.ml-stages b').forEach(s => { const i = +s.dataset.i; s.classList.toggle('ml-hit', i + 1 > a && i < b); });
    tp.innerHTML = `<b>${esc(bar.closest('.ml-row').querySelector('.ml-name').textContent)}</b>${esc(USE[bar.dataset.id] || '')}`; tp.hidden = false;
    const r = bar.getBoundingClientRect(), w = Math.min(260, innerWidth - 16);
    tp.style.width = w + 'px'; tp.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px';
    const below = r.bottom + 8, h = tp.offsetHeight; tp.style.top = (below + h > innerHeight - 8 ? r.top - h - 8 : below) + 'px';
  };
  const off = () => { sec.classList.remove('ml-on'); sec.querySelectorAll('.ml-hit').forEach(x => x.classList.remove('ml-hit')); tp.hidden = true; };
  sec.addEventListener('pointerover', e => { const b = e.target.closest('.ml-bar'); if (b) on(b); });
  sec.addEventListener('pointerout', e => { if (e.target.closest('.ml-bar') && !e.relatedTarget?.closest?.('.ml-bar')) off(); });
  sec.addEventListener('focusin', e => { const b = e.target.closest('.ml-bar'); if (b) on(b); });
  sec.addEventListener('focusout', off);
  addEventListener('scroll', () => { if (!tp.hidden) off(); }, {passive: true});
  return sec;
}

function draw() {
  const root = document.createElement('div'); root.className = 'ml';
  CHARTS.forEach(c => root.append(chart(c)));
  const used = [...new Set(CHARTS.flatMap(c => c.bars.map(b => b[4])))];
  root.insertAdjacentHTML('beforeend', `<div class="ml-leg">${used.map(g => `<span><i style="background:${GROUPS[g].color}"></i>${esc(GROUPS[g].name)}</span>`).join('')}</div>
    <p class="ml-cap">Minh họa các giai đoạn sử dụng vật liệu điển hình. Không đại diện cho thời gian thi công, khối lượng hoặc tỷ trọng tiêu thụ thực tế.</p>`);
  // Thanh mở rộng trái → phải một lần (~500ms) khi khung sắp vào màn hình; thanh không bị ẩn trước,
  // nên trình duyệt không báo giao cắt thì vẫn hiện bình thường. Tôn trọng giảm chuyển động.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('ml-in'); io.unobserve(x.target); } }), {rootMargin: '0px 0px 160px 0px'});
    setTimeout(() => root.querySelectorAll('.ml-ch').forEach(c => { if (c.getBoundingClientRect().top > innerHeight + 160) io.observe(c); }), 0);
  }
  return root;
}
window.MatLife = {draw, GROUPS, CHARTS, USE};
})();
