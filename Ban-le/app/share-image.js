/* BẢN RIÊNG CỦA DASHBOARD NGÀNH (03/12/2026) — đã nâng cấp so với _template của Stock: thanh Phóng to · Ghép · Chia sẻ ảnh trên card,
   trình vẽ chọn/di chuyển/hoàn tác/làm lại, khối nhận định, thu phóng xem trước. KHÔNG chạy sync_brand.py cho file này (sẽ ghi đè).
   Chia sẻ ảnh chart: mỗi card có chart nhận nút "Chia sẻ ảnh", bấm vào tạo ảnh có logo FinSuccess,
   tên dashboard, tiêu đề chart, kỳ dữ liệu, link trang và dòng miễn trừ; cho chọn 16:9 / 4:5, sửa caption,
   chia sẻ (điện thoại), tải ảnh, chép ảnh, chép caption. Dùng chung cho Stock dashboard và dashboard ngành. */
(function(){
  if(window.FinShareImage)return;
  const H2C='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  const NAVY='#1D2678',INK='#303540',MUTED='#596272',LINE='#dce1e9',TEAL='#59C5C8';
  const RATIOS={wide:{w:2560,h:1440,label:'Ngang 16:9',hint:'X · Telegram · Zalo'},tall:{w:1728,h:2160,label:'Dọc 4:5',hint:'Facebook · Instagram'}};
  const scriptSrc=(document.currentScript&&document.currentScript.src)||'';
  let lib=null,logo=null,state=null;

  const css=`.fs-share-btn{position:absolute;top:18px;right:18px;z-index:3;display:inline-grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid transparent;border-radius:10px;background:transparent;color:#7A819A;font:500 17px/1 Inter,Arial,system-ui,sans-serif;cursor:pointer};border-radius:999px;background:#fff;color:${NAVY};font:600 12px/1.3 Inter,Arial,system-ui,sans-serif;cursor:pointer;opacity:.78}
.fs-share-btn:hover,.fs-share-btn:focus-visible{color:${NAVY};background:#F0F2FA;border-color:${LINE}}
.fs-share-host{position:relative}
.fs-share-host>h3:first-of-type,.fs-share-host>.chart-title:first-of-type{padding-right:44px}
.fs-share-modal{position:fixed;inset:0;z-index:9999;background:rgba(16,22,48,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,Arial,system-ui,sans-serif}
.fs-share-box{background:#fff;color:${INK};border-radius:18px;width:min(1480px,100%);max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.fs-share-head{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid ${LINE};font-weight:700;color:${NAVY}}
.fs-share-head button{border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:${MUTED}}
.fs-share-body{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:20px;padding:16px 20px 18px;align-items:start}
.fs-share-prev{background:#f3f5fa;border-radius:12px;display:flex;align-items:center;justify-content:center;min-height:260px;padding:12px}
.fs-sh-stage{position:relative;display:inline-block;line-height:0}
.fs-sh-stage img{max-width:100%;max-height:calc(100vh - 230px);border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.12)}
.fs-sh-ov{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.fs-sh-stage.drawing .fs-sh-ov{pointer-events:auto;cursor:crosshair}
.fs-sh-txt{position:absolute;z-index:3;line-height:normal;height:30px;padding:0 8px;border:2px solid ${NAVY};border-radius:6px;font:600 14px Inter,Arial,sans-serif;min-width:180px}
.fs-sh-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px}
.fs-sh-tools>button{height:34px;padding:0 11px;border:1px solid ${LINE};border-radius:9px;background:#fff;color:${NAVY};font:600 13px Inter,Arial,sans-serif;cursor:pointer}
.fs-sh-tools>button[aria-pressed=true]{background:${NAVY};border-color:${NAVY};color:#fff}
.fs-sh-sw{display:inline-flex;gap:5px;margin:0 6px;padding-left:8px;border-left:1px solid ${LINE}}
.fs-sh-sw button{width:24px;height:24px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px ${LINE};cursor:pointer}
.fs-sh-sw button[aria-pressed=true]{box-shadow:0 0 0 2px ${NAVY}}
.fs-sh-hint{margin:8px 0 0;font-size:12.5px;color:${MUTED}}
.fs-share-side{display:flex;flex-direction:column;gap:8px}
.fs-share-ratio{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.fs-share-ratio button{padding:8px 10px;border:1px solid ${LINE};border-radius:10px;background:#fff;cursor:pointer;font:600 13px Inter,Arial,sans-serif;color:${INK};text-align:left}
.fs-share-ratio button small{display:block;font-weight:400;font-size:11px;color:${MUTED};margin-top:2px}
.fs-share-ratio button[aria-pressed="true"]{border-color:${NAVY};background:#f0f4ff;box-shadow:inset 0 0 0 1px ${NAVY}}
.fs-sh-h{margin-top:10px;font:700 12px Inter,Arial,sans-serif;letter-spacing:.08em;color:${MUTED}}
.fs-sh-sub{font-size:11.5px;color:${MUTED};margin-top:-4px}
.fs-sh-list{display:flex;flex-direction:column;gap:8px}
.fs-sh-item{border:1px solid ${LINE};border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.fs-sh-top{display:flex;align-items:center;gap:6px}
.fs-sh-n{flex:none;width:22px;height:22px;border-radius:50%;background:${NAVY};color:#fff;display:grid;place-items:center;font:700 12px Inter,Arial,sans-serif}
.fs-sh-t{flex:1;min-width:0;font:600 13px Inter,Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${INK}}
.fs-sh-ic{flex:none;width:26px;height:26px;border:1px solid ${LINE};border-radius:8px;background:#fff;cursor:pointer;color:${NAVY}}
.fs-sh-ic:disabled{opacity:.35;cursor:default}
.fs-sh-item input{height:32px;padding:0 10px;border:1px solid ${LINE};border-radius:8px;font:13px Inter,Arial,sans-serif}
.fs-sh-row2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.fs-sh-row2 select{width:100%;height:34px;border:1px solid ${LINE};border-radius:10px;padding:0 8px;font:600 13px Inter,Arial,sans-serif;color:${NAVY};background:#fff}
.fs-sh-msg{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid ${LINE};border-radius:10px;font:13px/1.45 Inter,Arial,sans-serif;resize:vertical}
.fs-share-side label{display:block;margin:16px 0 6px;font-size:12px;letter-spacing:.06em;color:${MUTED};font-weight:700}
.fs-share-side textarea#fs-share-caption{width:100%;box-sizing:border-box;min-height:150px}
.fs-share-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.fs-share-acts button{padding:10px;border:1px solid ${LINE};border-radius:10px;background:#fff;font:600 13.5px Inter,Arial,sans-serif;color:${INK};cursor:pointer}
.fs-share-acts .primary{grid-column:1/-1;background:${NAVY};border-color:${NAVY};color:#fff}
.fs-share-acts button:disabled{opacity:.5;cursor:wait}
.fs-share-tip{display:none}
.fs-share-msg{min-height:16px;font-size:13px;color:#256f72;font-weight:600}
@media(max-width:980px){.fs-share-body{grid-template-columns:1fr;padding:14px}.fs-share-btn span{display:none}.fs-share-host>h3:first-of-type,.fs-share-host>.chart-title:first-of-type{padding-right:44px}}
/* ---- Thanh công cụ trên card: Phóng to · Ghép · Chia sẻ ảnh (03/12/2026) ---- */
.fs-tools{position:absolute;top:14px;right:14px;z-index:4;display:flex;gap:6px;align-items:center}
.fs-tools button{position:static;top:auto;right:auto;width:auto;height:32px;display:inline-flex;align-items:center;gap:6px;padding:0 11px;border:1px solid ${LINE};border-radius:10px;background:#fff;color:${NAVY};font:600 12.5px/1 Inter,Arial,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.fs-tools button:hover,.fs-tools button:focus-visible{background:#F0F2FA;border-color:#c5cbe0}
.fs-tools button svg{width:15px;height:15px;flex:none}
.fs-tools button[aria-pressed=true]{background:${NAVY};border-color:${NAVY};color:#fff}
.fs-tools:not(.compact) button span{display:inline!important}
.fs-tools.compact button{width:32px;padding:0;justify-content:center}
.fs-tools.compact button span{display:none!important}
.fs-share-host>h3:first-of-type,.fs-share-host>.chart-title:first-of-type,.fs-share-host>.fs-tools+:is(h3,.chart-title){padding-right:var(--fs-tools-w,44px)!important}
.db .fs-tools{display:none!important}
html[data-theme="dark"] .fs-tools button{background:#1F1F1F;color:#F5F5F5;border-color:#2A2A2A}
.fs-share-host.fs-picked{outline:2px solid ${TEAL};outline-offset:-2px}
.fs-gbar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:900;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 16px;border-radius:999px;background:${NAVY};color:#fff;font:600 13px Inter,Arial,sans-serif;box-shadow:0 8px 28px rgba(16,24,64,.35)}
.fs-gbar[hidden]{display:none}
.fs-gbar button{height:32px;padding:0 14px;border:0;border-radius:999px;background:#fff;color:${NAVY};font:700 12.5px Inter,Arial,sans-serif;cursor:pointer}
.fs-gbar button.ghost{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5)}
/* Phóng to chart tại chỗ */
.fs-zoom-bg{position:fixed;inset:0;z-index:9998;background:rgba(10,14,36,.6)}
.fs-zoom-x{position:fixed;top:12px;right:26px;z-index:10000;width:36px;height:36px;border-radius:50%;border:2px solid #fff;background:rgba(0,0,0,.4);color:#fff;font:600 22px/1 Inter,Arial,sans-serif;cursor:pointer}
html.fs-zoom-lock{overflow:hidden}
.fs-zoom-anc{content-visibility:visible!important;contain:none!important;transform:none!important;filter:none!important;perspective:none!important;will-change:auto!important;backdrop-filter:none!important}
.fs-share-host.fs-zoomed{position:fixed!important;inset:56px 40px 32px!important;z-index:9999!important;width:auto!important;max-width:none!important;height:auto!important;margin:0!important;overflow:auto!important;display:block!important;grid-column:auto!important;box-shadow:0 12px 48px rgba(0,0,0,.4)}
.fs-share-host.fs-zoomed [data-fs-zb]{height:calc((100vh - 290px - (var(--fs-zn,1) - 1) * 56px) / var(--fs-zn,1))!important;min-height:calc(340px / var(--fs-zn,1) + 60px)!important;max-height:none!important}
@media(max-width:700px){.fs-share-host.fs-zoomed{inset:52px 6px 6px!important}}
/* Khối chart không có nền riêng (vd .viz-block): khi phóng to vẫn phải là thẻ đặc, không để trang phía sau xuyên qua */
.fs-share-host.fs-zoomed{background:#fff!important;padding:20px 24px!important;border-radius:14px!important;box-sizing:border-box!important;opacity:1!important}
html[data-theme=dark] .fs-share-host.fs-zoomed{background:#161616!important}
/* Nguồn ở góc trái dưới chart (fisc.vn vẫn ở góc phải) */
.fs-share-host :is(.pw-src,.pw-src-note,.source-note,.chart-source,.srcrow){text-align:left!important}
/* Cửa sổ chia sẻ ảnh: toàn màn hình, thanh công cụ biểu tượng, đổi cỡ xem trước */
.fs-share-modal{padding:12px}
.fs-share-box{width:min(1760px,100%);height:calc(100vh - 24px);max-height:none;display:flex;flex-direction:column;overflow:hidden}
.fs-share-head{flex:none}
.fs-share-body{flex:1 1 auto;min-height:0;grid-template-columns:minmax(0,1fr) 380px;align-items:stretch;overflow:hidden}
.fs-share-body.side-off{grid-template-columns:minmax(0,1fr)}
.fs-share-body.side-off .fs-share-side{display:none}
.fs-share-left{display:flex;flex-direction:column;min-height:0;min-width:0}
.fs-share-prevwrap{position:relative;flex:1 1 auto;min-height:0;display:flex}
.fs-share-prev{flex:1 1 auto;overflow:auto;min-height:0;display:flex;align-items:flex-start;justify-content:flex-start}
.fs-share-prev>*{margin:auto}
.fs-sh-stage img{max-height:calc(100vh - 210px)}
.fs-sh-ov{pointer-events:auto;cursor:default;touch-action:none}
.fs-sh-stage.drawing .fs-sh-ov{cursor:crosshair}
.fs-share-side{overflow:auto;min-height:0;padding-right:4px}
.fs-sh-tools>button{width:36px;height:36px;padding:0;display:inline-grid;place-items:center}
.fs-sh-tools>button svg{width:18px;height:18px;pointer-events:none}
.fs-sh-tools>button.fs-sh-wide{width:auto;padding:0 11px}
.fs-sh-tools>button:disabled{opacity:.35;cursor:default}
.fs-sh-tools .fs-sh-sep{width:1px;height:24px;background:${LINE};margin:0 4px}
.fs-sh-tools .fs-sh-sidetog{margin-left:auto;font-size:16px}
.fs-sh-zoom{position:absolute;right:14px;bottom:14px;display:flex;align-items:center;gap:2px;padding:4px 8px;background:#fff;border:1px solid ${LINE};border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.14);font:700 12.5px Inter,Arial,sans-serif;color:${NAVY}}
.fs-sh-zoom button{width:30px;height:30px;border:0;background:none;border-radius:50%;cursor:pointer;color:${NAVY};font:700 16px/1 Inter,Arial,sans-serif;display:grid;place-items:center}
.fs-sh-zoom button:hover{background:#F0F2FA}
.fs-sh-zoom span{min-width:46px;text-align:center}
.fs-sh-ic svg{width:14px;height:14px;pointer-events:none}
.fs-sh-ic{display:inline-grid;place-items:center;padding:0}
.fs-sh-pen{flex:none;width:34px;height:32px;border:0;border-radius:8px;background:${NAVY};color:#fff;cursor:pointer;display:grid;place-items:center}
.fs-sh-pen svg{width:15px;height:15px}
.fs-sh-noterow{display:flex;gap:6px}
.fs-sh-noterow input{flex:1;min-width:0}
.fs-sh-item textarea{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid ${LINE};border-radius:8px;font:13px/1.45 Inter,Arial,sans-serif;resize:vertical}
.fs-sh-popwrap{position:relative}
.fs-sh-popwrap>button,.fs-sh-addtxt{width:100%;height:36px;border:1px solid ${LINE};border-radius:10px;background:#fff;color:${NAVY};font:600 13px Inter,Arial,sans-serif;cursor:pointer}
.fs-sh-popwrap>button:disabled,.fs-sh-addtxt:disabled{opacity:.45;cursor:default}
.fs-share-box{position:relative}
.fs-pick{position:absolute;inset:0;z-index:20;background:rgba(16,22,48,.45);display:flex;align-items:center;justify-content:center;padding:16px}
.fs-pick[hidden]{display:none}
.fs-pick-box{background:#fff;border-radius:16px;width:min(720px,100%);max-height:100%;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}
.fs-pick-head{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid ${LINE};color:${NAVY}}
.fs-pick-head button{border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:${MUTED}}
.fs-pick-bar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;padding:12px 18px 6px}
.fs-pick-bar select,.fs-pick-bar input{height:36px;border:1px solid ${LINE};border-radius:10px;padding:0 10px;font:600 13px Inter,Arial,sans-serif;color:${NAVY};background:#fff;min-width:0}
.fs-pick-chips{display:flex;flex-wrap:wrap;gap:6px;padding:4px 18px 6px;min-height:8px}
.fs-pick-chips button{border:1px solid ${LINE};border-radius:999px;background:#f0f4ff;color:${NAVY};font:600 12px Inter,Arial,sans-serif;padding:4px 10px;cursor:pointer}
.fs-pick-list{list-style:none;margin:0;padding:0 8px;overflow:auto;flex:1 1 auto;min-height:120px}
.fs-pick-list label{display:flex;align-items:flex-start;gap:10px;padding:9px 10px;border-radius:10px;cursor:pointer}
.fs-pick-list label:hover{background:#f6f8fc}
.fs-pick-list label.on{background:#eef9f9}
.fs-pick-list label span{flex:1;min-width:0}
.fs-pick-list label b{display:block;font:600 13px/1.35 Inter,Arial,sans-serif;color:${INK}}
.fs-pick-list label small{display:block;font:12px/1.4 Inter,Arial,sans-serif;color:${MUTED}}
.fs-pick-list label em{flex:none;width:22px;height:22px;border-radius:50%;background:${NAVY};color:#fff;display:grid;place-items:center;font:700 12px Inter,Arial,sans-serif;font-style:normal}
.fs-pick-empty{padding:18px;font:13px Inter,Arial,sans-serif;color:${MUTED}}
.fs-pick-foot{display:flex;justify-content:space-between;align-items:center;padding:12px 18px;border-top:1px solid ${LINE};font:600 13px Inter,Arial,sans-serif;color:${MUTED}}
.fs-pick-ok{height:36px;padding:0 20px;border:0;border-radius:10px;background:${NAVY};color:#fff;font:700 13px Inter,Arial,sans-serif;cursor:pointer}
@media(max-width:620px){.fs-pick-bar{grid-template-columns:1fr}}
.fs-sh-pop button{display:block;width:100%;text-align:left;padding:9px 12px;border:0;border-bottom:1px solid #eef0f6;background:#fff;font:500 13px Inter,Arial,sans-serif;color:${INK};cursor:pointer}
.fs-sh-pop button:hover{background:#F0F4FF}
.fs-sh-pop em{display:block;padding:10px 12px;font:13px Inter,Arial,sans-serif;color:${MUTED};font-style:normal}
.fs-share-side textarea#fs-share-caption{min-height:130px}
.fs-share-side>*{flex:none}
.fs-sh-rng{width:100%;height:34px;border:1px solid ${LINE};border-radius:10px;padding:0 8px;font:600 13px Inter,Arial,sans-serif;color:${NAVY};background:#fff}
.fs-sh-edbtn{align-self:flex-start;border:0;background:none;color:${NAVY};font:600 12.5px Inter,Arial,sans-serif;cursor:pointer;padding:2px 0}
.fs-sh-edit{display:flex;flex-direction:column;gap:8px;padding:8px;border-radius:10px;background:#f6f8fc}
.fs-sh-edit em{font:12px/1.4 Inter,Arial,sans-serif;color:${MUTED};font-style:normal}
.fs-sh-edl{display:flex;flex-direction:column;gap:3px;margin:0!important;font:600 11.5px Inter,Arial,sans-serif!important;letter-spacing:0!important;color:${MUTED}!important}
.fs-sh-edit select{width:100%;height:32px;border:1px solid ${LINE};border-radius:8px;padding:0 6px;font:600 12.5px Inter,Arial,sans-serif;color:${NAVY};background:#fff}
.fs-sh-seg{display:flex;gap:4px}
.fs-sh-seg button{flex:1;height:32px;border:1px solid ${LINE};border-radius:8px;background:#fff;color:${NAVY};font:600 12.5px Inter,Arial,sans-serif;cursor:pointer}
.fs-sh-seg button[aria-pressed=true]{background:${NAVY};border-color:${NAVY};color:#fff}
.fs-sh-seg button:disabled{opacity:.4;cursor:default}
.fs-sh-growf{height:34px;border:1px solid ${LINE};border-radius:9px;padding:0 6px;font:600 12.5px Inter,Arial,sans-serif;color:${NAVY};background:#fff}
.fs-sh-growf[hidden]{display:none}
.fs-sh-ftb{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.fs-sh-ftb>button{width:30px;height:28px;border:1px solid ${LINE};border-radius:7px;background:#fff;color:${NAVY};font:600 13px Inter,Arial,sans-serif;cursor:pointer;padding:0}
.fs-sh-ftb>button.fs-b{font-weight:800}.fs-sh-ftb>button.fs-i{font-style:italic}.fs-sh-ftb>button.fs-u{text-decoration:underline}.fs-sh-ftb>button.fs-c{color:#861C52;text-decoration:underline #861C52}
.fs-sh-pal{display:inline-flex;gap:4px;align-items:center;padding:0 4px}
.fs-sh-pal[hidden]{display:none}
.fs-sh-pal button{width:20px;height:20px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px ${LINE};cursor:pointer;padding:0}
.fs-sh-pal button.fs-pal0{background:#fff;color:${MUTED};font-size:12px;line-height:1}
.fs-sh-rte{min-height:72px;max-height:220px;overflow:auto;padding:8px 10px;border:1px solid ${LINE};border-radius:8px;font:13px/1.5 Inter,Arial,sans-serif;color:${INK};outline:none;background:#fff}
.fs-sh-rte:focus{border-color:${NAVY}}
.fs-sh-rte:empty::before{content:attr(data-ph);color:#9aa3b5}
.fs-sh-rte div[data-li]{padding-left:16px;position:relative}
.fs-sh-rte div[data-li]::before{content:'';position:absolute;left:4px;top:.62em;width:6px;height:6px;border-radius:50%;background:#861C52}
.fs-sh-layv{display:flex;flex-wrap:wrap;gap:6px}
.fs-sh-layb{display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 6px;border:1px solid ${LINE};border-radius:9px;background:#fff;cursor:pointer;font:600 11px Inter,Arial,sans-serif;color:${MUTED}}
.fs-sh-layb[aria-pressed=true]{border-color:${NAVY};background:#f0f4ff;color:${NAVY};box-shadow:inset 0 0 0 1px ${NAVY}}
.fs-sh-foot{margin:14px 0 4px;font-size:12px;line-height:1.5;color:${MUTED}}
@media(max-width:980px){.fs-share-box{overflow:auto}.fs-share-body{display:block;overflow:visible}.fs-share-prev{min-height:240px}.fs-sh-zoom{display:none}}
@media print{.fs-share-btn,.fs-tools,.fs-gbar,.fs-zoom-bg,.fs-zoom-x{display:none}}`;

  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
  function clean(t){return String(t||'').replace(/\s+/g,' ').replace(/[ⓘ]\s*(Insight)?/g,'').trim()}
  function loadLib(){
    if(window.html2canvas)return Promise.resolve(window.html2canvas);
    if(lib)return lib;
    lib=new Promise((ok,fail)=>{const s=document.createElement('script');s.src=H2C;s.onload=()=>ok(window.html2canvas);s.onerror=()=>{lib=null;fail(new Error('Không tải được thư viện chụp ảnh'))};document.head.append(s)});
    return lib;
  }
  function loadLogo(){
    if(logo)return logo;
    const img=document.querySelector('img.logo,.brand img,img[src*="logo"]');
    const src=img?img.src:(scriptSrc?new URL('fin-success-logo.png',scriptSrc).href:'');
    logo=new Promise(ok=>{if(!src)return ok(null);const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
    return logo;
  }
  function D_GLOBAL(){try{return eval('typeof D!=="undefined"?D:undefined')}catch(e){return undefined}}
  function pageInfo(){
    // D của Stock dashboard là const toàn cục, không nằm trên window.
    const data=window.D||D_GLOBAL(),M=data&&data.meta;
    const ticker=(M&&M.ticker)||'';
    const band=document.querySelector('.titleband h1,header h1,h1');
    const name=ticker?clean(band&&band.textContent):document.title.split(/\s[·|]\s/)[0].trim();
    const updated=M&&M.updated?M.updated.split('-').reverse().join('/'):'';
    return {ticker,name,updated};
  }
  function cardInfo(card){
    const h=card.querySelector('.chart-title,h3,h2');
    // Bỏ nút chọn kiểu chart, icon ⓘ… nằm trong tiêu đề.
    const hc=h&&h.cloneNode(true);if(hc)hc.querySelectorAll('button,select,input,[role="group"],[class*="info"],[class*="toggle"],[class*="ctl"]').forEach(n=>n.remove());
    const title=clean(hc&&hc.textContent).replace(/\s+i$/,'')||'Biểu đồ';
    // Dashboard ngành chuyển dòng nguồn sang panel riêng (aria-controls của nút Nguồn).
    const srcBtn=card.querySelector('.chart-source-action'),panel=srcBtn&&document.getElementById(srcBtn.getAttribute('aria-controls'));
    const line=card.querySelector('.chart-source-line')||(panel&&panel.querySelector('.chart-source-line'));
    const m=line&&line.textContent.match(/Kỳ\s+([^·]+?)(?=Kiểm|Công bố|$)/);
    const period=m?clean(m[1]):'';
    const src=line&&line.querySelector('a');
    return {title,period,source:clean(src&&src.textContent)};
  }
  // Dòng "Nguồn: …" của card (ngành dựng bằng .pw-src, Stock dựng bằng .chart-source…): chuyển xuống chân khung ảnh.
  function cardSource(card){
    const n=[...card.querySelectorAll('.pw-src,.source-note,.chart-source,.srcrow')].find(x=>!x.closest('.fs-share-modal')&&/Nguồn\s*:/i.test(x.textContent));
    return n?clean(n.textContent).replace(/\s*fisc\.vn\s*$/i,''):'';
  }
  function pageUrl(){return location.origin+location.pathname+location.hash}
  function caption(p,c,url){
    const head=(p.ticker?p.ticker+' — ':'')+p.name;
    const lines=[head,'',c.title,''];
    if(c.period)lines.push('Kỳ dữ liệu: '+c.period);
    if(p.updated)lines.push('Dữ liệu được cập nhật đến '+p.updated);
    if(c.source)lines.push('Nguồn: '+c.source);
    lines.push('Xem đầy đủ: '+url);
    if(p.ticker)lines.push('$'+p.ticker);
    return lines.join('\n');
  }
  async function snapshot(card,ratio){
    const h2c=await loadLib();
    // Khung ngang/dọc: tạm đổi bề rộng card và chiều cao khung chart để chart lấp đầy khung 16:9 / 4:5 (không chừa viền trắng), chụp xong trả lại như cũ.
    const restore=[];
    if(ratio==='tall'||ratio==='wide'){
      const box=[...card.querySelectorAll('canvas'),...card.querySelectorAll('svg')].filter(n=>!n.closest('.fs-tools,button')).map(n=>n.parentElement).filter(n=>n&&n.offsetHeight>120)[0];
      const width=ratio==='tall'?Math.min(card.offsetWidth,620):1200;
      restore.push([card,card.getAttribute('style')]);card.style.width=width+'px';card.style.maxWidth=width+'px';
      if(box){
        const extra=Math.round(width*(ratio==='tall'?1.17:0.42))-card.offsetHeight;
        if(extra>0||ratio==='wide'){restore.push([box,box.getAttribute('style')]);box.style.setProperty('height',Math.max(190,box.offsetHeight+extra)+'px','important');box.style.setProperty('max-height','none','important');box.style.setProperty('min-height','0','important')}
      }
      (window.Chart&&Chart.getChart?[...card.querySelectorAll('canvas')].map(c=>Chart.getChart(c)).filter(Boolean):[]).forEach(ch=>{ch.stop();ch.resize();ch.update('none')});
    }
    try{return await shoot(card,h2c)}
    finally{
      restore.reverse().forEach(([n,st])=>st==null?n.removeAttribute('style'):n.setAttribute('style',st));
      if(restore.length)(window.Chart&&Chart.getChart?[...card.querySelectorAll('canvas')].map(c=>Chart.getChart(c)).filter(Boolean):[]).forEach(ch=>{ch.stop();ch.resize();ch.update('none')});
    }
  }
  async function shoot(card,h2c){
    // Chụp đủ nét cho khung 1920px: tăng scale theo bề rộng card, vẽ lại Chart.js ở mật độ điểm cao rồi trả về như cũ.
    const scale=Math.min(4,Math.max(2,3200/Math.max(1,card.offsetWidth)));
    const charts=window.Chart&&Chart.getChart?[...card.querySelectorAll('canvas')].map(c=>Chart.getChart(c)).filter(Boolean):[];
    const dpr=charts.map(ch=>ch.options.devicePixelRatio);
    window.__fsShot=true; // watermark dưới cột (chart-explore) tạm tắt; compose() vẽ watermark lên trên vùng trống
    charts.forEach(ch=>{ch.options.devicePixelRatio=scale;ch.stop();ch.resize();ch.update('none')});
    card.classList.add('fs-per-shot'); // thanh Chu kỳ/Số kỳ đang thu vào icon lịch: hiện tạm để ảnh vẫn có
    const selects=[...card.querySelectorAll('select')].map(el=>({text:el.selectedOptions[0]?el.selectedOptions[0].textContent:'',cs:getComputedStyle(el),w:el.offsetWidth,h:el.offsetHeight}));
    try{
      return await h2c(card,{backgroundColor:'#ffffff',scale,useCORS:true,logging:false,onclone:(doc,node)=>{node.style.border='0';node.style.boxShadow='none';node.style.padding='4px';node.style.background='#fff';node.classList.add('fs-shot-clean');const st=doc.createElement('style');st.textContent='.fs-shot-clean,.fs-shot-clean *{background-image:none!important}.fs-shot-clean::before,.fs-shot-clean::after,.fs-shot-clean>.___html2canvas___pseudoelement_before,.fs-shot-clean>.___html2canvas___pseudoelement_after{display:none!important}'+(cardSource(card)?'.fs-shot-clean :is(.pw-src,.source-note,.chart-source,.srcrow){display:none!important}':'');doc.head.append(st);
        // Giữ thanh Chu kỳ / Số kỳ; bỏ cụm nút Trục.
        node.querySelectorAll('span').forEach(x=>{if(!x.children.length&&x.textContent.trim()==='Trục'&&x.parentElement)x.parentElement.remove()});
        // html2canvas vẽ <select> lệch chữ: thay bằng ô tĩnh cùng kích thước, chữ căn giữa dọc.
        node.querySelectorAll('select').forEach((el,i)=>{const o=selects[i];if(!o)return;const d=doc.createElement('div'),t=doc.createElement('span'),a=doc.createElement('span');t.textContent=o.text;a.textContent='▾';d.append(t,a);
          Object.assign(d.style,{display:'inline-flex',alignItems:'center',justifyContent:'space-between',gap:'8px',boxSizing:'border-box',width:o.w+'px',height:o.h+'px',padding:'0 10px',border:o.cs.border,borderRadius:o.cs.borderRadius,background:o.cs.backgroundColor,color:o.cs.color,font:o.cs.font,whiteSpace:'nowrap',overflow:'hidden',verticalAlign:'middle'});
          el.replaceWith(d)})},
        ignoreElements:n=>n.tagName==='BUTTON'&&!(n.closest&&n.closest('.cts-legend,.chart-legend,.multiple-legend,[class*="legend"]'))||n.classList&&(n.classList.contains('fs-share-btn')||n.classList.contains('chart-card-actions')||n.classList.contains('chart-source-details')||n.tagName==='DETAILS'&&!n.open)});
    }finally{window.__fsShot=false;card.classList.remove('fs-per-shot');charts.forEach((ch,i)=>{ch.options.devicePixelRatio=dpr[i];ch.stop();ch.resize();ch.update('none')})}
  }
  // Cắt bỏ viền trắng quanh nội dung của bản chụp (giữ lề nhỏ) để chart to nhất trong khung.
  function trim(cv){
    const w=cv.width,h=cv.height,d=cv.getContext('2d').getImageData(0,0,w,h).data;
    let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=(y*w+x)*4;if(d[i]<240||d[i+1]<240||d[i+2]<240){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    if(x1<0)return cv;
    const m=Math.round(Math.min(w,h)*0.015);x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(w,x1+m);y1=Math.min(h,y1+m);
    const out=document.createElement('canvas');out.width=x1-x0;out.height=y1-y0;out.getContext('2d').drawImage(cv,x0,y0,out.width,out.height,0,0,out.width,out.height);
    return out;
  }
  function wrapText(ctx,text,maxW,maxLines){
    const words=text.split(' '),out=[];let cur='';
    for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>maxW&&cur){out.push(cur);cur=w}else cur=t}
    if(cur)out.push(cur);
    if(out.length>maxLines){out.length=maxLines;out[maxLines-1]=out[maxLines-1].replace(/\s*\S*$/,'')+'…'}
    return out;
  }
  // Ghép nhiều chart (tối đa 6) và khối nhận định chữ thành một ảnh: thông điệp chính ở đầu, nhận định ngắn trên từng chart,
  // watermark FinSuccess mờ giữa từng chart, rồi đặt vào khung Vừa chart / 16:9 / 4:5 (28/10/2026; khối nhận định 03/12/2026).
  const FONT='Inter, Arial, "Helvetica Neue", sans-serif';
  function wrapLines(ctx,text,maxW,maxLines){return wrapText(ctx,text,maxW,maxLines)}
  async function compose(blocks,ratio,p,opts){
    const charts=blocks.filter(b=>b.shot),n=charts.length,cols=n<=1?1:(opts.cols||2);
    const cw=charts.length?Math.max(...charts.map(b=>b.shot.width)):1200,gap=Math.round(cw*0.04),pad=Math.round(cw*0.03);
    const tmp=document.createElement('canvas').getContext('2d');
    const noteF=Math.round(cw*0.026),headF=Math.round(cw*(cols>1?0.05:0.04)),textF=Math.round(cw*0.03),totalW=cols*cw+(cols-1)*gap;
    tmp.font=`700 ${headF}px ${FONT}`;
    const head=opts.message?wrapLines(tmp,opts.message,totalW,2):[],headH=head.length?head.length*headF*1.3+gap*0.6:0;
    // Chart liền nhau xếp lưới; khối nhận định chữ chiếm cả chiều ngang và ngắt lưới.
    const segs=[];let grp=null;
    blocks.forEach(b=>{if(b.shot){if(!grp){grp={type:'grid',cells:[]};segs.push(grp)}grp.cells.push(b)}else{grp=null;segs.push({type:'text',b})}});
    segs.forEach(sg=>{
      if(sg.type==='text'){tmp.font=`600 ${textF}px ${FONT}`;sg.lines=wrapLines(tmp,sg.b.text||'',totalW-textF*0.9,10);sg.h=sg.lines.length*textF*1.4+textF*0.4;return}
      const gc=Math.min(cols,sg.cells.length),cwd=(totalW-(gc-1)*gap)/gc;sg.gc=gc;sg.cwd=cwd;
      sg.cells=sg.cells.map(b=>{const sc=cwd/b.shot.width;tmp.font=`500 ${noteF}px ${FONT}`;const note=b.note?wrapLines(tmp,b.note,cwd,2):[];return {s:b.shot,sc,h:b.shot.height*sc,note,nh:note.length?note.length*noteF*1.35+noteF*0.5:0}});
      const rows=Math.ceil(sg.cells.length/gc);
      sg.rowH=[...Array(rows)].map((_,r)=>Math.max(...sg.cells.slice(r*gc,r*gc+gc).map(c=>c.h+c.nh)));
      sg.h=sg.rowH.reduce((a,b)=>a+b,0)+(rows-1)*gap;
    });
    // Khung thương hiệu (03/12/2026): vạch navy trên cùng, logo + tên dashboard, nội dung, chân khung: nguồn bên trái · FinSuccess Research bên phải.
    const lg=await loadLogo(),barH=Math.max(6,Math.round(cw*0.008)),logoH=Math.round(cw*0.05),logoW=lg?Math.round(logoH*lg.width/lg.height):Math.round(logoH*3.4);
    const hdrH=Math.round(logoH+pad*0.95),ff=Math.max(12,Math.round(cw*0.019));
    const srcs=[...new Set(charts.map(b=>(b.src||'').replace(/^\s*Nguồn\s*:\s*/i,'').trim()).filter(Boolean))];
    tmp.font=`500 ${ff}px ${FONT}`;const srcLines=srcs.length?wrapLines(tmp,'Nguồn: '+srcs.join('; '),totalW*0.64,3):[];
    const footH=Math.round(Math.max(srcLines.length,2)*ff*1.45+pad*0.9);
    const CW=totalW+pad*2,CH=Math.round(barH+hdrH+pad*0.5+headH+segs.reduce((a,s)=>a+s.h,0)+Math.max(0,segs.length-1)*gap+pad*0.6+footH);
    const content=document.createElement('canvas');content.width=CW;content.height=CH;const ctx=content.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,CW,CH);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.fillStyle=NAVY;ctx.fillRect(0,0,CW,barH);
    const ly=barH+Math.round(pad*0.45);
    if(lg)ctx.drawImage(lg,pad,ly,logoW,logoH);else{ctx.fillStyle=NAVY;ctx.font=`800 ${Math.round(logoH*0.7)}px ${FONT}`;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText('FinSuccess',pad,ly+logoH/2)}
    ctx.save();ctx.fillStyle=MUTED;ctx.font=`600 ${Math.round(cw*0.021)}px ${FONT}`;ctx.textAlign='right';ctx.textBaseline='middle';
    {let nm=(p.ticker?p.ticker+' · ':'')+(p.name||'');while(nm.length>8&&ctx.measureText(nm).width>totalW-logoW-pad)nm=nm.slice(0,-2);ctx.fillText(nm,CW-pad,ly+logoH/2)}ctx.restore();
    ctx.fillStyle=LINE;ctx.fillRect(pad,barH+hdrH,totalW,Math.max(2,Math.round(cw*0.0016)));
    let y=barH+hdrH+Math.round(pad*0.5);if(head.length){ctx.fillStyle=NAVY;ctx.font=`700 ${headF}px ${FONT}`;ctx.textBaseline='top';ctx.textAlign='left';head.forEach(l=>{ctx.fillText(l,pad,y);y+=headF*1.3});y+=gap*0.6}
    segs.forEach(sg=>{
      if(sg.type==='text'){
        ctx.fillStyle=TEAL;ctx.fillRect(pad,y,Math.max(4,textF*0.12),Math.max(8,sg.h-textF*0.2));
        ctx.fillStyle=INK;ctx.font=`600 ${textF}px ${FONT}`;ctx.textBaseline='top';sg.lines.forEach((l,i)=>ctx.fillText(l,pad+textF*0.9,y+i*textF*1.4+textF*0.1));
      }else sg.cells.forEach((c,i)=>{const r=Math.floor(i/sg.gc),k=i%sg.gc,x=pad+k*(sg.cwd+gap),yy=y+sg.rowH.slice(0,r).reduce((a,b)=>a+b,0)+r*gap;
        let cy=yy;if(c.note.length){ctx.fillStyle=MUTED;ctx.font=`italic 500 ${noteF}px ${FONT}`;ctx.textBaseline='top';c.note.forEach(l=>{ctx.fillText(l,x,cy);cy+=noteF*1.35});cy+=noteF*0.5}
        ctx.drawImage(c.s,x,cy,sg.cwd,c.h);
        // Watermark (09/11/2026): logo FinSuccess mờ đặt ở vùng trống nhất của chart.
        {const wS=Math.round(c.s.width*0.26),wm=watermark(lg,wS,NAVY),pos=emptiest(c.s,wm.width,wm.height);
         ctx.save();ctx.globalAlpha=pos.dense?0.18:0.16;ctx.drawImage(wm,x+pos.x*c.sc,cy+pos.y*c.sc,wm.width*c.sc,wm.height*c.sc);ctx.restore();}
      });
      y+=sg.h+gap;
    });
    // Chân khung: nguồn dữ liệu góc trái, nhận diện góc phải.
    {const fy=CH-footH;ctx.fillStyle=LINE;ctx.fillRect(pad,fy,totalW,Math.max(2,Math.round(cw*0.0016)));ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=MUTED;ctx.font=`500 ${ff}px ${FONT}`;
     srcLines.forEach((l,i)=>ctx.fillText(l,pad,fy+pad*0.35+i*ff*1.45));
     ctx.textAlign='right';ctx.fillStyle=NAVY;ctx.font=`800 ${Math.round(ff*1.15)}px ${FONT}`;ctx.fillText('FinSuccess Research',CW-pad,fy+pad*0.35);
     ctx.fillStyle=MUTED;ctx.font=`500 ${Math.round(ff*0.85)}px ${FONT}`;ctx.fillText('fisc.vn · Tổng hợp có sự hỗ trợ của AI',CW-pad,fy+pad*0.35+ff*1.45);ctx.restore();}
    if(ratio==='fit')return content;
    const R=RATIOS[ratio],cv=document.createElement('canvas');cv.width=R.w;cv.height=R.h;const c2=cv.getContext('2d');c2.fillStyle='#fff';c2.fillRect(0,0,R.w,R.h);
    const s=Math.min(R.w/CW,R.h/CH);c2.imageSmoothingEnabled=true;c2.imageSmoothingQuality='high';c2.drawImage(content,(R.w-CW*s)/2,(R.h-CH*s)/2,CW*s,CH*s);return cv;
  }
  // Tìm vị trí (góc trên trái) của khung w×h có ít điểm ảnh đậm nhất trong vùng vẽ; ưu tiên gần giữa khi ngang nhau.
  function emptiest(cv,w,h){
    const N=96,sx=cv.width/N,M=Math.max(8,Math.round(cv.height/sx)),t=document.createElement('canvas');t.width=N;t.height=M;
    const g=t.getContext('2d');g.drawImage(cv,0,0,N,M);const d=g.getImageData(0,0,N,M).data,I=new Float64Array((N+1)*(M+1));
    for(let y=0;y<M;y++){let row=0;for(let x=0;x<N;x++){const k=(y*N+x)*4,ink=255*3-(d[k]+d[k+1]+d[k+2]);row+=ink>45?ink:0;I[(y+1)*(N+1)+x+1]=I[y*(N+1)+x+1]+row}}
    const bw=Math.max(1,Math.round(w/sx)),bh=Math.max(1,Math.round(h/sx)),y0=Math.round(M*0.30),y1=Math.round(M*0.72)-bh,x0=Math.round(N*0.10),x1=Math.round(N*0.95)-bw;
    let best=null;
    for(let y=y0;y<=Math.max(y0,y1);y++)for(let x=x0;x<=Math.max(x0,x1);x++){
      const sum=I[(y+bh)*(N+1)+x+bw]-I[y*(N+1)+x+bw]-I[(y+bh)*(N+1)+x]+I[y*(N+1)+x];
      const off=Math.abs(x+bw/2-N/2)/N+Math.abs(y+bh/2-M*0.55)/M, sc=sum+off*bw*bh*6;
      if(!best||sc<best.s)best={s:sc,x,y};
    }
    const dense=!best||(best.s/(bw*bh))>90; // trung bình độ đậm mỗi điểm > 90/765: không có khoảng trống thật
    return !dense?{x:best.x*sx,y:best.y*sx,dense:false}:{x:(cv.width-w)/2,y:cv.height*0.48-h/2,dense:true};
  }
  // Logo một màu (navy hoặc trắng) cùng kích thước, để đặt chồng hai lớp watermark.
  function watermark(lg,ww,color){
    const cv=document.createElement('canvas'),c=cv.getContext('2d');
    if(lg){cv.width=Math.round(ww);cv.height=Math.round(ww*lg.height/lg.width);c.drawImage(lg,0,0,cv.width,cv.height);c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,cv.width,cv.height);}
    else{const f=Math.round(ww/5.2);c.font=`800 ${f}px ${FONT}`;cv.width=Math.ceil(c.measureText('FinSuccess').width+f*0.4);cv.height=Math.round(f*1.4);c.fillStyle=color;c.font=`800 ${f}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('FinSuccess',cv.width/2,cv.height/2);}
    return cv;
  }
  const toBlob=cv=>new Promise(ok=>cv.toBlob(ok,'image/png'));
  function fileName(p,c){const base=((p.ticker||p.name)+'-'+c.title).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').slice(0,80);return 'FinSuccess-'+base+'.png'}

  /* ---------- Vẽ chú thích lên ảnh (tọa độ tương đối 0–1 để giữ đúng khi đổi khung) ----------
     Hình vẽ nằm ở lớp phủ, chỉ in vào ảnh lúc tải/chép/chia sẻ → chọn, kéo, xóa, hoàn tác/làm lại tức thì. */
  const COLORS=[NAVY,'#861C52','#FFD45D','#C0392B',TEAL];
  const sv=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICON={
    select:sv('<path d="M5 3l13 7-6 2-2 6z"/>'),arrow:sv('<path d="M5 12h14M13 6l6 6-6 6"/>'),line:sv('<path d="M4 12h16" stroke-width="3"/>'),
    hl:sv('<rect x="3" y="8" width="18" height="8" rx="4" fill="currentColor"/>'),rect:sv('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
    ellipse:sv('<circle cx="12" cy="12" r="7"/>'),text:sv('<path d="M6 6h12M12 6v13"/>'),curve:sv('<path d="M5 18c0-8 6-11 13-8M14 6l4 4-5 3"/>'),
    trash:sv('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'),undo:sv('<path d="M3 10h11a5 5 0 0 1 0 10H8M3 10l4-4M3 10l4 4"/>'),
    redo:sv('<path d="M21 10H10a5 5 0 0 0 0 10h6M21 10l-4-4M21 10l-4 4"/>'),eraser:sv('<path d="M4 16l9-9 7 7-5 5H8zM10 19h10"/>'),
    dup:sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    grow:sv('<path d="M4 20v-6M10 20v-9M16 20v-12"/><path d="M4 8l5-4 3 2.5 6-4.5M14 2h4.5v4.5"/>'),pen:sv('<path d="M4 20l1-5L16 4l4 4L9 19z"/>'),zoom:sv('<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>'),
    share:sv('<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>'),plus:sv('<path d="M12 5v14M5 12h14"/>'),csv:sv('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>')
  };
  const TOOLS=[['select','Chọn / di chuyển'],['arrow','Mũi tên'],['line','Đường thẳng'],['hl','Tô sáng'],['rect','Khung'],['ellipse','Khoanh tròn'],['text','Chữ'],['curve','Mũi tên cong'],['grow','Mũi tên tăng trưởng: kéo từ cột này sang cột kia để hiện % thay đổi']];
  function drawShape(ctx,sh,W,H){
    const x1=sh.x1*W,y1=sh.y1*H,x2=sh.x2*W,y2=sh.y2*H,lw=Math.max(3,Math.round(Math.min(W,H)*0.005));
    if(sh.t==='grow'){drawGrow(ctx,sh,W);return}
    ctx.save();ctx.strokeStyle=sh.c;ctx.fillStyle=sh.c;ctx.lineWidth=lw;ctx.lineCap='round';ctx.lineJoin='round';
    const dash=()=>{if(sh.d)ctx.setLineDash([lw*3,lw*2.2])};
    const tip=(ax,ay,bx,by)=>{ctx.setLineDash([]);const a=Math.atan2(by-ay,bx-ax),L=lw*5;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-L*Math.cos(a-0.45),by-L*Math.sin(a-0.45));ctx.lineTo(bx-L*Math.cos(a+0.45),by-L*Math.sin(a+0.45));ctx.closePath();ctx.fill()};
    const t=sh.t==='dash'?'arrow':sh.t; // bản cũ có công cụ "Mũi tên đứt"
    if(t==='arrow'||t==='line'){dash();ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();if(t==='arrow')tip(x1,y1,x2,y2)}
    else if(t==='curve'){const cx=(x1+x2)/2-(y2-y1)*0.3,cy=(y1+y2)/2+(x2-x1)*0.3;dash();ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo(cx,cy,x2,y2);ctx.stroke();tip(cx,cy,x2,y2)}
    else if(t==='hl'){ctx.globalAlpha=.28;const w=Math.abs(x2-x1),h=Math.abs(y2-y1),r=Math.min(h,w)/2;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(Math.min(x1,x2),Math.min(y1,y2),w,h,Math.min(r,lw*3));else ctx.rect(Math.min(x1,x2),Math.min(y1,y2),w,h);ctx.fill()}
    else if(t==='rect'){dash();ctx.strokeRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1))}
    else if(t==='ellipse'){dash();ctx.beginPath();ctx.ellipse((x1+x2)/2,(y1+y2)/2,Math.abs(x2-x1)/2||1,Math.abs(y2-y1)/2||1,0,0,Math.PI*2);ctx.stroke()}
    else if(t==='text'){const f=Math.round(Math.min(W,H)*0.03);ctx.font=`700 ${f}px ${FONT}`;ctx.textBaseline='top';const w=ctx.measureText(sh.s).width;
      ctx.globalAlpha=.92;ctx.fillStyle='#fff';ctx.fillRect(x1-f*0.25,y1-f*0.15,w+f*0.5,f*1.35);ctx.globalAlpha=1;ctx.fillStyle=sh.c;ctx.fillText(sh.s,x1,y1)}
    ctx.restore();
  }
  // Khung bao (px) của một hình để vẽ viền chọn và bắt nhấp.
  function boundsOf(sh,W,H,ctx){
    if(sh.t==='grow')return growBounds(sh,W,ctx);
    if(sh.t==='text'){const f=Math.round(Math.min(W,H)*0.03);ctx.save();ctx.font=`700 ${f}px ${FONT}`;const w=ctx.measureText(sh.s).width;ctx.restore();return [sh.x1*W-f*0.25,sh.y1*H-f*0.15,w+f*0.5,f*1.35]}
    const xs=[sh.x1*W,sh.x2*W],ys=[sh.y1*H,sh.y2*H];return [Math.min(...xs),Math.min(...ys),Math.abs(xs[1]-xs[0]),Math.abs(ys[1]-ys[0])];
  }
  function hitTest(sh,px,py,W,H,ctx,tol){
    const b=boundsOf(sh,W,H,ctx);
    if(sh.t==='arrow'||sh.t==='dash'||sh.t==='line'||sh.t==='curve'){
      const x1=sh.x1*W,y1=sh.y1*H,x2=sh.x2*W,y2=sh.y2*H,dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/l2));
      return Math.hypot(px-(x1+t*dx),py-(y1+t*dy))<=tol+(sh.t==='curve'?Math.hypot(dx,dy)*0.18:0);
    }
    return px>=b[0]-tol&&px<=b[0]+b[2]+tol&&py>=b[1]-tol&&py<=b[1]+b[3]+tol;
  }
  function redrawOv(){
    if(!state)return;const ov=state.ui.ov,g=ov.getContext('2d'),W=ov.width,H=ov.height,d=state.drag;
    g.clearRect(0,0,W,H);state.shapes.forEach(sh=>drawShape(g,sh,W,H));
    if(d&&d.t)drawShape(g,d,W,H);
    const s=state.shapes[state.sel];
    if(s){const b=boundsOf(s,W,H,g),k=Math.max(1,W/Math.max(1,parseFloat(ov.style.width)||W));g.save();g.strokeStyle='#2938A8';g.lineWidth=1.5*k;g.setLineDash([5*k,4*k]);g.strokeRect(b[0]-6*k,b[1]-6*k,b[2]+12*k,b[3]+12*k);g.restore()}
  }
  function sizeOv(){
    if(!state)return;const {img,ov}=state.ui,r=img.getBoundingClientRect(),k=Math.min(2,window.devicePixelRatio||1);
    ov.width=Math.max(1,Math.round(r.width*k));ov.height=Math.max(1,Math.round(r.height*k));ov.style.width=r.width+'px';ov.style.height=r.height+'px';redrawOv();
  }
  const pushUndo=js=>{state.undo.push(js);if(state.undo.length>80)state.undo.shift();state.redo=[]};
  function undo(){if(!state||!state.undo.length)return;const was=JSON.stringify(state.shapes);state.redo.push(was);state.shapes=JSON.parse(state.undo.pop());state.sel=-1;redrawOv();syncBtns();growSync(was)}
  function redo(){if(!state||!state.redo.length)return;const was=JSON.stringify(state.shapes);state.undo.push(was);state.shapes=JSON.parse(state.redo.pop());state.sel=-1;redrawOv();syncBtns();growSync(was)}
  function delSel(){if(!state||state.sel<0)return;const was=JSON.stringify(state.shapes);pushUndo(was);state.shapes.splice(state.sel,1);state.sel=-1;redrawOv();syncBtns();growSync(was)}
  function clearAll(){if(!state||!state.shapes.length)return;const was=JSON.stringify(state.shapes);pushUndo(was);state.shapes=[];state.sel=-1;redrawOv();syncBtns();growSync(was)}
  // Mũi tên tăng trưởng cần chừa khoảng trên chart: vẽ lại ảnh khi số mũi tên tăng trưởng đổi.
  function growSync(was){const has=/"t":"grow"/;if(has.test(was)||has.test(JSON.stringify(state.shapes)))rerender()}
  function syncBtns(){if(!state)return;const u=state.ui;u.bUndo.disabled=!state.undo.length;u.bRedo.disabled=!state.redo.length;u.bDel.disabled=state.sel<0;u.bClr.disabled=!state.shapes.length}
  // In hình vẽ lên bản ảnh gốc → PNG (chỉ khi tải, chép, chia sẻ).
  async function bake(){
    const b=state.base,cv=document.createElement('canvas');cv.width=b.width;cv.height=b.height;const ctx=cv.getContext('2d');ctx.drawImage(b,0,0);
    state.shapes.forEach(sh=>drawShape(ctx,sh,cv.width,cv.height));return toBlob(cv);
  }
  async function showBase(){
    const u=state.ui,blob=await toBlob(state.base);if(state.objUrl)URL.revokeObjectURL(state.objUrl);state.objUrl=URL.createObjectURL(blob);
    await new Promise(ok=>{u.img.onload=ok;u.img.onerror=ok;u.img.src=state.objUrl});
    u.img.style.width='';u.img.style.maxWidth='';u.img.style.maxHeight='';state.fit0=u.img.getBoundingClientRect().width||1;applyZoom();
  }
  function applyZoom(){
    if(!state)return;const u=state.ui,z=state.zoom;
    if(Math.abs(z-1)<.01){u.img.style.width='';u.img.style.maxWidth='';u.img.style.maxHeight=''}
    else{u.img.style.maxWidth='none';u.img.style.maxHeight='none';u.img.style.width=Math.round(state.fit0*z)+'px'}
    u.zoomLbl.textContent=Math.round(z*100)+'%';sizeOv();
  }
  const setZoom=z=>{if(state){state.zoom=Math.min(4,Math.max(.25,Math.round(z*100)/100));applyZoom()}};
  /* ---------- Ghép không chừa viền (04/12/2026, theo Vĩ mô): vẽ lại từng chart đúng khung ô ở độ phân giải cao ---------- */
  const numOf=v=>typeof v==='number'&&Number.isFinite(v)?v:(v&&typeof v==='object'&&typeof v.y==='number'&&Number.isFinite(v.y)?v.y:null);
  const vn=(v,dp)=>v.toLocaleString('vi-VN',{minimumFractionDigits:dp,maximumFractionDigits:dp}),sg=(v,dp=1)=>{const r=+v.toFixed(dp);return r>0?'+':r<0?'−':''};
  function liveCharts(card){return window.Chart&&Chart.getChart?[...card.querySelectorAll('canvas')].map(c=>Chart.getChart(c)).filter(Boolean):[]}
  function mainChart(card){const l=liveCharts(card);return l.find(c=>c.canvas.offsetParent)||l[0]||null}
  // Vị trí từng cột (toạ độ ảnh) + giá trị, để tính mũi tên tăng trưởng.
  function mkGeo(ch,X,Y,zs){
    try{
      if(ch.options.indexAxis==='y')return null;
      const xs=ch.scales.x,lb=ch.data.labels||[];if(!xs||!lb.length)return null;
      const yid=ch.scales.y?'y':Object.keys(ch.scales).find(k=>k!=='x'&&ch.scales[k].axis==='y'),ys=ch.scales[yid];if(!ys)return null;
      const vis=ch.data.datasets.map((d,j)=>({d,j})).filter(o=>ch.isDatasetVisible(o.j)&&(o.d.yAxisID||'y')===yid&&o.d.data&&o.d.data.length);
      if(!vis.length)return null;
      const tot=vis.find(o=>o.d.total),bars=vis.filter(o=>!o.d.total&&(o.d.type||ch.config.type)==='bar'),cand=bars.length?bars:vis.filter(o=>!o.d.total);
      if(!cand.length&&!tot)return null;
      const stacked=!!(ys.options.stacked||((ch.options.scales||{}).x||{}).stacked)&&cand.length>1;
      const n=lb.length,a=Math.max(0,Math.ceil(xs.min??0)),b=Math.min(n-1,Math.floor(xs.max??n-1)),pts=[];
      for(let i=a;i<=b;i++){
        let v=tot?numOf(tot.d.data[i]):null,top=null;
        if(stacked){let sm=0,pos=0,any=false;cand.forEach(o=>{const q=numOf(o.d.data[i]);if(q!=null){any=true;sm+=q;if(q>0)pos+=q}});if(v==null&&any)v=sm;if(any)top=pos}
        else{const qs=cand.map(o=>numOf(o.d.data[i])).filter(q=>q!=null);if(v==null&&cand[0])v=numOf(cand[0].d.data[i]);if(qs.length)top=Math.max(...qs)}
        if(tot&&v!=null)top=Math.max(top??v,v);
        pts.push({i,x:X+xs.getPixelForValue(i)*zs,top:top==null?null:Y+Math.min(ys.getPixelForValue(top),ys.getPixelForValue(0))*zs,v,lab:String(lb[i]).replace(/\*$/,'')});
      }
      const d0=(tot||cand[0]).d,yt=((ys.options.title||{}).text||'')+'';
      const pp=cand.some(o=>o.d.unit==='%')||(tot&&tot.d.unit==='%')||/%/.test(yt);
      const unit=(d0.unit&&d0.unit!=='%'?d0.unit:yt).replace(/\s*đồng\b/i,'').replace(/^\s*\(|\)\s*$/g,'').trim();
      const tf=(((ys.options.ticks||{}).font||{}).size||(Chart.defaults.font||{}).size||12)*zs;
      return {pts,cy:Y,tf,cx0:X,cx1:X+ch.width*zs,top:Y+ch.chartArea.top*zs,pp,unit:/%/.test(unit)||unit.length>24?'':unit,dp:d0.dp};
    }catch(e){return null}
  }
  function shiftGeo(G,dx,dy){if(!G)return null;return Object.assign({},G,{pts:G.pts.map(p=>Object.assign({},p,{x:p.x+dx,top:p.top==null?null:p.top+dy})),cy:G.cy+dy,cx0:G.cx0+dx,cx1:G.cx1+dx,top:G.top+dy})}
  function padSet(ch,add){if(!add)return {none:1};const co=ch.config.options,lo=co.layout=co.layout||{},p0=lo.padding;const b=typeof p0==='number'?{top:p0,right:p0,bottom:p0,left:p0}:Object.assign({},p0||{});lo.padding=Object.assign({},b,{top:(b.top||0)+add});return {p0}}
  function padBack(ch,k){if(!k||k.none)return;const lo=ch.config.options.layout;if(k.p0===undefined)delete lo.padding;else lo.padding=k.p0}
  // Vẽ lại một chart vào canvas riêng đúng cỡ w×h (px ảnh) rồi trả chart về như cũ.
  function snapChart(ch,w,h,zs,it,topPad){
    const old=ch.options.devicePixelRatio,oldA=ch.options.animation,hidden=!ch.canvas.offsetParent,css0=[ch.width,ch.height];
    ch._fsWait=false;ch.stop();
    const undo=applyEd(ch,it),pad0=topPad?padSet(ch,topPad):null,cv=document.createElement('canvas');cv.width=w;cv.height=h;
    let geo=null;
    try{
      ch.options.devicePixelRatio=zs*1.5;ch.options.animation=false;ch.resize(Math.round(w/zs),Math.round(h/zs));ch.update('none');
      cv.getContext('2d').drawImage(ch.canvas,0,0,w,h);geo=mkGeo(ch,0,0,zs);
    }finally{
      padBack(ch,pad0);undo();
      ch.options.devicePixelRatio=old??Chart.defaults.devicePixelRatio;ch.options.animation=oldA;
      ch.stop();if(hidden)ch.resize(css0[0],css0[1]);else ch.resize();ch.update('none');
    }
    return {cv,geo};
  }
  /* ---------- Chỉnh từng chart trong ảnh: khung thời gian (theo nhãn của chart) và Cột / Đường ---------- */
  // Nhãn kỳ → số thực theo năm (để so sánh): năm, quý, tháng, ngày; không đọc được → null.
  function labelKey(l){
    l=String(l).trim().replace(/\*$/,'');let m;const yy=t=>t.length===2?2000+ +t:+t;
    if((m=l.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return +m[1]+(m[2]-1)/12+(m[3]-1)/372;
    if((m=l.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)))return +m[3]+(m[2]-1)/12+(m[1]-1)/372;
    if((m=l.match(/^Q([1-4])\s*[\/\-' ]?\s*(\d{2,4})$/i))||(m=l.match(/^([1-4])Q\s*[\/\-' ]?(\d{2,4})$/i))||(m=l.match(/^Quý\s*([1-4])\s*[\/\-' ]?\s*(\d{2,4})$/i)))return yy(m[2])+(m[1]-1)/4;
    if((m=l.match(/^(?:T|Th\.?\s*|Tháng\s*)(\d{1,2})[\/\-](\d{2}|\d{4})$/i))||(m=l.match(/^(\d{1,2})[\/\-](\d{4})$/)))return yy(m[2])+(m[1]-1)/12;
    if((m=l.match(/^(\d{4})[\/\-](\d{1,2})$/)))return +m[1]+(m[2]-1)/12;
    if((m=l.match(/^(?:FY|Năm\s*)?(\d{4})[A-Za-z]?$/i)))return +m[1];
    return null;
  }
  const RNG=[['cur','Như trên chart'],['1','1 năm gần nhất'],['3','3 năm gần nhất'],['5','5 năm gần nhất'],['10','10 năm gần nhất'],['ytd','Từ đầu năm']];
  const itRng=it=>(it.ed&&it.ed.mode&&it.ed.mode!=='global')?it.ed.mode:state.rng;
  // [i0, i1] cần hiện cho chart này, hoặc null = giữ như trên chart.
  function winFor(it,ch){
    const lb=ch.data.labels||[],n=lb.length;if(n<2||ch.options.indexAxis==='y')return null;
    const m=itRng(it);if(m==='cur')return null;
    if(m==='custom'){const e=it.ed,a=Math.max(0,Math.min(n-1,e.from??0)),b=Math.max(0,Math.min(n-1,e.to??n-1));return a<=b?[a,b]:[b,a]}
    const keys=lb.map(labelKey);if(keys.some(k=>k==null))return null;
    const last=Math.max(...keys),start=m==='ytd'?Math.floor(last):last-(+m)+0.01;
    let i0=keys.findIndex(k=>k>=start);if(i0<0)i0=0;return [i0,n-1];
  }
  // Cột/Đường chỉ đổi được khi mọi chuỗi cùng là cột hoặc cùng là đường (không đụng chart tròn, ngang, hỗn hợp).
  function typeInfo(ch){
    if(!ch||ch.options.indexAxis==='y')return null;const base=ch.config.type;if(base!=='bar'&&base!=='line')return null;
    const ts=new Set(ch.config.data.datasets.map(d=>d.type||base));return ts.size===1&&(ts.has('bar')||ts.has('line'))?[...ts][0]:null;
  }
  const isClear=c=>!c||c==='transparent'||/rgba\([^)]*,\s*0(\.\d+)?\)\s*$/.test(String(c))&&+String(c).match(/,\s*([\d.]+)\)\s*$/)[1]<0.6;
  function applyEd(ch,it){
    const undo=[],win=winFor(it,ch),ty=it.ed&&it.ed.type,cfg=ch.config.options;
    if(win){
      const sc=cfg.scales=cfg.scales||{},x=sc.x=sc.x||{},hadMin='min' in x,hadMax='max' in x,m0=x.min,M0=x.max,n=(ch.data.labels||[]).length,tm=/time/.test((ch.scales.x||{}).type||'');
      if(win[0]<=0&&win[1]>=n-1){delete x.min;delete x.max}else{x.min=tm?+new Date(ch.data.labels[win[0]]):win[0];x.max=tm?+new Date(ch.data.labels[win[1]]):win[1]}
      undo.push(()=>{hadMin?x.min=m0:delete x.min;hadMax?x.max=M0:delete x.max});
    }
    const cur=typeInfo(ch);
    if(ty&&cur&&ty!==cur){
      ch.config.data.datasets.forEach(d=>{
        const o={t:d.type,bc:d.borderColor,bw:d.borderWidth,pr:d.pointRadius,fl:d.fill,bg:d.backgroundColor,hb:'borderColor' in d,hp:'pointRadius' in d,hf:'fill' in d,ht:'type' in d};
        undo.push(()=>{if(o.ht)d.type=o.t;else delete d.type;d.backgroundColor=o.bg;if(o.hb)d.borderColor=o.bc;else delete d.borderColor;d.borderWidth=o.bw;if(o.hp)d.pointRadius=o.pr;else delete d.pointRadius;if(o.hf)d.fill=o.fl;else delete d.fill});
        const pick=c=>Array.isArray(c)?c[0]:c;
        if(ty==='line'){const c=isClear(pick(d.borderColor))?pick(d.backgroundColor):pick(d.borderColor);d.type='line';d.borderColor=c;d.backgroundColor=c;d.borderWidth=Math.max(2.5,+d.borderWidth||0);d.pointRadius=Math.max(2,+d.pointRadius||0);d.fill=false}
        else{const c=isClear(pick(d.backgroundColor))?pick(d.borderColor):d.backgroundColor;d.type='bar';d.backgroundColor=c;d.borderWidth=0;delete d.fill;d.pointRadius=0}
      });
    }
    return ()=>undo.reverse().forEach(f=>f());
  }
  const AUTOC={wide:[1,2,3,2,3,3],tall:[1,1,2,2,2,2]};
  function colsFor(n,ratio){const c=state.cols;return c&&c!=='auto'?Math.max(1,Math.min(+c,n)):AUTOC[ratio][Math.max(0,Math.min(5,n-1))]}
  const hasGrow=()=>state.shapes.some(s=>s.t==='grow');
  function ratio0(){return state&&state.ratio}
  function needSnap(){
    const ch=state.items.filter(i=>i.card);
    return ch.length>1||(ratio0()!=='fit'&&ch.length>0&&ch.every(i=>mainChart(i.card)))||state.items.some(i=>!i.card)||!!state.forceSnap||hasGrow()||state.rng!=='cur'||ch.some(i=>i.ed&&((i.ed.mode&&i.ed.mode!=='global')||i.ed.type));
  }
  /* ---------- Nhận định có định dạng (04/12/2026, theo Vĩ mô): **đậm**, *nghiêng*, __gạch chân__, ==tô màu==, dòng "- " = gạch đầu dòng ---------- */
  const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function runsOf(t){   // tách chuỗi có đánh dấu thành các đoạn {t, b, i, u, c}
    const out=[],stt={b:0,i:0,u:0,c:0};let cur='';
    const push=()=>{if(cur)out.push({t:cur,b:stt.b,i:stt.i,u:stt.u,c:stt.c});cur=''};
    for(let k=0;k<t.length;k++){
      const two=t.substr(k,2);
      if(two==='**'){push();stt.b^=1;k++;continue}
      if(two==='__'){push();stt.u^=1;k++;continue}
      if(two==='=='){push();if(stt.c)stt.c=0;else{const m=t.slice(k+2).match(/^\{([a-z])\}/);stt.c=m?m[1]:'p';if(m)k+=3}k++;continue}
      if(t[k]==='*'){push();stt.i^=1;continue}
      cur+=t[k];
    }
    push();return out;
  }
  const plainTxt=t=>String(t||'').replace(/==\{[a-z]\}|\*\*|__|==|\*/g,'');
  const TC={p:'#861C52',r:'#c0392b',o:'#d4761c',g:'#2e8b57',t:'#1f8a8d',n:'#1D2678'},TCN={p:'Mận',r:'Đỏ',o:'Cam',g:'Xanh lá',t:'Xanh ngọc',n:'Xanh navy'};
  const rgbOf=v=>{v=String(v||'').trim();let m=v.match(/^#([0-9a-f]{6})$/i);if(m)return [0,2,4].map(i=>parseInt(m[1].substr(i,2),16));m=v.match(/^#([0-9a-f]{3})$/i);if(m)return [0,1,2].map(i=>parseInt(m[1][i]+m[1][i],16));m=v.match(/rgba?\(([^)]+)\)/);return m?m[1].split(',').slice(0,3).map(Number):null};
  const colCode=v=>{const c=rgbOf(v);if(!c)return 0;let best=0,bd=Math.hypot(c[0]-48,c[1]-53,c[2]-64);Object.entries(TC).forEach(([k,h])=>{const d0=rgbOf(h),d=Math.hypot(c[0]-d0[0],c[1]-d0[1],c[2]-d0[2]);if(d<bd){bd=d;best=k}});return best};
  // Khung soạn thấy-gì-được-nấy: chuyển qua lại giữa chữ có đánh dấu và HTML.
  function mdHtml(md){
    return String(md||'').split('\n').map(t=>{const t1=t.replace(/^((?:\*\*|__|==(?:\{[a-z]\})?)+)([-•–])\s+/,'$2 $1'),bl=/^[-•–]\s+/.test(t1),tt=bl?t1.replace(/^[-•–]\s+/,''):t1;
      const h=runsOf(tt).map(r=>{let x=esc(r.t);if(r.c)x=`<font color="${TC[r.c]||TC.p}">${x}</font>`;if(r.u)x=`<u>${x}</u>`;if(r.i)x=`<i>${x}</i>`;if(r.b)x=`<b>${x}</b>`;return x}).join('');
      return `<div${bl?' data-li=""':''}>${h||'<br>'}</div>`}).join('');
  }
  function htmlMd(el){
    const L=[];let cur=null,pend=false;
    const nl=li=>{cur={li,runs:[]};L.push(cur);pend=false};
    const walk=(n,s)=>{
      if(n.nodeType===3){if(!n.data)return;if(!cur||pend)nl(false);cur.runs.push({...s,t:n.data.replace(/ /g,' ').replace(/\n/g,' ')});return}
      if(n.nodeType!==1)return;const tg=n.tagName;
      if(tg==='BR'){if(!cur)nl(false);else if(pend)nl(false);pend=true;return}
      const s2={...s},cs=n.style||{};
      if(tg==='B'||tg==='STRONG'||cs.fontWeight==='bold'||+cs.fontWeight>=600)s2.b=1;
      if(tg==='I'||tg==='EM'||cs.fontStyle==='italic')s2.i=1;
      if(tg==='U'||/underline/.test(cs.textDecoration||cs.textDecorationLine||''))s2.u=1;
      const col=n.getAttribute('color')||cs.color;if(col)s2.c=colCode(col);
      if(/^(DIV|P|LI|H\d)$/.test(tg)){nl(n.hasAttribute('data-li')||tg==='LI');[...n.childNodes].forEach(c=>walk(c,s2));cur=null;pend=false;return}
      [...n.childNodes].forEach(c=>walk(c,s2));
    };
    [...el.childNodes].forEach(c=>walk(c,{b:0,i:0,u:0,c:0}));
    const out=L.map(l=>{let o=l.li?'- ':'',z={b:0,i:0,u:0,c:0};
      const step=r=>{if(z.c&&z.c!==r.c){o+='==';z.c=0}if(z.b&&!r.b){o+='**';z.b=0}if(z.u&&!r.u){o+='__';z.u=0}if(z.i&&!r.i){o+='*';z.i=0}
        if(r.b&&!z.b){o+='**';z.b=1}if(r.u&&!z.u){o+='__';z.u=1}if(r.i&&!z.i){o+='*';z.i=1}if(r.c&&!z.c){o+=r.c==='p'?'==':`=={${r.c}}`;z.c=r.c}};
      l.runs.forEach(r=>{step(r);o+=r.t});step({b:0,i:0,u:0,c:0});return o});
    while(out.length&&!out[out.length-1].trim())out.pop();
    return out.join('\n');
  }
  function fmtEd(ed,k,c){   // thanh định dạng: đậm, nghiêng, gạch chân, màu, gạch đầu dòng
    ed.focus();try{document.execCommand('styleWithCSS',false,false)}catch(e){}
    if(k==='li'){
      if(![...ed.childNodes].every(n=>n.nodeType===1&&n.tagName==='DIV')){const md=htmlMd(ed);ed.innerHTML=mdHtml(md)}
      const sel=getSelection(),blk=n=>{while(n&&n.parentNode!==ed)n=n.parentNode;return n};
      const r=sel.rangeCount?sel.getRangeAt(0):null;let a=r&&blk(r.startContainer),b=r&&blk(r.endContainer);if(!a)a=b=ed.lastChild;if(!a)return;
      const list=[];for(let n=a;n;n=n.nextSibling){list.push(n);if(n===b)break}
      const on=!list.every(n=>n.hasAttribute&&n.hasAttribute('data-li'));list.forEach(n=>n.toggleAttribute&&n.toggleAttribute('data-li',on));
    }else if(k==='c')document.execCommand('foreColor',false,c?TC[c]:INK);
    else document.execCommand({b:'bold',i:'italic',u:'underline'}[k]);
    ed.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const fontOf=(r,f)=>`${r.i?'italic ':''}${r.b?700:400} ${f}px ${FONT}`;
  function txtLines(x,text,iw,f){   // dòng đã xuống hàng, mỗi dòng gồm các mảnh chữ có kiểu riêng
    const out=[];
    String(text||'').split('\n').map(t=>t.trim()).filter((t,i,a)=>t||(i&&a[i-1])).forEach(t=>{
      if(!t){out.push({gap:1,segs:[]});return}
      const t1=t.replace(/^((?:\*\*|__|==)+)([-•–])\s+/,'$2 $1'),bl=/^[-•–]\s+/.test(t1),tt=t1.replace(/^([-•–])\s+/,''),ind=bl?f*1.1:0;
      let runs=runsOf(tt);
      {const m=plainTxt(tt).match(/^[^:]{2,40}:/);if(m&&runs[0]&&!runs[0].b&&runs[0].t.startsWith(m[0])){const r0=runs[0];runs=[{...r0,t:m[0],b:1,nv:1},{...r0,t:r0.t.slice(m[0].length)},...runs.slice(1)].filter(r=>r.t)}}   // "Hàm ý:" đầu dòng tự đậm
      const words=[];runs.forEach(r=>r.t.split(/(\s+)/).forEach(w=>{if(w)words.push({...r,t:w,sp:/^\s+$/.test(w)})}));
      let line=[],lw=0,first=true;const flush=last=>{while(line.length&&line[line.length-1].sp){lw-=line[line.length-1].w;line.pop()}out.push({segs:line,w:lw,ind,bl:bl&&first,last});first=false;line=[];lw=0};
      words.forEach(wd=>{x.font=fontOf(wd,f);const ww=x.measureText(wd.t).width;
        if(!wd.sp&&lw+ww>iw-ind&&line.some(s=>!s.sp))flush(false);
        if(wd.sp&&!line.length)return;line.push({...wd,w:ww});lw+=ww});
      flush(true);
    });
    return out;
  }
  const txtN=L=>Math.max(1,L.reduce((a,l)=>a+(l.gap?0.35:1),0));
  function textHeight(tmp,text,w,f){const bar=Math.max(4,f*0.22),pd=f*0.9;return txtN(txtLines(tmp,text,w-bar-2*pd,f))*f*1.42+2*pd}
  function drawTextBlock(ctx,text,X,Y,w,h,f){
    const bar=Math.max(4,f*0.22),pd=f*0.9,iw=w-bar-2*pd;
    ctx.save();ctx.fillStyle='#f3f5fb';ctx.fillRect(X,Y,w,h);ctx.fillStyle=TEAL;ctx.fillRect(X,Y,bar,h);
    if(!String(text||'').trim()){ctx.fillStyle=MUTED;ctx.font=`italic 400 ${f}px ${FONT}`;ctx.textBaseline='top';ctx.fillText('Nhập nhận định ở khung bên phải…',X+bar+pd,Y+pd);ctx.restore();return}
    const lines=txtLines(ctx,text,iw,f);let yy=Y+pd;ctx.textBaseline='top';ctx.textAlign='left';
    lines.forEach(l=>{if(l.gap){yy+=f*0.5;return}const L0=X+bar+pd+l.ind;
      if(l.bl){ctx.fillStyle='#861C52';ctx.beginPath();ctx.arc(L0-f*0.62,yy+f*0.55,f*0.17,0,Math.PI*2);ctx.fill()}
      let xx=L0;
      l.segs.forEach(sg0=>{if(sg0.sp){xx+=sg0.w;return}
        ctx.font=fontOf(sg0,f);ctx.fillStyle=sg0.c?(TC[sg0.c]||TC.p):sg0.nv?NAVY:INK;ctx.fillText(sg0.t,xx,yy);
        if(sg0.u)ctx.fillRect(xx,yy+f*1.02,sg0.w,Math.max(1,f*0.07));
        xx+=sg0.w});
      yy+=f*1.42});
    ctx.restore();
  }
  /* ---------- Mũi tên tăng trưởng (04/12/2026, theo Vĩ mô): kéo từ cột A sang cột B → nhãn % thay đổi / CAGR / YoY ---------- */
  function perOf(l){
    l=String(l).trim().replace(/\*$/,'');let m;const yy=t=>t.length===2?2000+ +t:+t;
    if((m=l.match(/^Q([1-4])\s*[\/\-' ]?\s*(\d{2,4})$/i)))return {k:'q',n:yy(m[2])*4+ +m[1]};
    if((m=l.match(/^([1-4])Q\s*[\/\-' ]?(\d{2,4})$/i)))return {k:'q',n:yy(m[2])*4+ +m[1]};
    if((m=l.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))||(m=l.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))){const d=m[0].includes('-')?new Date(+m[1],+m[2]-1,+m[3]):new Date(+m[3],+m[2]-1,+m[1]);return {k:'d',n:d/864e5}}
    if((m=l.match(/^(?:T|Th\.?\s*)(\d{1,2})[\/\-](\d{2}|\d{4})$/i))||(m=l.match(/^(\d{1,2})[\/\-](\d{4})$/)))return {k:'m',n:yy(m[2])*12+ +m[1]};
    if((m=l.match(/^(\d{4})[\/\-](\d{1,2})$/)))return {k:'m',n:+m[1]*12+ +m[2]};
    if((m=l.match(/^(?:FY|Năm\s*)?(\d{4})[A-Z]?$/i)))return {k:'y',n:+m[1]};
    return null;
  }
  function perTag(a,b){   // YoY chỉ khi đúng cùng kỳ năm trước → năm nay
    const A=perOf(a),B=perOf(b);if(!A||!B||A.k!==B.k)return '';const d=B.n-A.n;
    if(A.k==='q')return d===4?'YoY':d===1?'QoQ':'';
    if(A.k==='m')return d===12?'YoY':d===1?'MoM':'';
    if(A.k==='y')return d===1?'YoY':'';
    return d>=364&&d<=366?'YoY':'';
  }
  function growText(G,A,B,f){
    if(A.v==null||B.v==null)return '';
    const d=B.v-A.v,tag=perTag(A.lab,B.lab),t=tag?' '+tag:'';
    if(G.pp)return `${sg(d)}${vn(Math.abs(d),1)} điểm %${t}`;   // tỷ trọng / tỷ lệ: thay đổi điểm phần trăm
    const ad=Math.abs(d),dp=G.dp!=null?Math.min(2,G.dp):ad>=100?0:ad>=10?1:2;
    const sA=`${sg(d,dp)}${vn(ad,dp)}${G.unit?' '+G.unit:''}`,pc=A.v?d/Math.abs(A.v)*100:null,sP=pc==null?'':`${sg(pc)}${vn(Math.abs(pc),1)}%`;
    if(f==='cagr'){   // tăng trưởng kép bình quân năm: cần kỳ đọc được và hai đầu cùng dương
      const pa=perOf(A.lab),pb=perOf(B.lab),per={q:4,m:12,d:365.25,y:1};
      const yrs=pa&&pb&&pa.k===pb.k?(pb.n-pa.n)/per[pa.k]:null;
      if(yrs&&Math.abs(yrs)>=0.25&&A.v>0&&B.v>0){const c=(Math.pow(B.v/A.v,1/yrs)-1)*100;return `CAGR ${sg(c)}${vn(Math.abs(c),1)}%/năm (${vn(Math.abs(yrs),Math.abs(yrs)%1?1:0)} năm)`}
      return sP?sP+t:sA+t;
    }
    if(f==='abs'||!sP)return sA+t;
    if(f==='pct')return sP+t;
    return `${sA} (${sP}${t})`;
  }
  // Ô chart chứa điểm bắt đầu của mũi tên (toạ độ ảnh gốc).
  function pickCell(ax,ay){
    let best=null,bd=1e9;
    (state.cells||[]).forEach(c=>{if(!c.geo||ax<c.X||ax>c.X+c.w)return;const d=ay<c.Y?c.Y-ay:ay>c.Y+c.h?ay-c.Y-c.h:0;if(d<bd){bd=d;best=c}});
    return best;
  }
  function growPlan(sh,x){
    const BW=state.base.width,BH=state.base.height,ax=sh.x1*BW,ay=sh.y1*BH,bx=sh.x2*BW,cell=pickCell(ax,ay);
    if(!cell)return null;const G=cell.geo;
    const near=xv=>{let b=null;G.pts.forEach(p=>{if(p.v!=null&&p.top!=null&&(!b||Math.abs(p.x-xv)<Math.abs(b.x-xv)))b=p});return b};
    const A=near(ax),B=near(bx);if(!A||!B||A.i===B.i)return null;
    const k=BW/1600,g=9*k,fs=G.tf?Math.max(9*k,G.tf):Math.round(19*k),hd=(9*BW/1000*1.6+10)*1.5,lo=Math.min(A.i,B.i),hi=Math.max(A.i,B.i);
    const minTop=Math.min(...G.pts.filter(p=>p.i>=lo&&p.i<=hi&&p.top!=null).map(p=>p.top));
    const lab=growText(G,A,B,sh.f||'both');
    x.save();x.font=`700 ${fs}px ${FONT}`;const tw=lab?x.measureText(lab).width:0;x.restore();
    const pd=fs*0.35,over=tw+2*pd>Math.abs(B.x-A.x)-4*g;
    let H=over?Math.max(Math.min(G.top+fs*0.6,G.cy+fs*1.8),Math.min(minTop-g*2.2,Math.min(A.top,B.top)-g-hd)):Math.max(Math.min(G.top-fs*0.4,G.cy+fs*0.9),Math.min(minTop-g*2.2-fs*0.75,Math.min(A.top,B.top)-g-hd));
    {const j=state.shapes.indexOf(sh);let lv=0;   // nhiều mũi tên chồng khoảng cột: mũi tên sau nâng lên một bậc
      (j<0?state.shapes:state.shapes.slice(0,j)).forEach(o=>{if(o!==sh&&o.t==='grow'){const c2=pickCell(o.x1*BW,o.y1*BH);if(c2===cell){const P=nearIdx(G,o.x1*BW),Q=nearIdx(G,o.x2*BW);if(P!=null&&Q!=null&&Math.max(Math.min(P,Q),lo)<=Math.min(Math.max(P,Q),hi))lv++}}});
      if(lv)H=Math.max(G.top-fs*3,H-lv*fs*2.1)}
    const L=over?{x:(A.x+B.x)/2-tw/2-pd,y:H-fs-pd*1.6,w:tw+2*pd,h:fs+pd*1.4,over}:{x:(A.x+B.x)/2-tw/2-pd,y:H-fs/2-pd*0.7,w:tw+2*pd,h:fs+pd*1.4};
    L.x=Math.max(G.cx0+2,Math.min(L.x,G.cx1-L.w-2));
    return {x0:A.x,y0:A.top-g,x1:B.x,y1:B.top-g,H,lab,fs,L,cell};
  }
  function nearIdx(G,xv){let b=null;G.pts.forEach(p=>{if(p.v!=null&&p.top!=null&&(!b||Math.abs(p.x-xv)<Math.abs(b.x-xv)))b=p});return b?b.i:null}
  function drawGrow(ctx,sh,W){
    const f=W/state.base.width,P=growPlan(sh,ctx);if(!P)return;
    const BW=state.base.width,lw=Math.max(3,Math.round(BW*0.0022)),hl=lw*4.2;
    ctx.save();ctx.scale(f,f);ctx.strokeStyle=sh.c;ctx.fillStyle=sh.c;ctx.lineWidth=lw;ctx.lineCap='round';ctx.lineJoin='round';
    if(sh.d)ctx.setLineDash([lw*3,lw*2.2]);
    ctx.beginPath();ctx.moveTo(P.x0,P.y0);ctx.lineTo(P.x0,P.H);ctx.lineTo(P.x1,P.H);ctx.lineTo(P.x1,P.y1-hl*0.8);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(P.x1,P.y1);ctx.lineTo(P.x1-hl*0.5,P.y1-hl);ctx.lineTo(P.x1+hl*0.5,P.y1-hl);ctx.closePath();ctx.fill();
    if(P.lab){const L=P.L;if(!L.over){ctx.fillStyle='#fff';ctx.fillRect(L.x,L.y,L.w,L.h)}
      ctx.fillStyle=sh.c==='#FFD45D'?INK:sh.c;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${P.fs}px ${FONT}`;ctx.fillText(P.lab,L.x+L.w/2,L.y+L.h/2+P.fs*0.04)}
    ctx.restore();
  }
  function growBounds(sh,W,ctx){
    const f=W/state.base.width,P=growPlan(sh,ctx);
    if(!P)return [sh.x1*W-6,sh.y1*state.base.height*f-6,12,12];
    const x0=Math.min(P.x0,P.x1,P.L.x),x1=Math.max(P.x0,P.x1,P.L.x+P.L.w),y0=Math.min(P.H,P.L.y),y1=Math.max(P.y0,P.y1);
    return [x0*f,y0*f,(x1-x0)*f,(y1-y0)*f];
  }
  function growCell(idx){
    const BW=state.base?state.base.width:0,BH=state.base?state.base.height:0;if(!BW)return false;
    return state.shapes.some(o=>{if(o.t!=='grow')return false;const c=pickCell(o.x1*BW,o.y1*BH);return c&&c.i===idx});
  }
  // Ghép nhiều chart / khối nhận định trực tiếp trong khung ảnh: mỗi chart vẽ lại đúng ô lưới nên không chừa viền trắng.
  async function composeSnap(ratio,p,opts){
    const R=RATIOS[ratio],W=R.w,H=R.h,fk=ratio==='tall'?1.2:1,K=W/1280,u=K*fk,zs=K*(ratio==='tall'?1.7:1);
    const lg=await loadLogo(),pad=Math.round((state.items.filter(i=>i.card).length===1?24:30)*K),barH=Math.round(5*K),logoH=Math.round(34*K),logoW=lg?Math.round(logoH*lg.width/lg.height):Math.round(logoH*3.4);
    const hdrH=Math.round(logoH+pad*0.9),srcF=Math.round(10.5*u),titleF=Math.round((state.items.filter(i=>i.card).length===1?26:15)*u),noteF=Math.round(12.5*u),msgF=Math.round(24*u),textF=Math.round(15*u);
    const innerW=W-2*pad,gap=Math.round(pad*0.6),cgap=Math.round(pad*0.7);
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d'),tmp=document.createElement('canvas').getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const charts=state.items.filter(i=>i.card),nCh=charts.length;
    // đầu khung: vạch navy, logo, tên dashboard
    ctx.fillStyle=NAVY;ctx.fillRect(0,0,W,barH);const ly=barH+Math.round(pad*0.45);
    if(lg)ctx.drawImage(lg,pad,ly,logoW,logoH);else{ctx.fillStyle=NAVY;ctx.font=`800 ${Math.round(logoH*0.7)}px ${FONT}`;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText('FinSuccess',pad,ly+logoH/2)}
    ctx.save();ctx.fillStyle=MUTED;ctx.font=`600 ${Math.round(17*u)}px ${FONT}`;ctx.textAlign='right';ctx.textBaseline='middle';
    {let nm=(p.ticker?p.ticker+' · ':'')+(p.name||'');while(nm.length>8&&ctx.measureText(nm).width>innerW-logoW-pad)nm=nm.slice(0,-2);ctx.fillText(nm,W-pad,ly+logoH/2)}ctx.restore();
    ctx.fillStyle=LINE;ctx.fillRect(pad,barH+hdrH,innerW,Math.max(2,Math.round(K*1.2)));
    let y=barH+hdrH+Math.round(pad*0.5);
    if(opts.message){tmp.font=`700 ${msgF}px ${FONT}`;const head=wrapLines(tmp,opts.message,innerW,2);ctx.fillStyle=NAVY;ctx.font=`700 ${msgF}px ${FONT}`;ctx.textBaseline='top';ctx.textAlign='left';head.forEach(l=>{ctx.fillText(l,pad,y);y+=msgF*1.3});y+=gap*0.6}
    // chân khung
    const srcs=[...new Set(charts.map(i=>cardSource(i.card).replace(/^\s*Nguồn\s*:\s*/i,'').trim()).filter(Boolean))];
    tmp.font=`500 ${srcF}px ${FONT}`;const srcLines=srcs.length?wrapLines(tmp,'Nguồn: '+srcs.join('; '),innerW*0.64,3):[];
    const footH=Math.round(Math.max(srcLines.length,2)*srcF*1.45+pad*0.8),footTop=H-footH;
    // phân đoạn: chart liền nhau xếp lưới, khối nhận định chiếm cả bề ngang
    const segs=[];let grp=null;
    state.items.forEach((it,idx)=>{if(it.card){if(!grp){grp={type:'grid',cells:[]};segs.push(grp)}grp.cells.push({it,idx})}else{grp=null;segs.push({type:'text',it})}});
    let usedTxt=0,rows=0;const gc=colsFor(nCh,ratio);
    segs.forEach(sg=>{if(sg.type==='text'){sg.h=textHeight(tmp,sg.it.text,innerW,textF);usedTxt+=sg.h}else{sg.rows=Math.ceil(sg.cells.length/Math.min(gc,sg.cells.length));rows+=sg.rows}});
    const nGrid=segs.filter(s=>s.type==='grid').length,avail=footTop-pad*0.45-y-usedTxt-Math.max(0,segs.length-1)*gap-Math.max(0,rows-nGrid)*gap;
    const rowH=rows?Math.max(110*K,avail/rows):0;
    const cells=[];
    window.__fsShot=true;
    try{
      for(const sg of segs){
        if(sg.type==='text'){drawTextBlock(ctx,sg.it.text,pad,y,innerW,sg.h,textF);y+=sg.h+gap;continue}
        const n=sg.cells.length,gcc=Math.min(gc,n);
        for(let r=0;r<sg.rows;r++){
          const inRow=Math.min(gcc,n-r*gcc),cw=(innerW-(inRow-1)*cgap)/inRow;
          for(let k=0;k<inRow;k++){
            const {it,idx}=sg.cells[r*gcc+k],cx=pad+k*(cw+cgap),info=cardInfo(it.card);
            tmp.font=`700 ${titleF}px ${FONT}`;const tl=wrapLines(tmp,(nCh>1?(idx+1)+'. ':'')+info.title,cw,2);
            tmp.font=`italic 500 ${noteF}px ${FONT}`;const nl=it.note?wrapLines(tmp,it.note,cw,2):[];
            const th=tl.length*titleF*1.25+titleF*0.35,nh=nl.length?nl.length*noteF*1.35+noteF*0.4:0,chH=Math.max(60,Math.round(rowH-th-nh));
            ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font=`700 ${titleF}px ${FONT}`;tl.forEach((l,i)=>ctx.fillText(l,cx,y+i*titleF*1.25));
            if(nl.length){ctx.fillStyle=MUTED;ctx.font=`italic 500 ${noteF}px ${FONT}`;nl.forEach((l,i)=>ctx.fillText(l,cx,y+th+i*noteF*1.35))}
            const ch=mainChart(it.card),cw0=Math.round(cw),cy=y+th+nh;
            if(ch){
              const topPad=growCell(idx)?Math.round(chH/zs*0.09):0,s=snapChart(ch,cw0,chH,zs,it,topPad);
              ctx.drawImage(s.cv,cx,cy,cw0,chH);
              {const wm=watermark(lg,Math.round(cw0*0.26),NAVY),pos=emptiest(s.cv,wm.width,wm.height);ctx.save();ctx.globalAlpha=pos.dense?0.18:0.16;ctx.drawImage(wm,cx+pos.x,cy+pos.y);ctx.restore()}
              cells.push({i:idx,X:cx,Y:cy,w:cw0,h:chH,geo:shiftGeo(s.geo,cx,cy)});
            }else{
              // Chart không phải Chart.js (tự vẽ canvas/SVG): chụp thẻ rồi đặt vừa ô, giữ đúng tỷ lệ.
              it.shots=it.shots||{};if(!it.shots.fit)it.shots.fit=trim(await snapshot(it.card,'fit'));
              const sh=it.shots.fit,sc=Math.min(cw0/sh.width,chH/sh.height),dw=sh.width*sc,dh=sh.height*sc;
              ctx.drawImage(sh,cx+(cw0-dw)/2,cy+(chH-dh)/2,dw,dh);cells.push({i:idx,X:cx,Y:cy,w:cw0,h:chH,geo:null});
            }
          }
          y+=rowH+(r<sg.rows-1?gap:0);
        }
        y+=gap;
      }
    }finally{window.__fsShot=false}
    {ctx.fillStyle=LINE;ctx.fillRect(pad,footTop,innerW,Math.max(2,Math.round(K*1.2)));ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=MUTED;ctx.font=`500 ${srcF}px ${FONT}`;
     srcLines.forEach((l,i)=>ctx.fillText(l,pad,footTop+pad*0.3+i*srcF*1.45));
     ctx.textAlign='right';ctx.fillStyle=NAVY;ctx.font=`800 ${Math.round(srcF*1.15)}px ${FONT}`;ctx.fillText('FinSuccess Research',W-pad,footTop+pad*0.3);
     ctx.fillStyle=MUTED;ctx.font=`500 ${Math.round(srcF*0.85)}px ${FONT}`;ctx.fillText('fisc.vn · Tổng hợp có sự hỗ trợ của AI',W-pad,footTop+pad*0.3+srcF*1.45);ctx.restore()}
    state.cells=cells;return cv;
  }
  async function render(){
    const {ratio,p,ui}=state;ui.msg.textContent='';
    if(needSnap()){
      state.base=await composeSnap(ratio,p,{message:state.message});
    }else{
      state.cells=[];const blocks=[];
      for(const it of state.items){
        it.shots=it.shots||{};if(!it.shots[ratio])it.shots[ratio]=trim(await snapshot(it.card,ratio));blocks.push({shot:it.shots[ratio],note:it.note,src:cardSource(it.card)});
      }
      state.base=await compose(blocks,ratio,p,{cols:1,message:state.message});
    }
    await showBase();
    ui.ratio.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ratio===ratio)));
    {const a=document.activeElement;if(!(a&&ui.list.contains(a)&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable)))renderList()} // đang gõ trong danh sách: giữ nguyên ô nhập
    updateCaption();
  }
  let rT=0;const rerender=()=>{clearTimeout(rT);rT=setTimeout(async()=>{if(!state)return;state.ui.busy(true);try{await render()}catch(e){flash('Không tạo được ảnh: '+e.message)}state.ui.busy(false)},350)};
  function chartCards(){return [...document.querySelectorAll('.fs-share-host')].filter(c=>c.offsetParent&&!c.closest('.fs-share-modal'))}
  // Nhận định ngắn tự viết từ số liệu của chart (chỉ mô tả: kỳ gần nhất và so với kỳ trước).
  function autoNote(card){
    try{
      const cv=[...card.querySelectorAll('canvas')][0],ch=cv&&window.Chart&&Chart.getChart(cv);if(!ch)return '';
      const val=v=>typeof v==='number'?v:(v&&typeof v==='object'&&typeof v.y==='number'?v.y:NaN);
      const okDs=ch.data.datasets.filter(d=>Array.isArray(d.data)&&d.data.filter(v=>Number.isFinite(val(v))).length>=2);
      const lastIdx=d=>{for(let i=d.data.length-1;i>=0;i--)if(Number.isFinite(val(d.data[i])))return i;return -1};
      // Ưu tiên chuỗi có số liệu mới nhất (cùng kỳ thì lấy chuỗi đứng sau, thường là năm gần nhất).
      const ds=okDs.reduce((best,d)=>!best||lastIdx(d)>=lastIdx(best)?d:best,null);
      if(!ds)return '';
      const idx=ds.data.map((v,i)=>Number.isFinite(val(v))?i:-1).filter(i=>i>=0),i1=idx[idx.length-1],i0=idx[idx.length-2];
      const lab=i=>{const l=ch.data.labels&&ch.data.labels[i];return l==null?'':String(l)};
      const f=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:Math.abs(n)>=100?0:1});
      const a=val(ds.data[i1]),b=val(ds.data[i0]);let s=`${ds.label?ds.label+' ':''}${lab(i1)}: ${f(a)}`.trim();
      if(b)s+=`, ${a>=b?'tăng':'giảm'} ${f(Math.abs((a-b)/Math.abs(b)*100))}% so với ${lab(i0)}`;
      return s;
    }catch(e){return ''}
  }
  function mkIc(html,lab,fn,dis){const b=el('button','fs-sh-ic');b.type='button';b.innerHTML=html;b.setAttribute('aria-label',lab);b.title=lab;b.disabled=!!dis;b.onclick=fn;return b}
  function renderList(){
    const ui=state.ui;ui.list.replaceChildren();const nCh=state.items.filter(i=>i.card).length;let k=0;
    state.items.forEach((it,i)=>{
      const isC=!!it.card;if(isC)k++;
      const row=el('div','fs-sh-item'),top=el('div','fs-sh-top'),num=el('b','fs-sh-n',isC?String(k):'¶'),t=el('span','fs-sh-t',isC?cardInfo(it.card).title:'Nhận định');t.title=t.textContent;
      const mv=d=>()=>{state.items.splice(i+d,0,state.items.splice(i,1)[0]);rerender();renderList()};
      top.append(num,t,
        mkIc('↑','Đưa lên',mv(-1),i===0),mkIc('↓','Đưa xuống',mv(1),i===state.items.length-1),
        mkIc(ICON.dup,'Nhân đôi',()=>{state.items.splice(i+1,0,isC?{card:it.card,note:it.note,shots:it.shots}:{text:it.text});rerender();renderList()},isC?nCh>=6:state.items.length>=10),
        mkIc('×',isC?'Bỏ chart':'Bỏ nhận định',()=>{state.items.splice(i,1);rerender();renderList()},isC&&nCh<=1));
      row.append(top);
      if(isC){
        const wrap=el('div','fs-sh-noterow'),inp=el('input');inp.placeholder='Nhận định ngắn cho chart này (tuỳ chọn)';inp.value=it.note||'';inp.oninput=()=>{it.note=inp.value;rerender()};
        const pen=el('button','fs-sh-pen');pen.type='button';pen.innerHTML=ICON.pen;pen.title='Tự viết nhận định từ số liệu chart';pen.setAttribute('aria-label','Tự viết nhận định');
        pen.onclick=()=>{const s=autoNote(it.card);if(s){it.note=s;inp.value=s;rerender()}else flash('Chart này chưa tự viết được nhận định.')};
        wrap.append(inp,pen);row.append(wrap);
        const eb=el('button','fs-sh-edbtn',(it.open?'▾ ':'✎ ')+'Chỉnh chart');eb.type='button';eb.setAttribute('aria-expanded',String(!!it.open));eb.onclick=()=>{it.open=!it.open;renderList()};row.append(eb);
        if(it.open)row.append(editPanel(it));
      }else{
        const tb=el('div','fs-sh-ftb'),ed=el('div','fs-sh-rte');ed.contentEditable='true';ed.setAttribute('role','textbox');ed.setAttribute('aria-multiline','true');ed.setAttribute('data-ph','Viết đoạn nhận định, hiện thành một khối chữ trong ảnh');ed.innerHTML=mdHtml(it.text||'');
        const fb=(k,t,lab,cls)=>{const b=el('button',cls||'',t);b.type='button';b.title=lab;b.setAttribute('aria-label',lab);b.dataset.fm=k;tb.append(b);return b};
        fb('b','B','Đậm (Ctrl+B)','fs-b');fb('i','I','Nghiêng (Ctrl+I)','fs-i');fb('u','U','Gạch chân (Ctrl+U)','fs-u');
        const cb0=fb('c','A','Màu chữ','fs-c'),pal=el('span','fs-sh-pal');pal.hidden=true;
        Object.keys(TC).forEach(c=>{const b=el('button');b.type='button';b.dataset.fc=c;b.title=TCN[c];b.style.background=TC[c];pal.append(b)});
        {const b=el('button','fs-pal0','⊘');b.type='button';b.dataset.fc='';b.title='Bỏ màu';pal.append(b)}
        tb.append(pal);fb('li','•','Gạch đầu dòng');
        tb.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});   // giữ nguyên vùng chọn trong ô soạn
        tb.addEventListener('click',e=>{const c=e.target.closest('[data-fc]');if(c){pal.hidden=true;fmtEd(ed,'c',c.dataset.fc);return}const b=e.target.closest('[data-fm]');if(!b)return;if(b.dataset.fm==='c'){pal.hidden=!pal.hidden;return}fmtEd(ed,b.dataset.fm)});
        ed.addEventListener('input',()=>{it.text=htmlMd(ed);rerender()});
        ed.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))});
        ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['b','i','u'].includes(e.key.toLowerCase())){e.preventDefault();fmtEd(ed,e.key.toLowerCase())}});
        row.append(tb,ed);
      }
      ui.list.append(row);
    });
    ui.add.textContent=nCh>=6?'Chọn chart (đã đủ 6)':'+ Thêm chart';ui.addTxt.disabled=state.items.length>=10;
    drawLay();
  }
  // Bảng chỉnh một chart trong ảnh: khung thời gian (theo nhãn của chart) và Cột / Đường.
  function editPanel(it){
    const box=el('div','fs-sh-edit'),ch=mainChart(it.card);
    if(!ch){box.append(el('em','','Chart này không phải Chart.js nên chưa chỉnh được khung thời gian hoặc dạng chart.'));return box}
    const lb=(ch.data.labels||[]).map(String),n=lb.length,pars=n>1&&lb.every(l=>labelKey(l)!=null),isY=ch.options.indexAxis==='y';
    const e=it.ed=it.ed||{},mode=e.mode||'global';
    const mk=(lab,node)=>{const l=el('label','fs-sh-edl',lab);l.append(node);return l};
    const sel=el('select');
    [['global','Theo khung chung'],...RNG.filter(([k])=>k==='cur'||pars),['custom','Tùy chọn từ – đến']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;sel.append(o)});
    sel.value=[...sel.options].some(o=>o.value===mode)?mode:'global';
    if(!isY&&n>1)box.append(mk('Khung thời gian',sel));
    if(!isY&&n>1&&sel.value==='custom'){
      const step=Math.max(1,Math.ceil(n/300)),idx=[];for(let i=0;i<n;i+=step)idx.push(i);if(idx[idx.length-1]!==n-1)idx.push(n-1);
      const mkSel=(cur,fn)=>{const s2=el('select');idx.forEach(i=>{const o=el('option','',lb[i]);o.value=i;s2.append(o)});s2.value=String(idx.reduce((b,i)=>Math.abs(i-cur)<Math.abs(b-cur)?i:b,idx[0]));s2.onchange=()=>{fn(+s2.value);rerender()};return s2};
      const r2=el('div','fs-sh-row2');r2.append(mk('Từ',mkSel(e.from??0,v=>e.from=v)),mk('Đến',mkSel(e.to??n-1,v=>e.to=v)));box.append(r2);
    }
    sel.onchange=()=>{e.mode=sel.value;if(sel.value==='custom'&&e.from==null){e.from=0;e.to=n-1}renderList();rerender()};
    const cur=typeInfo(ch),seg=el('div','fs-sh-seg');
    [[null,'Như chart'],['bar','Cột'],['line','Đường']].forEach(([v,t])=>{const b=el('button','',t);b.type='button';b.disabled=v!==null&&!cur;b.setAttribute('aria-pressed',String((e.type||null)===v));b.onclick=()=>{e.type=v;renderList();rerender()};seg.append(b)});
    box.append(mk('Dạng chart',seg));
    if(!cur)box.append(el('em','','Chart hỗn hợp / chart ngang: giữ nguyên dạng.'));
    if(!pars&&!isY&&n>1)box.append(el('em','','Nhãn của chart không đọc được thành mốc thời gian: chỉ chọn Tùy chọn từ – đến.'));
    return box;
  }
  // Bản thu nhỏ bố cục lưới (theo đúng cách chia ô của ảnh): Tự động hoặc 1..N cột.
  function drawLay(){
    const box=state.ui.layBox,n=state.items.filter(i=>i.card).length;box.parentElement.style.display=n>1?'':'none';if(n<2)return;box.replaceChildren();
    const w=54,h=state.ratio==='tall'?64:32;
    ['auto',...Array.from({length:Math.min(n,6)},(_,i)=>i+1)].forEach(k=>{
      const c=k==='auto'?colsFor(n,state.ratio):k,rows=Math.ceil(n/c),b=el('button','fs-sh-layb');b.type='button';b.title=k==='auto'?'Bố cục tự động':k+' cột';b.setAttribute('aria-pressed',String(state.cols===k));
      let rects='';for(let r=0;r<rows;r++){const inRow=Math.min(c,n-r*c),cw=(w-4-(inRow-1)*2)/inRow,rh=(h-4-(rows-1)*2)/rows;for(let j=0;j<inRow;j++)rects+=`<rect x="${2+j*(cw+2)}" y="${2+r*(rh+2)}" width="${cw}" height="${rh}" rx="1.5" fill="#cfe9ea" stroke="#59C5C8"/>`}
      b.innerHTML=`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="3" fill="#fff" stroke="#c9cfe0"/>${rects}</svg><span>${k==='auto'?'Tự động':k+' cột'}</span>`;
      b.onclick=()=>{if(state.cols===k)return;state.cols=k;drawLay();rerender()};box.append(b);
    });
  }
  /* ---------- Cửa sổ "Chọn chart để ghép": lọc theo tab, tìm theo tên, chip đã chọn, đếm n/6 ---------- */
  const fold=t=>String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d');
  // Đường đi của chart: [tab lớn, tab con…]. Trang có thể khai báo window.FSSHARE={prep(),path(card)} để dựng sẵn tab ẩn và đặt tên đường đi.
  function pathOf(c){
    try{if(window.FSSHARE&&FSSHARE.path){const p=FSSHARE.path(c);if(p&&p.length)return p.filter(Boolean)}}catch(e){}
    const out=[],pane=c.closest('.majorpane[data-tab]');
    if(pane){const k=pane.dataset.tab,b=[...document.querySelectorAll('[data-tab]')].find(x=>x!==pane&&x.dataset.tab===k&&!x.classList.contains('majorpane'));out.push(b?clean(b.textContent).replace(/^\d+[.\s]*/,''):k)}
    const subs=[];
    for(let n=c.parentElement;n&&n!==document.body&&n!==pane;n=n.parentElement){
      const lb=n.getAttribute&&n.getAttribute('aria-labelledby'),t=lb&&document.getElementById(lb);
      if(t&&(n.getAttribute('role')==='tabpanel'||n.classList.contains('pane-subpane')))subs.unshift(clean(t.textContent).replace(/^\d+[.\s]*/,''));
    }
    out.push(...subs);
    return out.length?out:[document.title.split(/\s[·|]\s/)[0].trim()||'Trang'];
  }
  function listPool(){
    try{if(window.FSSHARE&&FSSHARE.prep)FSSHARE.prep()}catch(e){}
    scan();
    const seen=new Set();
    return [...document.querySelectorAll('.fs-share-host')].filter(c=>{
      if(c.closest('.fs-share-modal')||seen.has(c)||!c.querySelector('canvas,svg'))return false;seen.add(c);return true;
    }).map(c=>{const info=cardInfo(c),path=pathOf(c),ch=mainChart(c);
      return {c,title:info.title,top:path[0]||'',g:path.join(' › '),vis:!!c.offsetParent,
        s:fold(info.title+' '+path.join(' ')+' '+(ch?ch.data.datasets.map(d=>d.label||'').join(' '):''))};
    });
  }
  const MAXN=6;
  function openPop(){
    const ui=state.ui,pop=ui.pop;if(!pop.hidden){pop.hidden=true;return}
    const pool=listPool(),pf={g:'',q:'',sel:state.items.filter(i=>i.card).map(i=>i.card)};
    const box=pop.querySelector('.fs-pick-box'),gSel=box.querySelector('.fs-pg'),qIn=box.querySelector('.fs-pq'),chips=box.querySelector('.fs-pick-chips'),list=box.querySelector('.fs-pick-list'),pn=box.querySelector('.fs-pn');
    qIn.value='';
    const tops=[...new Set(pool.map(p=>p.top))];
    gSel.replaceChildren();
    const opt=(v,t,par)=>{const o=el('option','',t);o.value=v;(par||gSel).append(o)};
    opt('',`Mọi tab (${pool.length} chart)`);opt('@vis','Đang xem trên màn hình');
    tops.forEach(t=>{
      const og=el('optgroup');og.label=t;const gs=[...new Set(pool.filter(p=>p.top===t).map(p=>p.g))];
      if(gs.length>1)opt('@'+t,`${t} — tất cả (${pool.filter(p=>p.top===t).length})`,og);
      gs.forEach(g=>opt(g,`${g===t?t:g.slice(t.length+3)} (${pool.filter(p=>p.g===g).length})`,og));gSel.append(og);
    });
    const draw=()=>{
      const vis=pool.filter(p=>(!pf.g||(pf.g==='@vis'?p.vis:pf.g[0]==='@'?p.top===pf.g.slice(1):p.g===pf.g))&&(!pf.q||pf.q.split(/\s+/).every(w=>p.s.includes(w))));
      chips.replaceChildren();
      pf.sel.forEach((c,i)=>{const p=pool.find(x=>x.c===c);if(!p)return;const b=el('button','',`${i+1}. ${p.title.slice(0,40)} ×`);b.type='button';b.onclick=()=>{pf.sel.splice(i,1);draw()};chips.append(b)});
      list.replaceChildren();
      if(!vis.length)list.append(el('li','fs-pick-empty','Không có chart khớp bộ lọc.'));
      vis.forEach(p=>{
        const i=pf.sel.indexOf(p.c),li=el('li'),lb=el('label',i>=0?'on':''),cb=el('input');cb.type='checkbox';cb.checked=i>=0;
        const tx=el('span'),b=el('b','',p.title),sm=el('small','',p.g+(p.vis?'':' · đang ẩn'));tx.append(b,sm);lb.append(cb,tx);if(i>=0)lb.append(el('em','',String(i+1)));li.append(lb);
        cb.onchange=()=>{const k=pf.sel.indexOf(p.c);if(k>=0)pf.sel.splice(k,1);else if(pf.sel.length>=MAXN){cb.checked=false;pn.textContent=`Tối đa ${MAXN} chart`;return}else pf.sel.push(p.c);draw()};
        list.append(li);
      });
      pn.textContent=`Đã chọn ${pf.sel.length}/${MAXN}`;
    };
    gSel.onchange=()=>{pf.g=gSel.value;draw()};qIn.oninput=()=>{pf.q=fold(qIn.value.trim());draw()};
    pop._done=()=>{
      pop.hidden=true;if(!pf.sel.length||!state)return;
      const keep=new Map(state.items.filter(i=>i.card).map(i=>[i.card,i])),txt=state.items.filter(i=>!i.card);
      state.items=[...pf.sel.map(c=>keep.get(c)||{card:c,note:''}),...txt];rerender();renderList();
    };
    const cur=pool.find(p=>p.c===pf.sel[0]);if(cur){pf.g=cur.g;gSel.value=cur.g}
    pop.hidden=false;draw();qIn.focus();
  }
  function captionOf(){
    const p=state.p,url=state.url,charts=state.items.filter(i=>i.card).map(i=>cardInfo(i.card));
    if(charts.length<=1)return caption(p,charts[0]||state.c,url);
    const lines=[(p.ticker?p.ticker+' — ':'')+p.name,''];
    charts.forEach((c,i)=>{lines.push((i+1)+'. '+c.title+(c.period?' (kỳ '+c.period+')':''))});
    lines.push('');if(p.updated)lines.push('Dữ liệu được cập nhật đến '+p.updated);
    const srcs=[...new Set(charts.map(c=>c.source).filter(Boolean))];if(srcs.length)lines.push('Nguồn: '+srcs.join('; '));
    lines.push('Xem đầy đủ: '+url);if(p.ticker)lines.push('$'+p.ticker);return lines.join('\n');
  }
  function updateCaption(){if(state&&!state.capDirty)state.ui.text.value=captionOf()}

  function flash(t){if(state)state.ui.msg.textContent=t}
  async function download(){const blob=await bake(),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=state.file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);flash('Đã tải ảnh.')}
  async function copyImage(){
    try{const blob=await bake();await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);flash('Đã chép ảnh — dán vào bài đăng.')}
    catch(e){flash('Trình duyệt chưa cho chép ảnh. Hãy dùng Tải ảnh.')}
  }
  async function copyCaption(silent){
    const t=state.ui.text.value;
    try{await navigator.clipboard.writeText(t);if(!silent)flash('Đã chép caption.');return true}
    catch(e){state.ui.text.select();try{document.execCommand('copy');if(!silent)flash('Đã chép caption.');return true}catch(_){return false}}
  }
  async function share(){
    const blob=await bake(),file=new File([blob],state.file,{type:'image/png'}),text=state.ui.text.value;
    await copyCaption(true);
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],text,title:state.c.title});flash('Đã mở chia sẻ · caption đã chép sẵn.')}
      catch(e){if(e.name!=='AbortError')flash('Không mở được chia sẻ. Hãy dùng Tải ảnh.')}
    }else{await download();flash('Máy này chưa hỗ trợ chia sẻ trực tiếp: đã tải ảnh và chép caption.')}
  }
  function close(){if(!state)return;state.ui.modal.remove();if(state.objUrl)URL.revokeObjectURL(state.objUrl);document.removeEventListener('keydown',onKey);removeEventListener('resize',onResize);const f=state.focus;state=null;if(f)f.focus()}
  const typing=()=>{const a=document.activeElement;return a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'||a.tagName==='SELECT'||a.isContentEditable)};
  function onKey(e){
    if(e.key==='Escape'){if(state&&!state.ui.pop.hidden){state.ui.pop.hidden=true;return}close();return}
    if(!state||typing())return;
    const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
    if(mod&&k==='c'&&!String(getSelection()||'')){e.preventDefault();copyImage()}
    else if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo()}
    else if(mod&&k==='y'){e.preventDefault();redo()}
    else if(e.key==='Delete'||e.key==='Backspace'){if(state.sel>=0){e.preventDefault();delSel()}}
  }
  let rzT=0;function onResize(){clearTimeout(rzT);rzT=setTimeout(()=>{if(!state)return;const u=state.ui;if(Math.abs(state.zoom-1)<.01){u.img.style.width='';state.fit0=u.img.getBoundingClientRect().width||1}sizeOv()},120)}

  function buildModal(){
    const modal=el('div','fs-share-modal'),box=el('div','fs-share-box');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Chia sẻ ảnh');
    const head=el('div','fs-share-head'),x=el('button','', '×');x.setAttribute('aria-label','Đóng');head.append(el('span','', '⇪ Chia sẻ ảnh'),x);
    const body=el('div','fs-share-body'),left=el('div','fs-share-left');
    // Thanh công cụ: biểu tượng
    const tools=el('div','fs-sh-tools');
    const tb=TOOLS.map(([k,t])=>{const b=el('button');b.type='button';b.dataset.tool=k;b.title=t;b.setAttribute('aria-label',t);b.innerHTML=ICON[k];b.setAttribute('aria-pressed',String(k==='select'));tools.append(b);return b});
    const sep=()=>el('span','fs-sh-sep');tools.append(sep());
    const sw=el('span','fs-sh-sw');sw.style.cssText='border:0;padding:0;margin:0';const cb=COLORS.map((c,i)=>{const b=el('button');b.type='button';b.style.background=c;b.title='Màu '+(i+1);b.setAttribute('aria-label','Màu '+(i+1));b.setAttribute('aria-pressed',String(i===0));sw.append(b);return b});tools.append(sw);
    const growSel=el('select','fs-sh-growf');[['both','Số và %'],['pct','Chỉ %'],['abs','Chỉ số'],['cagr','CAGR']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;growSel.append(o)});growSel.title='Kiểu nhãn mũi tên tăng trưởng';growSel.setAttribute('aria-label','Kiểu nhãn mũi tên tăng trưởng');growSel.hidden=true;tools.append(growSel);
    const bDash=el('button','fs-sh-wide','- - -');bDash.type='button';bDash.title='Nét đứt (áp cho hình đang chọn / hình vẽ tiếp theo)';bDash.setAttribute('aria-label','Nét đứt');bDash.setAttribute('aria-pressed','false');tools.append(bDash,sep());
    const mkT=(ic,lab)=>{const b=el('button');b.type='button';b.innerHTML=ICON[ic];b.title=lab;b.setAttribute('aria-label',lab);return b};
    const bDel=mkT('trash','Xóa hình đang chọn (Delete)'),bUndo=mkT('undo','Hoàn tác (Ctrl+Z)'),bRedo=mkT('redo','Làm lại (Ctrl+Y)'),bClr=mkT('eraser','Xóa toàn bộ hình vẽ');
    const bSide=el('button','fs-sh-sidetog','»');bSide.type='button';bSide.title='Ẩn / hiện cột bên phải';bSide.setAttribute('aria-label','Ẩn hiện cột bên phải');
    tools.append(bDel,bUndo,bRedo,bClr,bSide);
    const prevwrap=el('div','fs-share-prevwrap'),prev=el('div','fs-share-prev'),stage=el('div','fs-sh-stage'),img=el('img'),ov=el('canvas','fs-sh-ov');img.alt='Ảnh xem trước';img.draggable=false;stage.append(img,ov);prev.append(el('span','', 'Đang tạo ảnh…'));
    const zoomBar=el('div','fs-sh-zoom'),zOut=el('button','', '−'),zLbl=el('span','', '100%'),zIn=el('button','', '+'),zFit=el('button');zOut.type=zIn.type=zFit.type='button';zOut.setAttribute('aria-label','Thu nhỏ');zIn.setAttribute('aria-label','Phóng to');zFit.setAttribute('aria-label','Vừa khung');zFit.title='Vừa khung';zFit.innerHTML=ICON.zoom;zFit.firstChild.style.cssText='width:16px;height:16px';
    zoomBar.append(zOut,zLbl,zIn,zFit);prevwrap.append(prev,zoomBar);
    const hint=el('p','fs-sh-hint','Chọn công cụ rồi kéo trên ảnh để vẽ. Công cụ Chọn: bấm vào hình để kéo đi, Delete để xóa. Chữ: bấm T rồi bấm vào vị trí cần ghi.');
    left.append(tools,prevwrap,hint);
    // Cột phải
    const side=el('div','fs-share-side'),rr=el('div','fs-share-ratio');
    const ratio=Object.entries(RATIOS).map(([k,r])=>{const b=el('button');b.type='button';b.dataset.ratio=k;b.append(r.label,el('small','',r.hint));rr.append(b);return b});
    const h2=el('div','fs-sh-h','THÔNG ĐIỆP CHÍNH'),msgIn=el('textarea','fs-sh-msg');msgIn.rows=2;msgIn.placeholder='VD: Lợi suất TPCP tăng ở mọi kỳ hạn, kỳ hạn ngắn tăng mạnh nhất so với đầu năm';
    const hR=el('div','fs-sh-h','KHUNG THỜI GIAN CHUNG'),rngSel=el('select','fs-sh-rng');RNG.forEach(([v,t])=>{const o=el('option','',t);o.value=v;rngSel.append(o)});
    const h1=el('div','fs-sh-h','CHART TRONG ẢNH'),list=el('div','fs-sh-list'),row2=el('div','fs-sh-row2'),pw=el('div','fs-sh-popwrap'),add=el('button','', '+ Thêm chart'),pop=el('div','fs-pick'),addTxt=el('button','fs-sh-addtxt','+ Nhận định');
    add.type=addTxt.type='button';pop.hidden=true;pw.append(add);row2.append(pw,addTxt);
    pop.innerHTML='<div class="fs-pick-box" role="dialog" aria-label="Chọn chart để ghép"><div class="fs-pick-head"><b>Chọn chart để ghép</b><button type="button" class="fs-pick-x" aria-label="Đóng">×</button></div><div class="fs-pick-bar"><select class="fs-pg" aria-label="Lọc theo tab"></select><input class="fs-pq" type="search" placeholder="Tìm theo tên chart…"></div><div class="fs-pick-chips"></div><ul class="fs-pick-list"></ul><div class="fs-pick-foot"><span class="fs-pn">Đã chọn 0/6</span><button type="button" class="fs-pick-ok">Xong</button></div></div>';
    pop.addEventListener('mousedown',e=>{if(e.target===pop)pop.hidden=true});pop.querySelector('.fs-pick-x').onclick=()=>{pop.hidden=true};pop.querySelector('.fs-pick-ok').onclick=()=>{if(pop._done)pop._done()};
    const lw=el('div','fs-sh-lay'),layBox=el('div','fs-sh-layv');lw.append(el('div','fs-sh-h','BỐ CỤC'),layBox);
    const lab=el('label','', 'CAPTION'),text=el('textarea');lab.htmlFor=text.id='fs-share-caption';text.rows=6;
    const acts=el('div','fs-share-acts'),bShare=el('button','primary','⇪ Chia sẻ…'),bDl=el('button','', 'Tải ảnh'),bImg=el('button','', 'Chép ảnh'),bCap=el('button','', 'Chép caption');
    acts.append(bShare,bDl,bImg,bCap);
    const msg=el('div','fs-share-msg');msg.setAttribute('aria-live','polite');
    const foot=el('p','fs-sh-foot','Trên điện thoại, nút Chia sẻ mở thẳng Zalo, Telegram, Facebook, X… Caption được chép sẵn — dán vào bài đăng.');
    side.append(rr,h2,msgIn,hR,rngSel,h1,list,row2,lw,lab,text,acts,msg,foot);
    body.append(left,side);box.append(head,body,pop);modal.append(box);document.body.append(modal);
    const busy=v=>[bShare,bDl,bImg,...ratio].forEach(b=>b.disabled=v);busy(true);
    x.onclick=close;modal.addEventListener('mousedown',e=>{if(e.target===modal)close()});document.addEventListener('keydown',onKey);addEventListener('resize',onResize);
    ratio.forEach(b=>b.onclick=async()=>{if(!state)return;state.ratio=b.dataset.ratio;busy(true);await render();busy(false)});
    bShare.onclick=share;bDl.onclick=download;bImg.onclick=copyImage;bCap.onclick=()=>copyCaption(false);
    add.onclick=()=>state&&openPop();
    addTxt.onclick=()=>{if(state&&state.items.length<10){state.items.push({text:''});renderList();const ta=list.querySelector('.fs-sh-item:last-child .fs-sh-rte');if(ta)ta.focus()}};
    rngSel.onchange=()=>{if(!state)return;state.rng=rngSel.value;renderList();rerender()};
    msgIn.oninput=()=>{state.message=msgIn.value.trim();rerender()};
    text.oninput=()=>{if(state)state.capDirty=true};
    bSide.onclick=()=>{body.classList.toggle('side-off');bSide.textContent=body.classList.contains('side-off')?'«':'»';setTimeout(onResize,60)};
    zOut.onclick=()=>setZoom(state.zoom-.25);zIn.onclick=()=>setZoom(state.zoom+.25);zFit.onclick=()=>setZoom(1);
    prev.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(state.zoom*(e.deltaY<0?1.1:1/1.1))}},{passive:false});
    // Vẽ / chọn
    let tool='select',color=COLORS[0],dash=false,growF='both';
    const growUi=()=>{const sh=state&&state.shapes[state.sel];growSel.hidden=!(tool==='grow'||(sh&&sh.t==='grow'));if(sh&&sh.t==='grow')growSel.value=sh.f||'both';else growSel.value=growF};
    growSel.onchange=()=>{const sh=state&&state.shapes[state.sel];if(sh&&sh.t==='grow'){pushUndo(JSON.stringify(state.shapes));sh.f=growSel.value;redrawOv();syncBtns()}else growF=growSel.value};
    const ui={modal,prev,stage,img,ov,ratio,text,msg,busy,list,add,addTxt,pop,layBox,bUndo,bRedo,bDel,bClr,zoomLbl:zLbl};
    tb.forEach(b=>b.onclick=()=>{tool=b.dataset.tool;tb.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));stage.classList.toggle('drawing',tool!=='select');if(state){state.sel=tool==='select'?state.sel:-1;redrawOv();
      if(tool==='grow'&&!state.cells.length){state.forceSnap=true;flash('Đang chuyển sang vẽ từng chart để đo cột…');rerender()}}growUi()});
    cb.forEach((b,i)=>b.onclick=()=>{color=COLORS[i];cb.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      if(state&&state.sel>=0){pushUndo(JSON.stringify(state.shapes));state.shapes[state.sel].c=color;redrawOv();syncBtns()}});
    bDash.onclick=()=>{dash=!dash;bDash.setAttribute('aria-pressed',String(dash));
      if(state&&state.sel>=0){pushUndo(JSON.stringify(state.shapes));state.shapes[state.sel].d=dash;redrawOv();syncBtns()}};
    bUndo.onclick=undo;bRedo.onclick=redo;bDel.onclick=delSel;bClr.onclick=clearAll;
    const rel=e=>{const r=img.getBoundingClientRect();return {x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}};
    ov.addEventListener('pointerdown',e=>{
      if(!state)return;e.preventDefault();const r=img.getBoundingClientRect(),k=ov.width/r.width,p=rel(e),pre=JSON.stringify(state.shapes);
      if(tool==='select'){
        const g=ov.getContext('2d');let hit=-1;
        for(let i=state.shapes.length-1;i>=0;i--)if(hitTest(state.shapes[i],(e.clientX-r.left)*k,(e.clientY-r.top)*k,ov.width,ov.height,g,10*k)){hit=i;break}
        state.sel=hit;state.drag=hit>=0?{move:true,x:p.x,y:p.y,pre,moved:false}:null;if(hit>=0)ov.setPointerCapture(e.pointerId);redrawOv();syncBtns();growUi();return;
      }
      if(tool==='text'){const f=el('input','fs-sh-txt');f.placeholder='Nhập chữ rồi Enter';const sr=stage.getBoundingClientRect();f.style.left=(e.clientX-sr.left)+'px';f.style.top=(e.clientY-sr.top)+'px';stage.append(f);f.focus();
        let fin=false;const done=ok=>{if(fin)return;fin=true;if(ok&&f.value.trim()&&state){pushUndo(pre);state.shapes.push({t:'text',x1:p.x,y1:p.y,x2:p.x,y2:p.y,c:color,s:f.value.trim()});state.sel=state.shapes.length-1;redrawOv();syncBtns()}f.remove()};
        f.onkeydown=ev=>{if(ev.key==='Enter')done(true);if(ev.key==='Escape'){ev.stopPropagation();done(false)}};f.onblur=()=>done(true);return}
      state.sel=-1;state.drag={t:tool,c:color,d:dash,x1:p.x,y1:p.y,x2:p.x,y2:p.y,pre};if(tool==='grow')state.drag.f=growF;ov.setPointerCapture(e.pointerId);
    });
    ov.addEventListener('pointermove',e=>{
      if(!state||!state.drag)return;const d=state.drag,p=rel(e);
      if(d.move){const s=state.shapes[state.sel],dx=p.x-d.x,dy=p.y-d.y;if(!s)return;s.x1+=dx;s.x2+=dx;s.y1+=dy;s.y2+=dy;d.x=p.x;d.y=p.y;d.moved=true}
      else{d.x2=p.x;d.y2=p.y}
      redrawOv();
    });
    const up=()=>{
      if(!state||!state.drag)return;const d=state.drag;state.drag=null;
      let g=false;
      if(d.move){if(d.moved){pushUndo(d.pre);g=state.shapes[state.sel]&&state.shapes[state.sel].t==='grow'}}
      else if(Math.hypot(d.x2-d.x1,d.y2-d.y1)>0.01){pushUndo(d.pre);const {pre,...sh}=d;state.shapes.push(sh);state.sel=state.shapes.length-1;g=sh.t==='grow'}
      redrawOv();syncBtns();if(g)rerender();
    };
    ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
    x.focus();
    return ui;
  }
  async function open(cards,btn){
    if(state)close();
    cards=[].concat(cards);const card=cards[0],p=pageInfo(),c=cardInfo(card),url=pageUrl(),ui=buildModal();
    state={card,p,c,url,ui,ratio:'wide',items:cards.map(cd=>({card:cd,note:''})),cols:'auto',rng:'cur',cells:[],forceSnap:false,message:'',shapes:[],undo:[],redo:[],sel:-1,drag:null,zoom:1,fit0:1,capDirty:false,file:fileName(p,c),focus:btn};
    try{
      await render();if(!state||state.ui!==ui)return;ui.prev.replaceChildren(ui.stage);ui.busy(false);await showBase();syncBtns();
    }catch(e){ui.prev.replaceChildren(el('span','', 'Không tạo được ảnh: '+e.message))}
  }

  /* ---------- Ghép nhiều chart: đánh dấu rồi tạo một ảnh ---------- */
  const picks=new Set();let bar=null;
  function visPicks(){return chartCards().filter(c=>picks.has(c)).slice(0,6)}
  function syncBar(){
    picks.forEach(c=>{if(!c.isConnected)picks.delete(c)});
    if(!bar){bar=el('div','fs-gbar');bar.hidden=true;const t=el('span','fs-gbar-t'),go=el('button','', 'Tạo ảnh ghép'),no=el('button','ghost','Bỏ chọn');go.type=no.type='button';
      go.onclick=()=>{const v=visPicks();if(v.length)open(v,go)};
      no.onclick=()=>{picks.forEach(c=>setPick(c,false));syncBar()};bar.append(t,go,no);document.body.append(bar)}
    const n=visPicks().length;bar.hidden=n===0;bar.firstChild.textContent=n+' chart đã chọn · tối đa 6';
  }
  function setPick(card,on){
    on?picks.add(card):picks.delete(card);card.classList.toggle('fs-picked',on);
    const b=card.querySelector('.fs-tools [data-act="merge"]');if(b){b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?'Đã ghép':'Ghép'}
  }
  function togglePick(card){
    if(picks.has(card))setPick(card,false);
    else if(picks.size<6)setPick(card,true);
    syncBar();
  }

  /* ---------- Phóng to chart tại chỗ ---------- */
  let zoomed=null;
  function unzoom(){
    if(!zoomed)return;const z=zoomed;zoomed=null;
    z.card.classList.remove('fs-zoomed');z.anc.forEach(n=>n.classList.remove('fs-zoom-anc'));z.boxes.forEach(b=>b.removeAttribute('data-fs-zb'));z.card.style.removeProperty('--fs-zn');
    z.bg.remove();z.x.remove();document.documentElement.classList.remove('fs-zoom-lock');document.removeEventListener('keydown',z.key,true);
    const zb=z.card.querySelector('.fs-tools [data-act="zoom"]');if(zb)zb.setAttribute('aria-pressed','false');
    resizeCharts(z.card);setTimeout(()=>resizeCharts(z.card),120);
  }
  function resizeCharts(card){if(window.Chart&&Chart.getChart)card.querySelectorAll('canvas').forEach(c=>{const ch=Chart.getChart(c);if(ch){ch.stop();ch.resize();ch.update('none')}})}
  function zoomCard(card){
    if(zoomed&&zoomed.card===card)return unzoom();unzoom();
    const bg=el('div','fs-zoom-bg'),x=el('button','fs-zoom-x','×');x.type='button';x.setAttribute('aria-label','Đóng phóng to');
    const anc=[];for(let n=card.parentElement;n&&n!==document.documentElement;n=n.parentElement){n.classList.add('fs-zoom-anc');anc.push(n)}
    const boxes=[...new Set([...card.querySelectorAll('canvas,svg')].filter(n=>!n.closest('.fs-tools,button,.legend,[class*="legend"]')).map(n=>n.parentElement).filter(n=>n&&n!==card&&n.offsetHeight>120))];
    boxes.forEach(b=>b.setAttribute('data-fs-zb','1'));card.style.setProperty('--fs-zn',String(Math.max(1,boxes.length)));
    const key=e=>{if(e.key==='Escape'&&!state){e.stopPropagation();unzoom()}};
    document.addEventListener('keydown',key,true);bg.onclick=x.onclick=unzoom;
    document.body.append(bg,x);card.classList.add('fs-zoomed');document.documentElement.classList.add('fs-zoom-lock');
    const zb=card.querySelector('.fs-tools [data-act="zoom"]');if(zb)zb.setAttribute('aria-pressed','true');
    zoomed={card,anc,boxes,bg,x,key};resizeCharts(card);setTimeout(()=>resizeCharts(card),120);
  }

  // Card chủ yếu là bảng dài (chart chỉ phụ) không gắn nút: ảnh sẽ quá nhỏ để đọc.
  function hasChart(card){return [...card.querySelectorAll('tr')].filter(r=>!r.closest('details')).length<=12&&!!card.querySelector('canvas,svg.chart,[id^="ch"] svg,[id^="ch"] canvas,.chart svg')}
  function mkBtn(act,title,icon,label){const b=el('button');b.type='button';b.dataset.act=act;b.title=title;b.setAttribute('aria-label',title);b.innerHTML=icon+'<span>'+label+'</span>';return b}
  const ro=window.ResizeObserver?new ResizeObserver(es=>es.forEach(e=>{const t=e.target.querySelector(':scope > .fs-tools');if(!t)return;
    const w=e.target.offsetWidth;if(!w)return;t.classList.toggle('compact',w<(t.dataset.full||620));e.target.style.setProperty('--fs-tools-w',(t.offsetWidth+26)+'px')})):null;

  // Xuất CSV (18/12/2026): lấy đúng dữ liệu chart đang vẽ (Chart.js: nhãn + từng chuỗi); không có chart thì lấy bảng trong card.
  // Số giữ nguyên giá trị gốc (dấu chấm thập phân), tệp UTF-8 có BOM để Excel đọc đúng tiếng Việt.
  function csvCell(v){
    if(v==null)return '';
    let s;
    if(typeof v==='number')s=isFinite(v)?String(Math.round(v*1e6)/1e6):'';
    else if(v instanceof Date)s=isNaN(v)?'':v.toISOString().slice(0,10);
    else s=String(Array.isArray(v)?v.join(' '):v).replace(/\s+/g,' ').trim();
    return /[",;\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
  }
  function csvVal(p,h){
    if(p==null)return null;
    if(typeof p==='number')return isFinite(p)?p:null;
    if(Array.isArray(p))return p.length===2?csvCell(p[0])+' – '+csvCell(p[1]):p.join(' ');
    if(typeof p==='object'){const k=h?'x':'y';return p[k]!=null?(Array.isArray(p[k])?p[k].join(' – '):p[k]):(p.v!=null?p.v:(p.value!=null?p.value:null))}
    return p;
  }
  function xKey(p,i,labels){
    if(p&&typeof p==='object'&&!Array.isArray(p)){const x=p.x!=null?p.x:(p.t!=null?p.t:p.date);if(x!=null)return x instanceof Date?x.toISOString().slice(0,10):x}
    return labels[i]!=null?labels[i]:i+1;
  }
  function chartRows(ch){
    const d=ch.data||{},labels=(d.labels||[]).map(l=>Array.isArray(l)?l.join(' '):l);
    const sets=(d.datasets||[]).filter(s=>s&&Array.isArray(s.data)&&s.data.length);
    if(!sets.length)return null;
    const name=(s,i)=>clean(s.label)||(sets.length===1?'Giá trị':'Chuỗi '+(i+1));
    const type=String(ch.config&&ch.config.type||''),h=ch.options&&ch.options.indexAxis==='y';
    const pts=sets.some(s=>s.data.some(p=>p&&typeof p==='object'&&!Array.isArray(p)&&('x' in p||'r' in p)));
    if(type==='scatter'||type==='bubble'||(pts&&sets.some(s=>s.data.some(p=>p&&typeof p==='object'&&'r' in p)))){
      // Điểm rời: mỗi điểm một dòng.
      const rows=[['Chuỗi','Tên điểm','X','Y','Kích thước']];
      sets.forEach((s,i)=>s.data.forEach((p,j)=>{if(!p||typeof p!=='object')return;
        rows.push([name(s,i),p.label||p.name||p.ticker||p.code||labels[j]||'',p.x,p.y,p.r!=null?p.r:(p.size!=null?p.size:'')])}));
      return rows;
    }
    if(type==='pie'||type==='doughnut'||type==='polarArea'){
      const rows=[['Nhãn',...sets.map(name)]];
      labels.forEach((l,i)=>rows.push([l,...sets.map(s=>csvVal(s.data[i]))]));return rows;
    }
    // Chuỗi theo trục: gộp theo nhãn trục (nhãn chung hoặc x của từng điểm).
    const keys=[],at=new Map();
    sets.forEach(s=>s.data.forEach((p,i)=>{const k=String(xKey(p,i,labels));if(!at.has(k)){at.set(k,keys.length);keys.push(k)}}));
    labels.forEach(l=>{const k=String(l);if(!at.has(k)){at.set(k,keys.length);keys.push(k)}});
    const grid=keys.map(k=>[k,...sets.map(()=>null)]);
    sets.forEach((s,c)=>s.data.forEach((p,i)=>{const r=at.get(String(xKey(p,i,labels)));const v=csvVal(p,h);if(v!=null&&grid[r][c+1]==null)grid[r][c+1]=v}));
    const xs=(ch.scales&&(h?ch.scales.y:ch.scales.x))||{},head=clean(xs.options&&xs.options.title&&xs.options.title.display&&xs.options.title.text)||(h?'Danh mục':'Kỳ / nhãn');
    return [[head,...sets.map(name)],...grid.filter(r=>r.slice(1).some(v=>v!=null))];
  }
  function tableRows(t){
    return [...t.rows].filter(r=>!r.closest('details:not([open])')||r.closest('details')===t.closest('details')).map(r=>[...r.cells].map(c=>clean(c.innerText||c.textContent)));
  }
  function csvOf(card){
    // Trang tự vẽ chart (SVG/HTML) có thể gắn card.fsCsv = () => [[tiêu đề cột…], [dòng…]] để trả dữ liệu gốc.
    const own=[card,...card.querySelectorAll('*')].find(n=>typeof n.fsCsv==='function');
    if(own){try{const r=own.fsCsv();if(r&&r.length>1)return [{label:'',rows:r}]}catch(e){}}
    const blocks=[],charts=liveCharts(card);
    charts.forEach((ch,i)=>{const rows=chartRows(ch);if(!rows)return;
      const lab=clean(ch.canvas.getAttribute('aria-label'))||clean(ch.options&&ch.options.plugins&&ch.options.plugins.title&&ch.options.plugins.title.text);
      blocks.push({label:charts.length>1?('Chart '+(i+1)+(lab?': '+lab:'')):'',rows})});
    if(!blocks.length)[...card.querySelectorAll('table')].filter(t=>(t.offsetParent||t.closest('details'))&&!t.closest('.fs-tools')).forEach((t,i,a)=>{const rows=tableRows(t);if(rows.length<2)return;
      const sm=t.closest('details')&&t.closest('details').querySelector('summary');blocks.push({label:sm?clean(sm.textContent):(a.length>1?'Bảng '+(i+1):''),rows})});
    // Chart SVG tự vẽ có <title> cho từng phần tử ("Nhãn: giá trị").
    if(!blocks.length){const ts=[...card.querySelectorAll('svg title')].filter(x=>!x.closest('button,.fs-tools')).map(x=>clean(x.textContent)).filter(Boolean);
      const seen=new Set(),rows=[['Mục','Giá trị']];ts.forEach(t=>{if(seen.has(t))return;seen.add(t);const k=t.indexOf(': ');rows.push(k>0?[t.slice(0,k),t.slice(k+2)]:[t,''])});
      if(rows.length>1)blocks.push({label:'',rows})}
    return blocks;
  }
  function csvToast(text){
    let t=document.querySelector('.fs-csv-toast');
    if(!t){t=el('div','fs-csv-toast');t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:10000;padding:10px 16px;border-radius:10px;background:'+NAVY+';color:#fff;font:600 13px Inter,Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:min(560px,92vw)';document.body.append(t)}
    t.textContent=text;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>{t.hidden=true},3200);
  }
  function downloadCsv(card){
    const blocks=csvOf(card);
    if(!blocks.length){csvToast('Chart này là sơ đồ minh họa, không có bảng số để xuất CSV.');return}
    const p=pageInfo(),c=cardInfo(card);
    if(c.title==='Biểu đồ'){const b=card.querySelector('.vt-head b,b,strong');c.title=clean(b&&b.textContent)||clean((liveCharts(card)[0]||{canvas:card}).canvas.getAttribute('aria-label'))||c.title}
    const src=cardSource(card).replace(/^Nguồn\s*:\s*/i,'')||c.source;
    const now=new Date(),pad=n=>String(n).padStart(2,'0'),stamp=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
    const meta=[['Biểu đồ',c.title],['Dashboard',p.name]];
    if(c.period)meta.push(['Kỳ dữ liệu',c.period]);
    if(src)meta.push(['Nguồn',src]);
    meta.push(['Link',pageUrl()],['Ngày xuất',pad(now.getDate())+'/'+pad(now.getMonth()+1)+'/'+now.getFullYear()],['Ghi chú','Số liệu đúng như chart đang hiển thị (theo kỳ, chuỗi và kiểu xem đang chọn), giữ giá trị gốc (tối đa 6 chữ số thập phân), không làm tròn theo nhãn trên chart.']);
    const lines=meta.map(r=>r.map(csvCell).join(','));
    blocks.forEach(b=>{lines.push('');if(b.label)lines.push(csvCell(b.label));b.rows.forEach(r=>lines.push(r.map(csvCell).join(',')))});
    const blob=new Blob(['\uFEFF'+lines.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
    const a=el('a');a.href=URL.createObjectURL(blob);a.download=fileName(p,c).replace(/\.png$/,'-'+stamp+'.csv');
    document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);
  }
  function scan(root){
    (root||document).querySelectorAll('.card,.viz-block').forEach(card=>{
      if(card.dataset.fsShare||!hasChart(card)||card.closest('.fs-share-modal'))return;
      // Card lồng nhau: gắn nút ở card trong cùng chứa chart.
      if([...card.querySelectorAll('.card,.viz-block')].some(hasChart))return;
      card.dataset.fsShare='1';card.classList.add('fs-share-host');
      const tools=el('div','fs-tools'),bz=mkBtn('zoom','Phóng to chart',ICON.zoom,'Phóng to'),bm=mkBtn('merge','Ghép nhiều chart thành một ảnh',ICON.plus,'Ghép'),bs=mkBtn('share','Chia sẻ ảnh chart — vẽ, ghi chú, chép (Ctrl/⌘+C) hoặc tải PNG',ICON.share,'Chia sẻ ảnh'),bc=mkBtn('csv','Tải dữ liệu chart (CSV, mở bằng Excel)',ICON.csv,'CSV');
      bs.classList.add('fs-share-btn');bm.setAttribute('aria-pressed','false');
      bz.onclick=e=>{e.stopPropagation();zoomCard(card)};
      bc.onclick=e=>{e.stopPropagation();downloadCsv(card)};
      bm.onclick=e=>{e.stopPropagation();togglePick(card)};
      bs.onclick=e=>{e.stopPropagation();const v=visPicks();open(picks.has(card)&&v.length>1?v:[card],bs)};
      tools.append(bz,bm,bc,bs);card.prepend(tools);tools.dataset.full='700';if(ro)ro.observe(card);
    });
  }
  function init(){
    const st=el('style');st.textContent=css;document.head.append(st);
    scan();setTimeout(scan,1500);setTimeout(scan,4000);
    // Tab dựng khi bấm (Tài chính ngành…): quét lại khi DOM đổi
    if(window.MutationObserver){let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(scan,700)}).observe(document.body,{childList:true,subtree:true})}
    document.addEventListener('click',()=>setTimeout(()=>{if(picks.size)syncBar()},400));
  }
  window.FinShareImage={scan,open,csvOf,downloadCsv};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
