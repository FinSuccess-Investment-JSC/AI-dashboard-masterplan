/* Điện · dựng bố cục một lượt, không lộ "tab nền" (25/11/2026).
   Trước đây các module dời khối và dựng tab chạy theo hẹn giờ sau sự kiện load (load + 50…1500 ms), nên trang hiện HTML gốc
   rồi đổi bố cục nhiều lần trước mắt người xem. File này nạp đồng bộ trong <head>, trước mọi script khác:
   - ẩn phần nội dung (visibility, vẫn đo được kích thước cho chart) ngay từ lúc vẽ đầu tiên;
   - các module đăng ký bằng DienBoot.add(mốc, hàm) thay cho hẹn giờ; mốc giữ đúng thứ tự cũ (số nhỏ chạy trước,
     cùng mốc thì theo thứ tự nạp script);
   - ngay sau DOMContentLoaded (đã chờ mọi handler DOMContentLoaded khác chạy xong) chạy hết hàng đợi trong một lượt,
     chờ các hẹn giờ ngắn bên trong (≤ 200 ms) rồi mới hiện trang;
   - module đăng ký muộn (sau khi đã chạy) thì chạy ngay ở lượt kế tiếp.
   Lúc chờ: khung xám giữ chỗ (thanh tab + 3 thẻ) có vệt sáng chạy thay cho dòng chữ "Đang tải…" (02/12/2026).
   Chốt an toàn: lỗi ở một module không chặn module khác; quá 12 giây vẫn hiện trang. */
(() => {
  'use strict';
  const root = document.documentElement;
  const q = [];
  let state = 'wait'; // wait → running → done
  const B = window.DienBoot = {
    add(at, fn) {
      if (state === 'done') { setTimeout(fn, 0); return; }
      q.push({at, i: q.length + (state === 'running' ? 1e6 : 0), fn});
    },
    get done() { return state === 'done'; }
  };
  root.classList.add('dien-booting');
  const style = document.createElement('style');
  style.id = 'dien-boot-style';
  style.textContent = '.dien-booting .majortabs,.dien-booting .container{visibility:hidden}'
    + '.dien-booting body::after{content:"";position:fixed;left:calc(var(--fs-sb-w,0px) + 24px);right:24px;top:120px;height:min(70vh,620px);pointer-events:none;'
    + 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent) -60% 0/40% 100% no-repeat,'
    + 'linear-gradient(#e8ecf2,#e8ecf2) 0 0/100% 40px no-repeat,linear-gradient(#eef1f5,#eef1f5) 0 60px/calc(50% - 7px) 250px no-repeat,'
    + 'linear-gradient(#eef1f5,#eef1f5) 100% 60px/calc(50% - 7px) 250px no-repeat,linear-gradient(#eef1f5,#eef1f5) 0 330px/100% 250px no-repeat;'
    + 'border-radius:12px;animation:fsSkel 1.3s linear infinite}'
    + '@keyframes fsSkel{to{background-position:160% 0,0 0,0 60px,100% 60px,0 330px}}'
    + 'html[data-theme=dark].dien-booting body::after{background-color:transparent;filter:invert(.92) hue-rotate(180deg)}'
    + '@media (prefers-reduced-motion:reduce){.dien-booting body::after{animation:none}}';
  document.head.append(style);
  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    root.classList.remove('dien-booting');
    performance.mark?.('dien:ready'); // đo: performance.getEntriesByName('dien:ready')
    window.dispatchEvent(new Event('dien:ready'));
  };
  const run = () => {
    state = 'running';
    while (q.length) {
      q.sort((a, b) => a.at - b.at || a.i - b.i);
      const {fn} = q.shift();
      try { fn(); } catch (e) { console.error('[DienBoot]', e); }
    }
    state = 'done';
    // Hẹn giờ ngắn bên trong module (layout-balance 150 ms, power-labels 150 ms) xong rồi mới hiện.
    setTimeout(reveal, 250);
  };
  document.addEventListener('DOMContentLoaded', () => setTimeout(() => setTimeout(run, 0), 0));
  setTimeout(reveal, 12000);
})();
