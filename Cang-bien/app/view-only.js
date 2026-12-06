/* Chế độ chỉ xem khi nhúng trong website tổng (05/12/2026, theo Stock dashboard _template/view-only.js).
   fisc.vn nhúng dashboard ngành bằng iframe và gắn ?fisc_mode=view cho thành viên hạng Vàng, ?fisc_mode=full cho Kim cương.
   Chỉ xem: vẫn cuộn trang, chuyển ngành (thanh ngành, ô Tra cứu ngành), tab lớn, sub-tab, tab mô hình kinh doanh,
   nhóm và mục lục tab Chính sách, Mục lục ☰, link "→" sang mục tiếp theo, Gọn / Đầy đủ, mở/đóng <details>, xem ⓘ.
   Khóa mọi thao tác khác: rê chuột/kéo/nhấp trên chart và bản đồ, đổi kỳ/chỉ tiêu/chú giải, Bảng, Phóng to, Ghép,
   Chia sẻ ảnh, bảng, Bố cục, ⌘K, giao diện sáng/tối, Khách/Analyst, phím tắt.
   Mọi trang nạp file này đầu tiên trong <head> (scripts/sync_view_only.py, prepare_release.py tự chèn): listener ở pha capture
   của window chạy trước mọi handler của trang, chặn ở đây thì không cần sửa từng module. Không chặn hành vi mặc định của
   cuộn/phím cuộn, nên bảng rộng vẫn kéo ngang được; phím gõ vẫn vào ô Tra cứu ngành (chỉ listener của trang bị chặn).
   Chế độ nhớ theo phiên (sessionStorage) để chuyển ngành trong iframe vẫn giữ (trang tổng tự chuyển sang Điện, bỏ query);
   giá trị nhớ chỉ dùng khi trang nằm trong iframe, mở thẳng chỉ khóa khi URL ghi rõ fisc_mode=view. Cùng khóa với Stock
   dashboard (cùng origin). Đây là giới hạn giao diện: link dashboard công khai, mở thẳng không qua fisc.vn vẫn dùng đầy đủ. */
(function(){
  var KEY='fs_fisc_mode_v1',html=document.documentElement,on=false;
  var m=/[?&]fisc_mode=(view|full)(?=&|$)/.exec(location.search);
  var framed;try{framed=window.self!==window.top}catch(e){framed=true}
  try{
    if(m){if(m[1]==='view')sessionStorage.setItem(KEY,'view');else sessionStorage.removeItem(KEY);}
    on=m?m[1]==='view':(framed&&sessionStorage.getItem(KEY)==='view');
  }catch(e){on=!!m&&m[1]==='view'}
  if(!on)return;
  html.classList.add('fs-viewonly');
  window.FS_VIEW_ONLY=true;

  // Vùng vẫn bấm được: điều hướng trong trang. Nới/siết quyền thì sửa danh sách này (và CSS bên dưới).
  // Không dùng [class*="nav"]: .cl-navhost là khung bọc cả nội dung pane. .supply-tabs.company-trend-metrics là nút chỉ tiêu của chart (khóa).
  var ZONES=[
    '.fs-sb','nav.fs-strip','nav.site-navigation','.fs-search',                    // chuyển ngành
    '.tabs','.majortabs','.major-tabs',                                              // tab lớn (và tab trong thẻ của trang Đường)
    '.cl-nav','.pane-subtabs','.world-subtabs','.subtabs','.sticky-geography',        // sub-tab
    '.of-nav','.fiscbar-nav','[class*="-subnav"]','.gmi-nav',
    '.xm-tabs','.rc-tabs','.hkx-tabs','.hkx-nav',                                    // tab mô hình kinh doanh
    'nav[class*="-groups"]','.sp-groups','aside[class*="-toc"]','nav.pp-flow',       // tab Chính sách, thanh chuỗi giá trị
    '.pv-toc','.sa-seg'                                                              // khung Mục lục ☰, Gọn / Đầy đủ
  ].join(',');
  var ITEMS='summary,.pv-fab-toc,.chart-info-button,.chart-info-panel,.ol3-next,[class*="ol-next"]';
  var ALLOW=ZONES+','+ITEMS;
  var NAV_KEYS=/^(Enter| |Spacebar|Tab|Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown)$/;
  var CONTROL='input,select,textarea,button,[contenteditable=""],[contenteditable="true"]';
  var PREVENT={click:1,dblclick:1,auxclick:1,dragstart:1,drop:1,submit:1};
  var relaying=false;

  function elem(t){return t&&t.nodeType===1?t:(t&&t.nodeType===3?t.parentElement:null)}
  function allowed(t){t=elem(t);return !!(t&&t.closest(ALLOW))}
  // Bấm ra ngoài vẫn phải đóng được khung đang mở (Mục lục, ⓘ, gợi ý tra cứu): chuyển cú bấm bị chặn thành cú bấm vào <body>.
  function relayClick(){
    if(!document.body)return;
    relaying=true;
    try{document.body.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}))}
    finally{relaying=false}
  }
  function guard(e){
    if(relaying)return;
    var t=e.target;
    if(e.type.lastIndexOf('key',0)===0){
      // Esc luôn qua để đóng khung đang mở; phím khác chỉ qua khi đang ở vùng được bấm và là phím điều hướng.
      if(e.key==='Escape'||e.key==='Esc'||(allowed(t)&&NAV_KEYS.test(e.key)))return;
      e.stopImmediatePropagation();
      return;
    }
    if(allowed(t))return;
    e.stopImmediatePropagation();
    if(!e.cancelable)return;
    if(PREVENT[e.type])e.preventDefault();
    else if(e.type==='mousedown'){var c=elem(t);if(c&&c.closest(CONTROL))e.preventDefault();}
    if(e.type==='click'&&e.isTrusted)relayClick();
  }
  ('click dblclick auxclick contextmenu mousedown mouseup mousemove mouseover mouseout mouseenter mouseleave '
   +'pointerdown pointerup pointermove pointerover pointerout pointerenter pointerleave pointercancel '
   +'touchstart touchmove touchend touchcancel wheel dragstart dragover drop keydown keyup keypress input change submit')
    .split(' ').forEach(function(type){
      window.addEventListener(type,guard,{capture:true,passive:/^(touch|wheel)/.test(type)});
    });
  // Ô nhập/nút ngoài vùng được bấm không nhận focus (bấm Tab hoặc script gọi focus()).
  window.addEventListener('focusin',function(e){
    var t=elem(e.target);
    if(!t||allowed(t)||!t.matches(CONTROL+',a[href],[tabindex]'))return;
    e.stopImmediatePropagation();
    t.blur();
  },true);

  var css=document.createElement('style');
  css.id='fsViewOnlyStyle';
  css.textContent='html.fs-viewonly body,html.fs-viewonly body *{cursor:default!important}'
    +'html.fs-viewonly :is('+ALLOW+') :is(button,a,[role=button],[role=tab]),html.fs-viewonly :is('+ITEMS+'){cursor:pointer!important}'
    +'html.fs-viewonly :is('+CONTROL+',[role=button]):not(:is('+ZONES+',summary) *):not(:is('+ITEMS+')){cursor:not-allowed!important}'
    +'html.fs-viewonly .fs-search input{cursor:text!important}';
  (document.head||html).appendChild(css);
})();
