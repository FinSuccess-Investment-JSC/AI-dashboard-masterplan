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
.fs-share-host>h3:first-of-type,.fs-share-host>.chart-title:first-of-type{padding-right:var(--fs-tools-w,44px)!important}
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
.fs-share-host.fs-zoomed [data-fs-zb]{height:calc(100vh - 290px)!important;min-height:340px!important;max-height:none!important}
@media(max-width:700px){.fs-share-host.fs-zoomed{inset:52px 6px 6px!important}}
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
.fs-sh-pop{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:8;max-height:280px;overflow:auto;background:#fff;border:1px solid ${LINE};border-radius:10px;box-shadow:0 10px 30px rgba(16,24,64,.22)}
.fs-sh-pop button{display:block;width:100%;text-align:left;padding:9px 12px;border:0;border-bottom:1px solid #eef0f6;background:#fff;font:500 13px Inter,Arial,sans-serif;color:${INK};cursor:pointer}
.fs-sh-pop button:hover{background:#F0F4FF}
.fs-sh-pop em{display:block;padding:10px 12px;font:13px Inter,Arial,sans-serif;color:${MUTED};font-style:normal}
.fs-share-side textarea#fs-share-caption{min-height:130px}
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
    pen:sv('<path d="M4 20l1-5L16 4l4 4L9 19z"/>'),zoom:sv('<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>'),
    share:sv('<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>'),plus:sv('<path d="M12 5v14M5 12h14"/>')
  };
  const TOOLS=[['select','Chọn / di chuyển'],['arrow','Mũi tên'],['line','Đường thẳng'],['hl','Tô sáng'],['rect','Khung'],['ellipse','Khoanh tròn'],['text','Chữ'],['curve','Mũi tên cong']];
  function drawShape(ctx,sh,W,H){
    const x1=sh.x1*W,y1=sh.y1*H,x2=sh.x2*W,y2=sh.y2*H,lw=Math.max(3,Math.round(Math.min(W,H)*0.005));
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
  function undo(){if(!state||!state.undo.length)return;state.redo.push(JSON.stringify(state.shapes));state.shapes=JSON.parse(state.undo.pop());state.sel=-1;redrawOv();syncBtns()}
  function redo(){if(!state||!state.redo.length)return;state.undo.push(JSON.stringify(state.shapes));state.shapes=JSON.parse(state.redo.pop());state.sel=-1;redrawOv();syncBtns()}
  function delSel(){if(!state||state.sel<0)return;pushUndo(JSON.stringify(state.shapes));state.shapes.splice(state.sel,1);state.sel=-1;redrawOv();syncBtns()}
  function clearAll(){if(!state||!state.shapes.length)return;pushUndo(JSON.stringify(state.shapes));state.shapes=[];state.sel=-1;redrawOv();syncBtns()}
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
  async function render(){
    const {ratio,p,ui}=state;ui.msg.textContent='';
    const charts=state.items.filter(i=>i.card),mode=charts.length===1?ratio:'fit',blocks=[];
    for(const it of state.items){
      if(it.card){it.shots=it.shots||{};if(!it.shots[mode])it.shots[mode]=trim(await snapshot(it.card,mode));blocks.push({shot:it.shots[mode],note:it.note,src:cardSource(it.card)})}
      else blocks.push({text:it.text});
    }
    state.base=await compose(blocks,ratio,p,{cols:state.cols,message:state.message});
    await showBase();
    ui.ratio.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ratio===ratio)));
    renderList();updateCaption();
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
      }else{
        const ta=el('textarea');ta.rows=3;ta.placeholder='Viết đoạn nhận định, hiện thành một khối chữ trong ảnh';ta.value=it.text||'';ta.oninput=()=>{it.text=ta.value;rerender()};row.append(ta);
      }
      ui.list.append(row);
    });
    ui.add.disabled=nCh>=6;ui.add.textContent=nCh>=6?'Tối đa 6 chart':'+ Thêm chart';ui.addTxt.disabled=state.items.length>=10;
    ui.layout.parentElement.style.display=nCh>1?'':'none';
  }
  function openPop(){
    const ui=state.ui,pop=ui.pop;if(!pop.hidden){pop.hidden=true;return}
    const used=new Set(state.items.filter(i=>i.card).map(i=>i.card)),avail=chartCards().filter(c=>!used.has(c));pop.replaceChildren();
    if(!avail.length)pop.append(el('em','','Không còn chart nào đang hiện trên trang.'));
    avail.forEach(c=>{const b=el('button','',cardInfo(c).title);b.type='button';b.onclick=()=>{pop.hidden=true;if(state.items.filter(i=>i.card).length<6){state.items.push({card:c,note:''});rerender();renderList()}};pop.append(b)});
    pop.hidden=false;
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
  const typing=()=>{const a=document.activeElement;return a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'||a.isContentEditable)};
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
    const h1=el('div','fs-sh-h','CHART TRONG ẢNH'),list=el('div','fs-sh-list'),row2=el('div','fs-sh-row2'),pw=el('div','fs-sh-popwrap'),add=el('button','', '+ Thêm chart'),pop=el('div','fs-sh-pop'),addTxt=el('button','fs-sh-addtxt','+ Nhận định');
    add.type=addTxt.type='button';pop.hidden=true;pw.append(add,pop);row2.append(pw,addTxt);
    const lw=el('label','fs-sh-lay'),layout=el('select');[['1','Bố cục: 1 cột'],['2','Bố cục: 2 cột']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;layout.append(o)});layout.value='2';lw.append(layout);lw.style.margin='6px 0 0';
    const lab=el('label','', 'CAPTION'),text=el('textarea');lab.htmlFor=text.id='fs-share-caption';text.rows=6;
    const acts=el('div','fs-share-acts'),bShare=el('button','primary','⇪ Chia sẻ…'),bDl=el('button','', 'Tải ảnh'),bImg=el('button','', 'Chép ảnh'),bCap=el('button','', 'Chép caption');
    acts.append(bShare,bDl,bImg,bCap);
    const msg=el('div','fs-share-msg');msg.setAttribute('aria-live','polite');
    const foot=el('p','fs-sh-foot','Trên điện thoại, nút Chia sẻ mở thẳng Zalo, Telegram, Facebook, X… Caption được chép sẵn — dán vào bài đăng.');
    side.append(rr,h2,msgIn,h1,list,row2,lw,lab,text,acts,msg,foot);
    body.append(left,side);box.append(head,body);modal.append(box);document.body.append(modal);
    const busy=v=>[bShare,bDl,bImg,...ratio].forEach(b=>b.disabled=v);busy(true);
    x.onclick=close;modal.addEventListener('mousedown',e=>{if(e.target===modal)close();else if(state&&!pw.contains(e.target))pop.hidden=true});document.addEventListener('keydown',onKey);addEventListener('resize',onResize);
    ratio.forEach(b=>b.onclick=async()=>{if(!state)return;state.ratio=b.dataset.ratio;busy(true);await render();busy(false)});
    bShare.onclick=share;bDl.onclick=download;bImg.onclick=copyImage;bCap.onclick=()=>copyCaption(false);
    add.onclick=()=>state&&openPop();
    addTxt.onclick=()=>{if(state&&state.items.length<10){state.items.push({text:''});renderList();const ta=list.querySelector('.fs-sh-item:last-child textarea');if(ta)ta.focus()}};
    layout.onchange=()=>{state.cols=+layout.value;rerender()};
    msgIn.oninput=()=>{state.message=msgIn.value.trim();rerender()};
    text.oninput=()=>{if(state)state.capDirty=true};
    bSide.onclick=()=>{body.classList.toggle('side-off');bSide.textContent=body.classList.contains('side-off')?'«':'»';setTimeout(onResize,60)};
    zOut.onclick=()=>setZoom(state.zoom-.25);zIn.onclick=()=>setZoom(state.zoom+.25);zFit.onclick=()=>setZoom(1);
    prev.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(state.zoom*(e.deltaY<0?1.1:1/1.1))}},{passive:false});
    // Vẽ / chọn
    let tool='select',color=COLORS[0],dash=false;
    const ui={modal,prev,stage,img,ov,ratio,text,msg,busy,list,add,addTxt,pop,layout,bUndo,bRedo,bDel,bClr,zoomLbl:zLbl};
    tb.forEach(b=>b.onclick=()=>{tool=b.dataset.tool;tb.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));stage.classList.toggle('drawing',tool!=='select');if(state){state.sel=tool==='select'?state.sel:-1;redrawOv()}});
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
        state.sel=hit;state.drag=hit>=0?{move:true,x:p.x,y:p.y,pre,moved:false}:null;if(hit>=0)ov.setPointerCapture(e.pointerId);redrawOv();syncBtns();return;
      }
      if(tool==='text'){const f=el('input','fs-sh-txt');f.placeholder='Nhập chữ rồi Enter';const sr=stage.getBoundingClientRect();f.style.left=(e.clientX-sr.left)+'px';f.style.top=(e.clientY-sr.top)+'px';stage.append(f);f.focus();
        let fin=false;const done=ok=>{if(fin)return;fin=true;if(ok&&f.value.trim()&&state){pushUndo(pre);state.shapes.push({t:'text',x1:p.x,y1:p.y,x2:p.x,y2:p.y,c:color,s:f.value.trim()});state.sel=state.shapes.length-1;redrawOv();syncBtns()}f.remove()};
        f.onkeydown=ev=>{if(ev.key==='Enter')done(true);if(ev.key==='Escape'){ev.stopPropagation();done(false)}};f.onblur=()=>done(true);return}
      state.sel=-1;state.drag={t:tool,c:color,d:dash,x1:p.x,y1:p.y,x2:p.x,y2:p.y,pre};ov.setPointerCapture(e.pointerId);
    });
    ov.addEventListener('pointermove',e=>{
      if(!state||!state.drag)return;const d=state.drag,p=rel(e);
      if(d.move){const s=state.shapes[state.sel],dx=p.x-d.x,dy=p.y-d.y;if(!s)return;s.x1+=dx;s.x2+=dx;s.y1+=dy;s.y2+=dy;d.x=p.x;d.y=p.y;d.moved=true}
      else{d.x2=p.x;d.y2=p.y}
      redrawOv();
    });
    const up=()=>{
      if(!state||!state.drag)return;const d=state.drag;state.drag=null;
      if(d.move){if(d.moved)pushUndo(d.pre)}
      else if(Math.hypot(d.x2-d.x1,d.y2-d.y1)>0.01){pushUndo(d.pre);const {pre,...sh}=d;state.shapes.push(sh);state.sel=state.shapes.length-1}
      redrawOv();syncBtns();
    };
    ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
    x.focus();
    return ui;
  }
  async function open(cards,btn){
    if(state)close();
    cards=[].concat(cards);const card=cards[0],p=pageInfo(),c=cardInfo(card),url=pageUrl(),ui=buildModal();
    state={card,p,c,url,ui,ratio:'wide',items:cards.map(cd=>({card:cd,note:''})),cols:2,message:'',shapes:[],undo:[],redo:[],sel:-1,drag:null,zoom:1,fit0:1,capDirty:false,file:fileName(p,c),focus:btn};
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
    z.card.classList.remove('fs-zoomed');z.anc.forEach(n=>n.classList.remove('fs-zoom-anc'));z.boxes.forEach(b=>b.removeAttribute('data-fs-zb'));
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
    boxes.forEach(b=>b.setAttribute('data-fs-zb','1'));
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
  function scan(root){
    (root||document).querySelectorAll('.card,.viz-block').forEach(card=>{
      if(card.dataset.fsShare||!hasChart(card)||card.closest('.fs-share-modal'))return;
      // Card lồng nhau: gắn nút ở card trong cùng chứa chart.
      if([...card.querySelectorAll('.card,.viz-block')].some(hasChart))return;
      card.dataset.fsShare='1';card.classList.add('fs-share-host');
      const tools=el('div','fs-tools'),bz=mkBtn('zoom','Phóng to chart',ICON.zoom,'Phóng to'),bm=mkBtn('merge','Ghép nhiều chart thành một ảnh',ICON.plus,'Ghép'),bs=mkBtn('share','Chia sẻ ảnh chart — vẽ, ghi chú, chép (Ctrl/⌘+C) hoặc tải PNG',ICON.share,'Chia sẻ ảnh');
      bs.classList.add('fs-share-btn');bm.setAttribute('aria-pressed','false');
      bz.onclick=e=>{e.stopPropagation();zoomCard(card)};
      bm.onclick=e=>{e.stopPropagation();togglePick(card)};
      bs.onclick=e=>{e.stopPropagation();const v=visPicks();open(picks.has(card)&&v.length>1?v:[card],bs)};
      tools.append(bz,bm,bs);card.prepend(tools);tools.dataset.full='620';if(ro)ro.observe(card);
    });
  }
  function init(){
    const st=el('style');st.textContent=css;document.head.append(st);
    scan();setTimeout(scan,1500);setTimeout(scan,4000);
    document.addEventListener('click',()=>setTimeout(()=>{if(picks.size)syncBar()},400));
  }
  window.FinShareImage={scan,open};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
