/* Vật liệu xây dựng · 0.1 Material Value Chain Map (02/12/2026, người dùng gửi spec).
   Ba cụm theo công dụng (kết cấu, mặt đường, hoàn thiện) × NGUỒN NGUYÊN LIỆU → VẬT LIỆU THƯƠNG PHẨM → ỨNG DỤNG CHÍNH.
   Mỗi cụm một khối ứng dụng chung; mũi tên chỉ nằm ngang trong cụm, không nối chéo giữa các cụm.
   Chỉ HTML, CSS Grid, inline SVG (đường nối co giãn theo ô nên tự khớp khi đổi kích thước). xd-frame.js gọi window.MatChain.draw(). */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const CLUSTERS = [
  {id: 'struct', n: '01', name: 'Vật liệu kết cấu', color: '#53688D', bg: '#F3F5F9', node: '#E4E9F2',
    rows: [
      {id: 'cement', src: 'Đá vôi · Đất sét', srcSub: 'nhiên liệu: than, điện', mat: 'Xi măng', tk: 'HT1 · BCC', proc: ['Khai thác nguyên liệu', 'Nung clinker', 'Nghiền xi măng']},
      {id: 'stone', src: 'Mỏ đá · Mỏ cát', mat: 'Đá & cát xây dựng', tk: 'VLB · KSB · DHA (đá)', proc: ['Đá: khai thác → nghiền → sàng phân loại', 'Cát: khai thác hoặc nghiền → sàng, rửa, phân loại']}],
    app: ['Bê tông, nền móng, kết cấu', 'Cầu đường, hạ tầng', 'Nhà ở, nhà máy, nhà xưởng']},
  {id: 'road', n: '02', name: 'Vật liệu mặt đường', color: '#A18A55', bg: '#F8F6EF', node: '#EEE8DA',
    rows: [{id: 'asphalt', src: 'Bitumen', srcSub: 'sản phẩm lọc dầu', mat: 'Nhựa đường', tk: 'PLC', proc: ['Nhập khẩu bitumen', 'Lưu kho, gia nhiệt hoặc chế biến', 'Phân phối']}],
    app: ['Cao tốc, đường bộ', 'Mặt đường, hạ tầng giao thông']},
  {id: 'finish', n: '03', name: 'Vật liệu hoàn thiện', color: '#65928F', bg: '#F1F6F5', node: '#E1ECEA',
    rows: [
      {id: 'glass', src: 'Cát silica · Soda ash', mat: 'Kính xây dựng', tk: 'VGC', proc: ['Phối liệu', 'Nấu chảy', 'Tạo hình', 'Gia công']},
      {id: 'tile', src: 'Đất sét · Cao lanh · Feldspar', mat: 'Gạch ốp lát & sứ vệ sinh', tk: 'VGC', proc: ['Chuẩn bị nguyên liệu', 'Tạo hình', 'Nung', 'Hoàn thiện']}],
    app: ['Nhà ở, chung cư', 'Tòa nhà thương mại', 'Công trình công nghiệp', 'Hoàn thiện nội, ngoại thất']}
];
const line = cls => `<svg class="mc-ln ${cls}" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><line class="mc-base" x1="0" y1="6" x2="92" y2="6"/><line class="mc-glow" x1="0" y1="6" x2="92" y2="6"/><path d="M90 1.5 L100 6 L90 10.5 Z"/></svg>`;

function draw() {
  const root = document.createElement('div'); root.className = 'mc'; root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'Chuỗi giá trị vật liệu xây dựng');
  root.innerHTML = `<div class="mc-head"><span>Nguồn nguyên liệu</span><i></i><span>Vật liệu thương phẩm</span><i></i><span>Ứng dụng chính</span></div>`
    + CLUSTERS.map((c, ci) => `<section class="mc-cl" data-cl="${c.id}" style="--c:${c.color};--bg:${c.bg};--nd:${c.node};--d:${ci}">
      <h4 class="mc-t"><b>${c.n}</b>${esc(c.name)}</h4>
      <div class="mc-g" style="--rows:${c.rows.length}">
        ${c.rows.map((r, ri) => `<div class="mc-src" data-row="${r.id}" style="grid-row:${ri + 1}"><b>${esc(r.src)}</b>${r.srcSub ? `<small>${esc(r.srcSub)}</small>` : ''}</div>
          <div class="mc-cn" data-row="${r.id}" style="grid-row:${ri + 1}">${line('mc-a')}</div>
          <div class="mc-mat" data-row="${r.id}" tabindex="0" style="grid-row:${ri + 1}" aria-describedby="mc-tip"><b>${esc(r.mat)}</b><span>${esc(r.tk)}</span></div>
          <div class="mc-cn mc-cn2" data-row="${r.id}" style="grid-row:${ri + 1}">${line('mc-b')}</div>`).join('')}
        <div class="mc-app" style="grid-row:1 / span ${c.rows.length}"><ul>${c.app.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>
      </div></section>`).join('')
    + `<div class="mc-tip" id="mc-tip" role="tooltip" hidden></div>`;
  const tip = root.querySelector('.mc-tip'), rowOf = id => CLUSTERS.flatMap(c => c.rows).find(r => r.id === id);
  const set = id => {
    root.classList.toggle('mc-on', !!id);
    root.querySelectorAll('[data-row]').forEach(n => n.classList.toggle('mc-hit', n.dataset.row === id));
    root.querySelectorAll('.mc-cl').forEach(c => c.classList.toggle('mc-hit', !!id && !!c.querySelector(`[data-row="${id}"]`)));
  };
  const show = (n, id) => {
    const r = rowOf(id); if (!r) return;
    tip.innerHTML = `<b>${esc(r.mat)}</b><ol>${r.proc.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`; tip.hidden = false;
    const a = n.getBoundingClientRect(), b = root.getBoundingClientRect();
    tip.style.left = Math.max(0, Math.min(a.left - b.left, b.width - 280)) + 'px'; tip.style.top = (a.bottom - b.top + 6) + 'px';
  };
  const enter = e => { const n = e.target.closest?.('[data-row]'); if (!n) return; set(n.dataset.row); if (n.classList.contains('mc-mat')) show(n, n.dataset.row); else tip.hidden = true; };
  const leave = e => { if (e.relatedTarget && root.contains(e.relatedTarget) && e.relatedTarget.closest('[data-row]')) return; set(null); tip.hidden = true; };
  root.addEventListener('pointerover', enter); root.addEventListener('pointerout', leave);
  root.addEventListener('focusin', enter); root.addEventListener('focusout', () => { set(null); tip.hidden = true; });
  // Xuất hiện lần đầu: cụm hiện dần từ trên xuống, đường nối vẽ từ trái sang phải (một lần; tôn trọng giảm chuyển động).
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    root.classList.add('mc-pre');
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { root.classList.remove('mc-pre'); root.classList.add('mc-in'); io.disconnect(); } }, {threshold: .15});
    io.observe(root);
  }
  const wrap = document.createElement('div'); wrap.className = 'mc-wrap'; wrap.append(root);
  return wrap;
}
window.MatChain = {draw, CLUSTERS};
})();
