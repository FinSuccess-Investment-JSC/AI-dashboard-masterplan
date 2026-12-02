/* BĐS KCN · chạy lúc nạp trang (trước research-layout.js và stock-dom.js), 25/11/2026:
   1) Bốn ô số cho "Bản tin dữ liệu" đầu Tổng quan, lấy từ workbook KCN (window.KCN_MARKET, quy tắc window.KcnInsights) và FDI tháng
      (window.REALESTATE_PUBLIC): lấp đầy miền Bắc, miền Nam (C&W), hấp thụ đất cộng dồn (CBRE), FDI chế biến chế tạo cấp mới.
   2) Sơ đồ chuỗi giá trị khu công nghiệp trong thẻ kcn-01, vẽ bằng ValueChain.draw (app/value-chain.js) như trang Điện, Phân bón.
   Thiếu số thì để "—", không ước tính. */
(() => {
'use strict';
if(document.body.dataset.sector!=='industrial')return;
const D=window.KCN_MARKET,K=window.KcnInsights;
const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text)e.textContent=text;return e};
const nf=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
const QL=p=>String(p||'').replace(/^(\d{4})Q([1-4])$/,'Q$2/$1').replace(/^(\d{4})M(\d+)$/,'$2T/$1').replace(/^(\d{4})FY$/,'Năm $1');
const sg=v=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),1);
// Mỗi thẻ ghi kỳ, nguồn và phạm vi ngay trên thẻ: lấp đầy theo C&W, hấp thụ theo CBRE (thị trường cấp 1), FDI theo Cục ĐTNN (toàn quốc).
// Bốn số khác nguồn, khác kỳ: đọc riêng từng thẻ, không so hay cộng giữa các thẻ.
function setKpi(i,label,value,delta,sub,scope){const k=document.querySelectorAll('#pane-mt1 .kpis .kpi')[i];if(!k)return;k.querySelector('.label').textContent=label;k.querySelector('.value').textContent=value;k.querySelector('.delta').textContent=delta||'';k.querySelector('.sub').textContent=sub||'';
 let sc=k.querySelector('.kpi-scope');if(!sc){sc=make('div','kpi-scope');k.append(sc)}sc.textContent=scope||''}
if(D&&K){
 ['North','South'].forEach((r,i)=>{const l=K.latest(D,r,'occ');if(!l)return;const c=K.change(D,r,'occ',K.kOf(K.qk(l.period)-4),l.period);
  setKpi(i,'Lấp đầy đất KCN miền '+(r==='North'?'Bắc':'Nam'),nf(l.occ*100,1)+'%',c&&c.ok?sg(c.abs*100)+' điểm % so cùng kỳ':'',`${QL(l.period)} · Cushman & Wakefield`,`Phạm vi: KCN trong khảo sát C&W miền ${r==='North'?'Bắc':'Nam'}, địa giới sau sáp nhập tỉnh`)});
 const ab=D.absorption.filter(a=>a.region==='Vietnam'&&/M\d+$/.test(a.period)).sort((a,b)=>a.period<b.period?-1:1).at(-1);
 if(ab){const y=/([+-]?\d+)%\s*YoY/.exec(ab.note||'');setKpi(2,'Hấp thụ đất KCN lũy kế',nf(ab.value,0)+' ha',y?sg(+y[1])+'% so cùng kỳ (CBRE công bố)':'',`${QL(ab.period)} (lũy kế) · CBRE`,'Phạm vi: thị trường cấp 1 hai miền theo CBRE; không gồm toàn bộ KCN cả nước')}
}
const mfg=(window.REALESTATE_PUBLIC?.blocks?.macro?.series?.fdi_mfg_ytd?.records)||[];
if(mfg.length){const l=mfg.at(-1),p=mfg.find(r=>r.date===String(+l.date.slice(0,4)-1)+l.date.slice(4));setKpi(3,'FDI đăng ký vào chế biến, chế tạo',nf(l.value/1000,2)+' tỷ USD',p&&p.value?sg((l.value/p.value-1)*100)+'% so cùng kỳ':'',`${+l.date.slice(5,7)}T/${l.date.slice(0,4)} (lũy kế) · Cục Đầu tư nước ngoài`,'Phạm vi: toàn quốc, mọi dự án chế biến chế tạo; không riêng dự án trong KCN')}
{const g=document.querySelector('#pane-mt1 .kpis');if(g&&!g.previousElementSibling?.classList.contains('kpi-note')){const n=make('p','kpi-note','Bốn số từ ba nguồn, khác kỳ và phạm vi: đọc riêng từng thẻ. Số lũy kế khác kỳ chỉ là tín hiệu, không so trực tiếp với nhau.');g.before(n)}}

// ---------- Sơ đồ "Đất, vốn và khách thuê đi qua những ai?" (kcn-01): bỏ 02/12/2026, gộp vào app/kcn-chain.js (thẻ kcn-04). ----------
})();
