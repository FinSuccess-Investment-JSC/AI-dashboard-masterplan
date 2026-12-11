/* Ports & warehousing dashboard: value chain, Cảng / Vận tải biển / Kho bãi panes and every chart
   drawn from window.PORT_PUBLIC (scripts/build_sector_public.py: public commodity series only) and from the dated
   document figures shown in the HTML tables. Also publishes window.PORT_BRIEF for catalyst-board.js.
   Runs before research-layout.js; uses the page's inline chart helpers. */
(() => {
'use strict';
if(document.body.dataset.sector!=='port')return;
const W=window.PORT_PUBLIC||{blocks:{}},B=W.blocks||{};
const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text)e.textContent=text;return e};
const nf=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
const short=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'—';
const mon=d=>'T'+Number(d.slice(5,7))+'/'+d.slice(2,4);
const qtr=d=>'Q'+Math.ceil(Number(d.slice(5,7))/3)+'/'+d.slice(2,4);
const signed=(v,d=1)=>v==null||!Number.isFinite(v)?'—':(v>0?'+':'')+nf(v,d);
const C={navy:'#2938A8',teal:'#59C5C8',plum:'#861C52',gold:'#c29100',grey:'#6b7686',green:'#27af95',red:'#d1583f'};
const macro=B.macro?.series||{},com=B.commodity?.series||{},sec=B.sector_ratio?.by_sector||{};
const checked=B.macro?.captured_at||W.built_at||'';
const SRC={customs:['Hải quan Việt Nam','https://www.customs.gov.vn/'],nso:['Cục Thống kê (NSO)','https://www.nso.gov.vn/'],baltic:['Baltic Exchange','https://www.balticexchange.com/'],drewry:['Drewry WCI','https://www.drewry.co.uk/supply-chain-advisors/supply-chain-expertise/world-container-index-assessed-by-drewry'],wi:['Nguồn công khai',null]};
for(const v of Object.values(macro)){if(/nso\.gov\.vn\/wp-content/.test(v.url||'')&&SRC.nso)SRC.nso=[SRC.nso[0],v.url];if(/customs/.test(v.url||'')&&SRC.customs)SRC.customs=[SRC.customs[0],v.url]}
const S=k=>macro[k]?.records||com[k]?.records||[];
const ym=d=>d.slice(0,7);
const byMonth=rs=>{const m={};rs.forEach(r=>{m[ym(r.date)]=r});return m};
const yoyAt=(rs,r)=>{if(!r)return null;const p=rs.find(x=>x.date.slice(0,7)===String(Number(r.date.slice(0,4))-1)+r.date.slice(4,7));return p&&p.value?(r.value/p.value-1)*100:null};
const ytdYo=rs=>{const l=rs.at(-1);if(!l)return null;const y=l.date.slice(0,4),m=l.date.slice(5,7),sum=yy=>rs.filter(r=>r.date.slice(0,4)===yy&&r.date.slice(5,7)<=m).reduce((a,r)=>a+r.value,0);const p=sum(String(y-1));return p?(sum(y)/p-1)*100:null};

// ---------- 1. Value chain (Tổng quan) ----------
const chain=document.querySelector('[data-block-id="cg-01"]');
if(chain){
 const grid=chain.parentElement;if(grid&&grid.classList.contains('grid')){grid.before(chain);grid.style.gridTemplateColumns='1fr'}
 chain.classList.add('value-chain-card');const heading=chain.querySelector('h3');heading.classList.add('chart-title');
 [...chain.children].filter(e=>e!==heading).forEach(e=>{e.classList.add('conf-note');e.dataset.snapshotAt='09/10/2026'});
 const w=220,h=65;
 const nodes=[
  ['owner',25,40,['Chủ hàng','Hàng XNK, nội địa']],['line',315,40,['Hãng tàu','MSC · CMA CGM · HAH']],['deep',605,40,['Cảng nước sâu (tàu mẹ)','GMD · PHP · SGP']],
  ['feeder',605,165,['Cảng hạ lưu, địa phương','VSC · DVP · CDN · PDN']],['depot',895,165,['Kho bãi, ICD, depot','TCL · STG']],
  ['air',315,165,['Hàng không','SCS · SGN']],['state',315,290,['Nhà nước','Khung giá · quy hoạch']],['inland',895,40,['Vận tải nội địa','Sà lan · bộ · sắt']]
 ];
 const edges=[['owner','line'],['line','deep'],['deep','inland'],['line','feeder'],['feeder','depot'],['owner','air'],['state','deep',true],['state','feeder',true]];
 const byId=Object.fromEntries(nodes.map(n=>[n[0],n]));
 const paths=edges.map(([a,b,dashed])=>{const A=byId[a],Bn=byId[b];let d;
  if(A[2]===Bn[2]){const fw=Bn[1]>A[1];d=`M${A[1]+(fw?w:0)} ${A[2]+h/2} H${Bn[1]+(fw?0:w)}`}
  else if(A[1]===Bn[1]){d=`M${A[1]+w/2} ${A[2]+(Bn[2]>A[2]?h:0)} V${Bn[2]+(Bn[2]>A[2]?0:h)}`}
  else{const fw=Bn[1]>A[1],x1=A[1]+(fw?w:0),y1=A[2]+h/2,x2=Bn[1]+(fw?0:w),y2=Bn[2]+h/2,mid=(x1+x2)/2;d=`M${x1} ${y1} H${mid} V${y2} H${x2}`}
  return `<path d="${d}" class="chain-edge${dashed?' dashed':''}" marker-end="url(#chain-arrow)"/>`}).join('');
 const boxes=nodes.map(([id,x,y,lines])=>`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" class="chain-node"/><text x="${x+w/2}" y="${y+(lines.length===1?37:27)}" text-anchor="middle">${lines.map((t,i)=>`<tspan x="${x+w/2}" dy="${i?21:0}">${t.replace(/&/g,'&amp;')}</tspan>`).join('')}</text></g>`).join('');
 const figure=make('div','value-chain-scroll');figure.tabIndex=0;figure.setAttribute('aria-label','Sơ đồ chuỗi giá trị; có thể cuộn ngang trên màn hình nhỏ');
 figure.innerHTML=`<svg viewBox="0 0 1140 375" role="img" aria-labelledby="chain-title chain-desc"><title id="chain-title">Chuỗi giá trị ngành cảng và kho bãi</title><desc id="chain-desc">Chủ hàng xuất nhập khẩu thuê hãng tàu; hàng container đi qua cảng nước sâu hoặc cảng hạ lưu, rồi vào kho bãi, ICD và vận tải nội địa. Hàng không đi qua nhà ga hàng hóa. Nhà nước đặt khung giá và quy hoạch.</desc><defs><marker id="chain-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>${paths}${boxes}</svg>`;
 heading.after(figure);
 chain.append(make('div','chart-insight','AI · cách đọc chuỗi: cảng thu tiền theo container bốc xếp, nên sản lượng × giá quyết định doanh thu. Hãng tàu chọn cảng nào (tàu mẹ vào Lạch Huyện, Cái Mép hay chỉ feeder vào cảng hạ lưu) quyết định thị phần; Nhà nước đặt khung giá sàn nên giá chỉ tăng theo từng đợt văn bản. HAH ăn cước và giá thuê tàu, không ăn giá bốc xếp; SCS, SGN đi theo sân bay chứ không theo cảng biển.'));
 figure.after(make('div','source-note','Mũi tên liền: dòng hàng · Mũi tên đứt: quản lý, khung giá. Sơ đồ không biểu thị tỷ trọng.'));
}

// ---------- 2. Bức tranh ngành: Cảng / Vận tải biển / Kho bãi ----------
const section=document.querySelector('.majorpane[data-tab="mt2"] .section');
if(section){
 const head=section.querySelector('.sectionhead');
 const children=[...section.children].filter(e=>e!==head),port=make('div','supply-pane'),sea=make('div','supply-pane'),wh=make('div','supply-pane');
 port.id='supply-world';sea.id='supply-vietnam';wh.id='supply-trade';
 let cur=port;children.forEach(e=>{if(e.matches('h3.subhead')){const t=e.textContent.trim();cur=t.startsWith('Vận tải')?sea:t.startsWith('Kho')?wh:port;e.remove();return}cur.append(e)});
 const tabs=make('div','supply-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Mảng');
 const panes=[port,sea,wh],labels=['Cảng','Vận tải biển','Kho bãi'];
 function select(i){panes.forEach((p,j)=>{p.hidden=i!==j;const b=tabs.children[j];b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1})}
 labels.forEach((label,i)=>{const b=make('button','tabbtn',label);b.type='button';b.id='supply-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',panes[i].id);panes[i].setAttribute('role','tabpanel');panes[i].setAttribute('aria-labelledby',b.id);b.addEventListener('click',()=>select(i));b.addEventListener('keydown',e=>{const n=panes.length;let next;if(e.key==='ArrowRight')next=(i+1)%n;else if(e.key==='ArrowLeft')next=(i+n-1)%n;else if(e.key==='Home')next=0;else if(e.key==='End')next=n-1;if(next!==undefined){e.preventDefault();select(next);tabs.children[next].focus()}});tabs.append(b)});
 head.after(tabs,...panes);select(0);
}

// ---------- 3. Charts ----------
function sourceLine(id,parts,period,method,wi=true){
 const host=document.getElementById(id);if(!host)return;const block=host.closest('.card');
 const n=make('div','source-note cadence-note');n.append('Nguồn: ');
 parts.forEach(([name,url],i)=>{if(i)n.append(' · ');if(url){const a=make('a','',name);a.href=url;a.target='_blank';a.rel='noopener';n.append(a)}else n.append(name)});
 n.append(` · Kỳ cuối: ${period}`+(wi?` · Kiểm: ${checked?short(checked.slice(0,4)+'-'+checked.slice(4,6)+'-'+checked.slice(6,8)):'—'}`:''));host.after(n);
 if(method)n.after(make('div','source-note method-note',method));
 if(block&&wi){block.dataset.refreshStatus='loaded';block.dataset.sourceIds='public'}
}
function insight(id,text){const block=document.getElementById(id)?.closest('.card');if(!block)return;const n=make('div','chart-insight');n.dataset.inputOwner='ai';n.innerHTML='<b>Cách hiểu trong bối cảnh ngành · AI:</b> ';n.append(text);block.append(n)}
function legend(id,items){const host=document.getElementById(id);if(!host)return;const l=make('div','legend');items.forEach(([n,c])=>{const s=make('span','li'),d=make('span','dot');d.style.background=c;s.append(d,n);l.append(s)});host.after(l)}
function kpi(spark,value,sub,delta,series,color=C.navy){const sp=document.getElementById(spark),card=sp?.closest('.kpi');if(!card)return;const ve=card.querySelector('.value'),seg=String(sub??'').split(' · '),hasU=value!=='—'&&seg.length>1&&/^(nghìn|triệu|tỷ|USD|CNY|VND|US cent|điểm|lượt)/.test(seg[0]);ve.textContent=value;if(hasU){const u=document.createElement('span');u.className='unit';u.style.cssText='font-size:12px;font-weight:600;color:var(--muted,#6b7a90);margin-left:6px;letter-spacing:0';u.textContent=seg[0];ve.append(u)}card.querySelector('.sub').textContent=hasU?seg.slice(1).join(' · '):sub;card.querySelector('.delta').textContent=delta;sp.replaceChildren();const sv=(series||[]).filter(Number.isFinite);if(sv.length>1)sparkline(spark,sv,color)}
function ctBar(id,model){const host=document.getElementById(id);if(!host)return;if(window.ChartTypes)return ChartTypes.mount(host,{...model,native:'bar'},()=>{host.innerHTML=ChartTypes.render(model,'bar')});barLineChart(id,{...model,height:260})}
function stack(id,model){const host=document.getElementById(id);if(!host)return;if(window.ChartTypes)return ChartTypes.mount(host,{...model,native:'stack',stackable:true},()=>{host.innerHTML=ChartTypes.render(model,'stack')});barLineChart(id,{...model,height:260,rotateLabels:true})}

// XNK theo tháng (cầu của hàng container)
const ex=S('exports'),im=S('imports');
// Lũy kế XNK cùng kỳ: chỉ cộng tháng có đủ xuất và nhập ở cả hai năm (thiếu một vế thì bỏ cả tháng, không nội suy)
const pairedYtd=()=>{const l=ex.at(-1);if(!l)return null;const y=+l.date.slice(0,4),mL=+l.date.slice(5,7),em=byMonth(ex),nm=byMonth(im);let cur=0,prev=0,n=0;for(let m=1;m<=mL;m++){const k=y+'-'+String(m).padStart(2,'0'),kp=(y-1)+k.slice(4),a=em[k],b=nm[k],c=em[kp],d=nm[kp];if(a&&b&&c&&d){cur+=a.value+b.value;prev+=c.value+d.value;n++}}return prev?{pct:(cur/prev-1)*100,n,mL}:null};
// Hàng qua cảng cả nước (Cục Hàng hải, % so cùng kỳ). Hàng hóa 9T, 11T gồm cảng thủy nội địa nên chỉ ghi ở bảng, không vẽ cạnh 2025, 5T.
const THR=[{p:'2025',cargo:12,cont:11},{p:'5T/2026',cargo:15,cont:14},{p:'9T/2026',cargo:null,cont:9},{p:'11T/2026',cargo:null,cont:8}];
if(ex.length&&document.getElementById('chTrade')){
 const imm=byMonth(im),rs=ex.slice(-36);
 stack('chTrade',{categories:rs.map(r=>mon(r.date)),series:[{name:'Xuất khẩu',color:C.navy,values:rs.map(r=>r.value/1000)},{name:'Nhập khẩu',color:C.teal,values:rs.map(r=>imm[ym(r.date)]?imm[ym(r.date)].value/1000:null)}],unit:'tỷ USD',digits:1,aria:'Xuất nhập khẩu hàng hóa theo tháng'});
 legend('chTrade',[['Xuất khẩu',C.navy],['Nhập khẩu',C.teal]]);
 fillTable('tbl-trade',['Tháng','Xuất khẩu','Nhập khẩu','Tổng XNK','Tổng so cùng kỳ'],ex.slice().reverse().map(r=>{const i=imm[ym(r.date)]?.value,tot=i!=null?r.value+i:null,pr=ex.find(x=>x.date.slice(0,7)===String(Number(r.date.slice(0,4))-1)+r.date.slice(4,7)),pi=pr?imm[ym(pr.date)]?.value:null;return [mon(r.date),nf(r.value/1000,2),nf(i/1000,2),nf(tot/1000,2),pr&&pi!=null&&tot!=null?signed((tot/(pr.value+pi)-1)*100,1)+'%':'—']}));
 sourceLine('chTrade',[SRC.customs],mon(ex.at(-1).date),'Xuất khẩu và nhập khẩu hàng hóa, triệu USD đổi sang tỷ USD. Giá trị USD, không phải sản lượng container: giá hàng tăng (điện tử) làm kim ngạch tăng nhanh hơn TEU.');
 {const yt=pairedYtd(),tc=THR.at(-1);insight('chTrade',yt?('Kim ngạch XNK lũy kế '+yt.n+' tháng đủ số liệu '+signed(yt.pct,1)+'% (USD) so với container cả nước '+tc.p+' '+signed(tc.cont,0)+'% (Cục Hàng hải): kim ngạch '+(yt.pct>tc.cont?'tăng nhanh hơn':'tăng chậm hơn')+' TEU, nên không suy thẳng sản lượng TEU từ USD.'):'Kim ngạch tính bằng USD, không suy thẳng sản lượng TEU.')}
}
// Hàng qua cảng toàn quốc (tài liệu)
if(document.getElementById('chThroughput')){
 ctBar('chThroughput',{categories:THR.map(r=>r.p),series:[{name:'Hàng hóa (tấn)',color:C.navy,values:THR.map(r=>r.cargo)},{name:'Container (TEU)',color:C.teal,values:THR.map(r=>r.cont)}],unit:'%',digits:0,aria:'Tăng trưởng hàng qua cảng'});
 legend('chThroughput',[['Hàng hóa (tấn)',C.navy],['Container (TEU)',C.teal]]);
 fillTable('tbl-throughput',['Kỳ','Hàng hóa','Container','Hàng hóa YoY','Container YoY'],[['11T/2026','>1.140 triệu tấn (gồm cảng thủy nội địa)','34,03 triệu TEU','+15%','+8%'],['9T/2026','944,2 triệu tấn (gồm cảng thủy nội địa)','27,5 triệu TEU','+18%','+9%'],['5T/2026','>546 triệu tấn','>15 triệu TEU','+15%','+14%'],['2025','~1.170 triệu tấn','34,36 triệu TEU','+12%','+11%']]);
 sourceLine('chThroughput',[['Cục Hàng hải và Đường thủy 2025','https://vmrcc.gov.vn/tin-tuc/cuc-hang-hai-va-duong-thuy-viet-nam-to-chuc-hoi-nghi-tong-ket-cong-tac-nam-2025-va-trien-khai-ke-hoach-nam-2026-1907.html'],['Báo Chính phủ 5T/2026','https://baochinhphu.vn/giam-thu-tuc-hanh-chinh-hang-hoa-qua-cang-bien-tang-manh-102260528153427691.htm'],['Báo Xây dựng 9T/2026','https://baoxaydung.vn/hang-hoa-qua-cang-tang-manh-hang-noi-dia-but-toc-hon-28-192260929144217182.htm'],['Báo Xây dựng 11T/2026','https://baoxaydung.vn/hang-qua-cang-vuot-114-ty-tan-tang-truong-hai-con-so-192261126221424241.htm']],'11T/2026','Các mốc công bố, % so cùng kỳ theo nguồn. Hàng hóa 9T, 11T gồm cảng thủy nội địa nên chỉ ở bảng, không vẽ cạnh 2025 và 5T.',false);
 insight('chThroughput','Container cả nước giảm tốc: '+THR.filter(r=>r.p.includes('T/')).map(r=>signed(r.cont,0)+'% ('+r.p.replace('/2026','')+')').join(', ')+', so với '+signed(THR[0].cont,0)+'% năm 2025. Tăng trưởng dồn về cảng nước sâu (VPA T10/2026: Cái Mép – Thị Vải và Lạch Huyện ~40% sản lượng, ~3/4 mức tăng), nên cảng hạ lưu chịu áp lực dù cả nước vẫn tăng.');
}
// Cước container Drewry
// Drewry WCI: weekly snapshots from scripts/fetch_drewry_wci.py (B.wci); fallback = last hand-checked week
const WCI_SNAP=!B.wci?.weeks,WW=B.wci?.weeks||{'2026-08-20':{composite:4526},'2026-10-08':{composite:4351},'2026-10-15':{composite:4485,new_york:10075,los_angeles:7884,genoa:3945,rotterdam:3522}};
const wDays=Object.keys(WW).sort(),wLast=wDays.at(-1),wL=WW[wLast],wPrev=WW[wDays.at(-2)],wDm=d=>d.slice(8,10)+'/'+d.slice(5,7),wDmy=d=>wDm(d)+'/'+d.slice(0,4);
const wPct=wPrev?.composite?Math.round((wL.composite/wPrev.composite-1)*100):null;
const wci=[['Thượng Hải – New York',wL.new_york],['Thượng Hải – Los Angeles',wL.los_angeles],['Thượng Hải – Genoa',wL.genoa],['Thượng Hải – Rotterdam',wL.rotterdam],['WCI tổng hợp',wL.composite]].filter(r=>r[1]);
{const k=[...document.querySelectorAll('.kpi')].find(x=>/Drewry WCI/.test(x.querySelector('.label')?.textContent||''));if(k){k.querySelector('.value').textContent=nf(wL.composite,0);k.querySelector('.delta').textContent=wPct==null?'':(wPct>0?'+':wPct<0?'−':'±')+Math.abs(wPct)+'% so tuần trước';k.querySelector('.sub').textContent='USD/FEU · '+wDmy(wLast)+(WCI_SNAP?' · ảnh chụp, chưa có feed':'')}}
if(document.getElementById('chWci')){
 hbarCompare('chWci',{items:wci.map(([l,v],i)=>({label:l.replace('Thượng Hải – ','TH – '),value:v,color:i===4?C.navy:C.teal})),unit:'USD/FEU',digits:0,labelW:150,ariaLabel:'Drewry WCI theo tuyến'});
 fillTable('tbl-wci',['Tuyến','USD/FEU · '+wDmy(wLast)],wci.map(([l,v])=>[l,nf(v,0)]));
 sourceLine('chWci',[SRC.drewry],wDmy(wLast),'Giá giao ngay container 40 feet, công bố thứ Năm hằng tuần.',false);
 insight('chWci','Tuyến xuyên Thái Bình Dương đắt gấp 2–3 lần tuyến Á – Âu: hàng Việt Nam đi Mỹ là phần sinh lãi của hãng tàu nên hãng ưu tiên giữ tuyến tàu mẹ vào Cái Mép. Với HAH (nội Á) chỉ số này là chỉ báo gián tiếp; cước nội Á không có trong WCI.');
}
const wk=wDays.map(d=>[wDm(d),WW[d].composite]);
if(document.getElementById('chWciWeeks')){
 barLineChart('chWciWeeks',{categories:wk.map(r=>r[0]),series:[{name:'WCI tổng hợp',color:C.navy,kind:'line',values:wk.map(r=>r[1])}],unit:'USD/FEU',digits:0,height:260,zeroBase:false,rotateLabels:false});
 fillTable('tbl-wci-weeks',['Tuần (2026)','USD/FEU'],wk.slice().reverse().map(r=>[r[0],nf(r[1],0)]));
 sourceLine('chWciWeeks',[SRC.drewry,['Hellenic Shipping News 20/08','https://www.hellenicshippingnews.com/?p=1144957']],wDmy(wLast),'Chỉ các tuần đã mở được trang gốc; không nối các tuần thiếu.',false);
 if(wLast==='2026-10-15')insight('chWciWeeks','WCI tổng hợp 15/10 tăng 3% so 08/10, vẫn thấp hơn 20/08 khoảng 1%; Á – Âu tăng lại 6–7% sau 13 tuần giảm liền (hậu Tuần lễ Vàng). Hãng tàu đẩy giá FAK Á – Âu 4.500–4.800 USD/FEU từ 19/10 nhưng chưa chắc giữ được vì tàu tăng; rủi ro giảm nếu tàu quay lại Suez nhanh. Cước giảm ảnh hưởng HAH trước, cảng sau, vì cảng thu theo container chứ không theo cước.');
 else{const lanes=[['Á – Âu',(wL.rotterdam&&wPrev?.rotterdam)?Math.round((wL.rotterdam/wPrev.rotterdam-1)*100):null],['xuyên Thái Bình Dương',(wL.los_angeles&&wPrev?.los_angeles)?Math.round((wL.los_angeles/wPrev.los_angeles-1)*100):null]].filter(r=>r[1]!=null);insight('chWciWeeks','WCI tổng hợp '+wDm(wLast)+' '+(wPct>0?'+':'')+wPct+'% so tuần trước'+(lanes.length?' ('+lanes.map(([n,v])=>n+' '+(v>0?'+':'')+v+'%').join(', ')+')':'')+'. Cước giảm ảnh hưởng HAH trước, cảng sau, vì cảng thu theo container chứ không theo cước.')}
}
// Khung giá bốc dỡ
if(document.getElementById('chTariff')){
 ctBar('chTariff',{categories:["Cont 20' · sàn","Cont 20' · trần","Cont 40' · sàn","Cont 40' · trần"],series:[{name:'TT 39/2023 (2024)',color:C.teal,values:[57,66,85,97]},{name:'Sửa QĐ 810 (02/2026)',color:C.navy,values:[63,73,94,107]}],unit:'USD',digits:0,aria:'Khung giá bốc dỡ container'});
 legend('chTariff',[['TT 39/2023 · từ 15/02/2024',C.teal],['Sửa QĐ 810 · từ 01/02/2026',C.navy]]);
 insight('chTariff','Hai lần tăng liên tiếp (~10% mỗi lần) nâng sàn giá tàu mẹ khoảng 21% so với 2023. Cảng nước sâu thường thu sát sàn vì cạnh tranh giành hãng tàu, nên mức sàn gần như là giá thực thu: đây là nguồn tăng doanh thu/TEU trực tiếp cho GMD (Gemalink), PHP (Lạch Huyện), SGP (liên doanh Cái Mép).');
}
// Chỉ số giá dịch vụ (quý)
const ph=S('ppi_handling'),pw=S('ppi_warehouse'),ps=S('ppi_sea');
if(ph.length&&document.getElementById('chPpi')){
 const wm=byMonth(pw),sm=byMonth(ps),rs=ph.slice(-16);
 barLineChart('chPpi',{categories:rs.map(r=>qtr(r.date)),series:[{name:'Bốc xếp',color:C.navy,kind:'line',values:rs.map(r=>r.value)},{name:'Kho bãi, hỗ trợ vận tải',color:C.teal,kind:'line',values:rs.map(r=>wm[ym(r.date)]?.value??null)},{name:'Vận tải ven biển, viễn dương',color:C.plum,kind:'line',values:rs.map(r=>sm[ym(r.date)]?.value??null)}],unit:'%',digits:1,height:260,zeroBase:false,rotateLabels:false});
 legend('chPpi',[['Bốc xếp',C.navy],['Kho bãi, hỗ trợ vận tải',C.teal],['Vận tải ven biển, viễn dương',C.plum]]);
 fillTable('tbl-ppi',['Quý','Bốc xếp','Kho bãi','Vận tải biển'],ph.slice().reverse().map(r=>[qtr(r.date),nf(r.value,2),nf(wm[ym(r.date)]?.value,2),nf(sm[ym(r.date)]?.value,2)]));
 sourceLine('chPpi',[SRC.nso],qtr(ph.at(-1).date),'Chỉ số giá sản xuất dịch vụ so cùng kỳ: bốc xếp hàng hóa, kho bãi và hỗ trợ vận tải, vận tải ven biển và viễn dương.');
 insight('chPpi','Giá bốc xếp toàn quốc tăng 3–4% YoY từ Q2/2026, thấp hơn mức +10% của khung giá tàu mẹ vì chỉ số tính cả cảng hạ lưu, hàng rời, nơi giá không tăng. Giá vận tải biển tăng 12% cho thấy cước, thuê tàu đang cao: thuận cho HAH, nhưng là chi phí cho chủ hàng.');
}
// Cạnh tranh Cái Mép
const cm=[['Gemalink (GMD)',523,17],['CMIT (SGP liên doanh)',371,14],['SSIT (SGP liên doanh)',269,47],['Bến khác (TCIT, TCTT…)',777,null]];
if(document.getElementById('chCaiMep')){
 hbarCompare('chCaiMep',{items:cm.map(([l,v],i)=>({label:l,value:v,color:[C.navy,C.teal,C.plum,C.grey][i]})),unit:'nghìn TEU',digits:0,labelW:170,ariaLabel:'Sản lượng các bến Cái Mép Q1/2026'});
 fillTable('tbl-caimep',['Bến','Nghìn TEU','So cùng kỳ','Tỷ trọng cụm'],cm.map(([l,v,g])=>[l,nf(v,0),g==null?'—':'+'+g+'%',nf(v/1940*100,0)+'%']));
 sourceLine('chCaiMep',[['SGGP · Đầu tư Tài chính','https://dttc.sggp.org.vn/cum-cang-cai-mep-thi-vai-don-nhan-gan-2-trieu-teu-sau-3-thang-post133521.html']],'Q1/2026','Tỷ trọng = sản lượng bến / tổng cụm 1,94 triệu TEU, tính từ hai số trong cùng bài.',false);
 insight('chCaiMep','Gemalink giữ khoảng 27% cụm; nhịp Q1 (523 nghìn TEU, quy năm ~2,1 triệu) đã vượt công suất thiết kế giai đoạn 1, nên Gemalink 2 (Q4/2027) là điều kiện để GMD tăng tiếp. SSIT tăng 47% vì nhận thêm tuyến mới: hãng tàu đang chia hàng cho nhiều bến, giới hạn khả năng tăng giá của từng bến.');
}
// Vận chuyển đường biển
const sea=S('sea_freight'),ov=S('overseas_freight');
if(sea.length&&document.getElementById('chSea')){
 const om=byMonth(ov),rs=sea.slice(-36);
 barLineChart('chSea',{categories:rs.map(r=>mon(r.date)),series:[{name:'Đường biển',color:C.navy,values:rs.map(r=>r.value/1000)},{name:'Vận chuyển hàng hóa ngoài nước (NSO)',color:C.plum,kind:'line',values:rs.map(r=>om[ym(r.date)]?om[ym(r.date)].value/1000:null)}],unit:'triệu tấn',digits:1,height:260,rotateLabels:true});
 legend('chSea',[['Đường biển',C.navy],['Ngoài nước (NSO)',C.plum]]);
 fillTable('tbl-sea',['Tháng','Đường biển (triệu tấn)','So cùng kỳ','Ngoài nước (triệu tấn)'],sea.slice().reverse().map(r=>[mon(r.date),nf(r.value/1000,2),signed(yoyAt(sea,r),1)+'%',nf((om[ym(r.date)]?.value??NaN)/1000,2)]));
 sourceLine('chSea',[SRC.nso],mon(sea.at(-1).date),'Khối lượng hàng hóa do doanh nghiệp vận tải Việt Nam chở bằng đường biển và vận chuyển ngoài nước. Không phải hàng qua cảng: hãng tàu nước ngoài chở phần lớn hàng XNK.');
 insight('chSea','Chuỗi này đo việc làm của đội tàu Việt Nam (HAH, VOS, PVT…), không đo sản lượng cảng. Lũy kế '+signed(ytdYo(sea),0)+'% (chuyến ngoài nước '+signed(ytdYo(S('overseas_freight')),0)+'%) nghĩa là đội tàu trong nước đang chạy đầy, hỗ trợ cước và giá thuê tàu nội Á.');
}
// BDI
const bdi=S('bdi');
if(bdi.length&&document.getElementById('chBdi')){
 barLineChart('chBdi',{categories:bdi.map(r=>mon(r.date)),series:[{name:'BDI',color:C.gold,kind:'line',values:bdi.map(r=>r.value)}],unit:'điểm',digits:0,height:260,zeroBase:false,rotateLabels:true});
 fillTable('tbl-bdi',['Kỳ','Điểm','So cùng kỳ'],bdi.slice().reverse().map(r=>[short(r.date),nf(r.value,0),signed(yoyAt(bdi,r),1)+'%']));
 sourceLine('chBdi',[['Baltic Exchange qua CNBC (.BADI)','https://www.cnbc.com/quotes/.BADI']],short(bdi.at(-1).date),'Baltic Dry Index, phiên cuối mỗi tháng (chuỗi ngày CNBC). Chỉ số tàu hàng rời, không dùng cho tàu container.');
 insight('chBdi','BDI đo cước hàng rời (than, quặng, ngũ cốc): liên quan tới cảng tổng hợp (CDN, SGP thép, PDN) hơn là cảng container. BDI '+signed(yoyAt(bdi,bdi.at(-1)),0)+'% so cùng kỳ ('+short(bdi.at(-1).date)+') phản ánh cầu nguyên liệu và tàu chạy vòng xa.');
}
// ---------- PortWatch: lượt tàu container cập cảng theo ngày (scripts/fetch_portwatch_ports.py) ----------
const PWP=B.portwatch_ports?.ports||{};
const PORTS=[['port434','Hải Phòng',C.navy],['port903','Cái Mép',C.plum],['port1291','Sài Gòn',C.teal],['port269','Đà Nẵng',C.gold]].filter(([id])=>PWP[id]?.records?.length>400);
const WIN=28;
function trailing(recs,key){const out=[];let s=0;for(let i=0;i<recs.length;i++){s+=recs[i][key]||0;if(i>=WIN)s-=recs[i-WIN][key]||0;if(i>=WIN-1)out.push({date:recs[i].date,value:s/WIN,sum:s})}return out}
const shiftYear=d=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()-364);return x.toISOString().slice(0,10)};
const dmy=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4);
const pwT={};PORTS.forEach(([id])=>{pwT[id]=trailing(PWP[id].records,'portcalls_container')});
const pwLast=PORTS.length?pwT[PORTS[0][0]].at(-1)?.date:null;
const pwAt=(id,d)=>pwT[id]?.find(r=>r.date===d);
const hpcm=(()=>{const a=pwAt('port434',pwLast),b=pwAt('port903',pwLast),ay=pwAt('port434',shiftYear(pwLast||'2026-01-01')),by=pwAt('port903',shiftYear(pwLast||'2026-01-01'));if(!a||!b)return null;const cur=a.value+b.value,prev=ay&&by?ay.value+by.value:null;return {cur,prev,yoy:prev?(cur/prev-1)*100:null}})();
if(PORTS.length&&document.getElementById('chPortCalls')){
 const base=pwT[PORTS[0][0]],pts=base.filter((r,i)=>(base.length-1-i)%7===0).slice(-104);
 barLineChart('chPortCalls',{categories:pts.map(r=>dmy(r.date)),series:PORTS.map(([id,name,color])=>({name,color,kind:'line',markers:false,values:pts.map(r=>pwAt(id,r.date)?.value??null)})),unit:'lượt/ngày',digits:1,height:260,zeroBase:true,rotateLabels:true,maxLabels:12});
 legend('chPortCalls',PORTS.map(([,n,c])=>[n,c]));
 fillTable('tbl-portcalls',['Cảng','28 ngày đến '+dmy(pwLast)+' (lượt)','Cùng kỳ năm trước','So cùng kỳ','Hàng container nhập / xuất 28 ngày (nghìn tấn, ước tính)'],PORTS.map(([id,name])=>{const r=pwAt(id,pwLast),p=pwAt(id,shiftYear(pwLast)),rec=PWP[id].records.slice(-WIN);const imp=rec.reduce((a,x)=>a+(x.import_container||0),0)/1000,exp=rec.reduce((a,x)=>a+(x.export_container||0),0)/1000;return [name,nf(r?.sum,0),nf(p?.sum,0),p?.sum?signed((r.sum/p.sum-1)*100,1)+'%':'—',nf(imp,0)+' / '+nf(exp,0)]}));
 sourceLine('chPortCalls',[['IMF PortWatch · Daily_Ports_Data','https://portwatch.imf.org/']],dmy(pwLast),'Số lượt tàu container cập cảng theo ngày từ AIS (PortWatch ước tính), bình quân trượt 28 ngày, vẽ mỗi 7 ngày; cảng theo định nghĩa PortWatch (Hải Phòng port434, Cái Mép port903, Sài Gòn port1291, Đà Nẵng port269). Đếm lượt tàu, không phải TEU; tàu lớn hơn làm TEU tăng nhanh hơn lượt. Dung Quất gần như không có tàu container nên không vẽ.');
 insight('chPortCalls',hpcm?'Hải Phòng + Cái Mép '+nf(hpcm.cur,1)+' lượt tàu container/ngày (28 ngày đến '+dmy(pwLast)+'), '+signed(hpcm.yoy,0)+'% so cùng kỳ. Đếm lượt tàu, không phải TEU; chưa có kiểm định lượt tàu dẫn trước sản lượng hay doanh thu cảng.':'Chưa đủ dữ liệu.');
}
// PortWatch cấp quốc gia (Wi bảng 363): khối lượng hàng container xuất/nhập qua cảng VN theo tháng
const pwS=B.portwatch?.series||{},pwE=pwS.pw_container_exp?.records||[],pwI=pwS.pw_container_imp?.records||[];
if(pwE.length&&document.getElementById('chPwMonthly')){
 const im=byMonth(pwI),rs=pwE.slice(-36),tot=r=>r.value+(im[ym(r.date)]?.value||0);
 const totS=pwE.map(r=>({date:r.date,value:tot(r)}));
 barLineChart('chPwMonthly',{categories:rs.map(r=>mon(r.date)),series:[{name:'Xuất qua cảng',color:C.navy,values:rs.map(r=>r.value)},{name:'Nhập qua cảng',color:C.teal,values:rs.map(r=>im[ym(r.date)]?.value??null)}],unit:'triệu tấn',digits:2,height:260,rotateLabels:true});
 legend('chPwMonthly',[['Xuất qua cảng',C.navy],['Nhập qua cảng',C.teal]]);
 fillTable('tbl-pw-monthly',['Tháng','Xuất (triệu tấn)','Nhập (triệu tấn)','Tổng','Tổng so cùng kỳ'],pwE.slice().reverse().map(r=>[mon(r.date),nf(r.value,2),nf(im[ym(r.date)]?.value,2),nf(tot(r),2),signed(yoyAt(totS,totS.find(x=>x.date===r.date)),1)+'%']));
 sourceLine('chPwMonthly',[['IMF PortWatch qua WiData','https://widata.vn/']],mon(pwE.at(-1).date),'Khối lượng hàng container xuất, nhập qua các cảng Việt Nam mà PortWatch theo dõi, ước tính từ AIS nên phủ không đầy đủ (triệu tấn, không phải TEU); công bố trễ khoảng 1–2 tháng. Chỉ đối chiếu xu hướng, không thay số Cục Hàng hải, VPA.');
 const l=totS.at(-1);insight('chPwMonthly','Tổng hàng container qua cảng '+mon(l.date)+' '+nf(l.value,2)+' triệu tấn, '+signed(yoyAt(totS,l),0)+'% so cùng kỳ; lũy kế năm '+signed(ytdYo(totS),0)+'%. Ước tính AIS, phủ một phần cảng; kiểm định ở tab Chu kỳ chưa thấy tương quan dương với doanh thu cảng, nên chỉ để đối chiếu, chưa xác nhận sản lượng.');
}
// FBX theo tuyến (scripts/fetch_fbx.py) — cho HAH; cước container không phải doanh thu cảng
const FBX=B.fbx||{},fbDays=Object.keys(FBX.days||{}).sort(),fbLast=fbDays.at(-1),fbV=fbLast?FBX.days[fbLast]:{};
const FBL=[['FBX01','→ Bờ Tây Bắc Mỹ'],['FBX03','→ Bờ Đông Bắc Mỹ'],['FBX11','→ Bắc Âu'],['FBX13','→ Địa Trung Hải'],['FBX','FBX tổng hợp']].filter(([k])=>fbV[k]);
if(FBL.length&&document.getElementById('chFbx')){
 hbarCompare('chFbx',{items:FBL.map(([k,l])=>({label:l,value:fbV[k],color:k==='FBX'?C.navy:C.teal})),unit:'USD/FEU',digits:0,labelW:150,ariaLabel:'FBX theo tuyến'});
 fillTable('tbl-fbx',['Ngày đọc',...FBL.map(([k])=>k)],fbDays.slice().reverse().map(d=>[dmy(d),...FBL.map(([k])=>nf(FBX.days[d][k],0))]));
 sourceLine('chFbx',[['Freightos Baltic Index',FBX.url]],dmy(fbLast),'Cước giao ngay container 40 feet từ Trung Quốc/Đông Á (Freightos FBX, theo ngày); script lưu giá trị mới nhất mỗi lượt job nên bảng dài thêm từ 05/11/2026. Cước là doanh thu của hãng tàu, không phải doanh thu cảng; HAH chạy nội Á nên chỉ đọc gián tiếp.');
 insight('chFbx','Tuyến đi Mỹ ('+nf(fbV.FBX01,0)+' USD/FEU bờ Tây) đắt gấp '+nf(fbV.FBX01/fbV.FBX11,1)+' lần tuyến đi Bắc Âu: hãng tàu ưu tiên tải cho Mỹ, nên tàu mẹ vào Cái Mép giữ được tuyến. Cước thế giới lên không làm cảng tăng giá (giá sàn do Nhà nước), chỉ đổi thị phần giữa các bến; cước giảm mạnh là rủi ro cho mảng cho thuê tàu của HAH trước.');
}
// Tab Giá – Chi phí – Margin: giá sàn tàu mẹ theo đợt (TT 54/2018 → TT 39/2023 → QĐ 810 sửa) so chỉ số giá bốc xếp NSO, cùng trục 2023 = 100
if(ph.length&&document.getElementById('chTariffIdx')){
 const q=d=>d.slice(0,4)+'Q'+Math.ceil(Number(d.slice(5,7))/3),yoy={};ph.forEach(r=>{yoy[q(r.date)]=r.value});
 const quarters=[];for(let y=2023;y<=Number(ph.at(-1).date.slice(0,4));y++)for(let k=1;k<=4;k++){const key=y+'Q'+k;if(y===2023||yoy[key]!=null)quarters.push(key);}
 const lvl={};quarters.forEach(k=>{const y=Number(k.slice(0,4));lvl[k]=y===2023?100:(lvl[(y-1)+k.slice(4)]??null)==null?null:lvl[(y-1)+k.slice(4)]*(1+yoy[k]/100)});
 const floorIdx=k=>{const y=Number(k.slice(0,4));return y>=2026?63/(57/1.1)*100:y>=2024?110:100}; // TT 39/2023 = TT 54/2018 +10% (mức TT 54 suy ngược 57/1,1); QĐ 810 sửa: 63 USD/20'
 const cats=quarters.map(k=>'Q'+k.slice(5)+'/'+k.slice(2,4));
 barLineChart('chTariffIdx',{categories:cats,series:[{name:'Giá sàn bốc xếp tàu mẹ (khung)',color:C.navy,kind:'line',values:quarters.map(floorIdx)},{name:'Giá bốc xếp thực tế toàn quốc (NSO, chuỗi từ YoY)',color:C.plum,kind:'line',values:quarters.map(k=>lvl[k]==null?null:Math.round(lvl[k]*10)/10)}],unit:'2023 = 100',digits:1,height:260,zeroBase:false,rotateLabels:false});
 legend('chTariffIdx',[['Giá sàn tàu mẹ (khung)',C.navy],['Giá bốc xếp thực tế toàn quốc (NSO)',C.plum]]);
 fillTable('tbl-tariff-idx',['Quý','Giá sàn tàu mẹ (2023=100)','Mức sàn 20\' (USD)','NSO bốc xếp YoY (%)','NSO quy chỉ số (2023=100)'],quarters.slice().reverse().map(k=>[ 'Q'+k.slice(5)+'/'+k.slice(2,4),nf(floorIdx(k),1),nf(floorIdx(k)*(57/1.1)/100,1),nf(yoy[k],1),nf(lvl[k],1)]));
 sourceLine('chTariffIdx',[['SGGP – QĐ 810 sửa từ 01/02/2026','https://www.sggp.org.vn/tang-gia-dich-vu-boc-do-container-tai-cang-nuoc-sau-tu-ngay-1-2-post832247.html'],['Trung tâm WTO – TT 39/2023','https://trungtamwto.vn/chuyen-de/25294-chinh-thuc-dieu-chinh-tang-10-gia-boc-do-container-cang-bien'],SRC.nso],qtr(ph.at(-1).date),'Phép tính: giá sàn 20\' Cái Mép, Lạch Huyện 57 USD (TT 39/2023, từ 15/02/2024) → 63 USD (QĐ 810 sửa, từ 01/02/2026); mức TT 54/2018 suy ngược = 57 ÷ 1,1 vì TT 39 tăng ~10% (văn bản gốc chưa mở). Đường NSO: chỉ số giá sản xuất dịch vụ bốc xếp (YoY, quý) nối thành mức với 4 quý 2023 = 100 — gồm cả cảng hạ lưu và hàng rời. Giả định: đường giá sàn lấy mức 110 cho cả năm 2024 (hiệu lực từ 15/02/2024) và 121,6 cho cả năm 2026 (hiệu lực từ 01/02/2026), không chia theo ngày.');
 const lk=quarters.at(-1);insight('chTariffIdx','Khung sàn tàu mẹ đã lên '+nf(floorIdx(lk),0)+' (2023 = 100) nhưng giá bốc xếp thực tế toàn quốc mới '+nf(lvl[lk],0)+': phần tăng giá chỉ chạy ở cảng nước sâu (GMD, PHP, SGP); cảng hạ lưu và hàng rời (VSC, DVP, CDN, PDN) gần như không tăng giá. Khoảng cách hai đường càng rộng, chênh lệch biên giữa hai nhóm càng lớn.');
}
// Dự án cảng mới: công suất sử dụng theo bến — bước 1, chỉ bến có cả công suất thiết kế và sản lượng trên trang gốc
if(document.getElementById('tbl-util')){
 const rows=[['Gemalink GĐ1 (GMD)','Cái Mép',1.5,'Q1/2026: 523 nghìn TEU → quy năm '+nf(0.523*4,2),0.523*4/1.5*100,'match'],['Lạch Huyện 3–4 · HTIT (PHP)','Hải Phòng',1.1,'KH 2026: 0,7–0,8 (chưa có số thực hiện)',[0.7/1.1*100,0.8/1.1*100],'plan'],['Nam Đình Vũ (GMD)','Hải Phòng',null,'2025 ~1,5 · KH 2026 1,85',null,'nocap'],['Cụm Cái Mép – Thị Vải (tàu mẹ)','Cái Mép',null,'Q1/2026: 1,94 → quy năm '+nf(1.94*4,2),null,'nocap'],['Cụm Hải Phòng','Hải Phòng',null,'2025: 8,35 (+13%) · KH 2026: 9,1',null,'nocap']];
 fillTable('tbl-util',['Bến / cụm','Khu vực','Công suất thiết kế (triệu TEU/năm)','Sản lượng (triệu TEU)','% sử dụng (phép tính)'],rows.map(([n,a,cap,out,pct,k])=>[n,a,cap==null?'— chưa có số đã xác minh':nf(cap,2),out,k==='nocap'?'—':Array.isArray(pct)?nf(pct[0],0)+'–'+nf(pct[1],0)+'% (theo kế hoạch)':nf(pct,0)+'%']));
 const host=document.getElementById('tbl-util'),card=host.closest('.card');
 if(card){const n=make('div','chart-insight');n.dataset.inputOwner='ai';n.innerHTML='<b>Cách hiểu trong bối cảnh ngành · AI:</b> ';n.append('Gemalink chạy trên công suất thiết kế (~'+nf(0.523*4/1.5*100,0)+'% nếu giữ nhịp Q1) nên Gemalink 2 là điều kiện để GMD tăng sản lượng, và cảng đầy là lý do giữ được giá sát trần khung. Lạch Huyện 3–4 mới ở 64–73% kế hoạch năm đầu: PHP còn dư chỗ để hút hàng từ cảng hạ lưu. Ngưỡng minh họa của dashboard, không phải chuẩn ngành: >85% coi là chật, <60% coi là cạnh tranh giá.');card.append(n)}
}
// Hàng không, thủy nội địa
const air=S('air_freight');
if(air.length&&document.getElementById('chAir')){
 const rs=air.slice(-36);
 barLineChart('chAir',{categories:rs.map(r=>mon(r.date)),series:[{name:'Hàng không',color:C.teal,values:rs.map(r=>r.value)}],unit:'nghìn tấn',digits:1,height:260,rotateLabels:true});
 fillTable('tbl-air',['Tháng','Nghìn tấn','So cùng kỳ'],air.slice().reverse().map(r=>[mon(r.date),nf(r.value,1),signed(yoyAt(air,r),1)+'%']));
 sourceLine('chAir',[SRC.nso],mon(air.at(-1).date),'Hàng hóa do hãng hàng không Việt Nam vận chuyển (NSO). Khác với "hàng hóa thông qua cảng hàng không" (mọi hãng, biến doanh thu của SCS, SGN) — chuỗi qua cảng chưa có nguồn máy đọc được.');
 insight('chAir','Hãng Việt Nam chỉ chở một phần hàng quốc tế, nên chuỗi này là chỉ báo xu hướng chứ không phải sản lượng SCS. Lũy kế '+signed(ytdYo(air),0)+'% trong khi sản lượng SCS Q2/2026 giảm 8%: hàng quốc tế qua hãng nước ngoài (tuyến Trung Đông) là phần yếu.');
}
const inl=S('inland_freight');
if(inl.length&&document.getElementById('chInland')){
 const rs=inl.slice(-36);
 barLineChart('chInland',{categories:rs.map(r=>mon(r.date)),series:[{name:'Thủy nội địa',color:C.navy,values:rs.map(r=>r.value/1000)}],unit:'triệu tấn',digits:1,height:260,rotateLabels:true});
 fillTable('tbl-inland',['Tháng','Triệu tấn','So cùng kỳ'],inl.slice().reverse().map(r=>[mon(r.date),nf(r.value/1000,2),signed(yoyAt(inl,r),1)+'%']));
 sourceLine('chInland',[SRC.nso],mon(inl.at(-1).date),'Hàng hóa vận chuyển đường thủy nội địa, gồm cả vật liệu xây dựng, không riêng container.');
 insight('chInland','Sà lan là đường nối Cái Mép với Cát Lái, ICD Thủ Đức, Bình Dương: tăng nhanh nghĩa là hàng tàu mẹ cần nhiều kho bãi, depot (TCL, STG). Chuỗi gồm cả cát, đá xây dựng nên chỉ đọc xu hướng.');
}
// P/E ngành
if(Object.keys(sec).length&&document.getElementById('chSectorVal')){
 const ids=[['309','Cảng',C.navy],['186','Hỗ trợ vận tải đường thủy',C.teal],['185','Vận tải biển',C.plum],['182','Kho bãi & logistics',C.gold]].filter(([id])=>sec[id]?.records?.length);
 const dates=[...new Set(ids.flatMap(([id])=>sec[id].records.map(r=>r[0])))].sort(),weekly=dates.filter((d,i)=>i%5===0||i===dates.length-1);
 const at=(id,d,k)=>{const r=sec[id].records.find(x=>x[0]===d);return r?r[k]:null};
 barLineChart('chSectorVal',{categories:weekly.map(d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4)),series:ids.map(([id,name,color])=>({name:'P/E '+name,color,kind:'line',values:weekly.map(d=>at(id,d,1))})),unit:'x',digits:1,height:260,zeroBase:false,rotateLabels:true});
 legend('chSectorVal',ids.map(([,n,c])=>[n,c]));
 fillTable('tbl-sector-val',['Rổ mã','P/B','P/E','Vốn hóa (nghìn tỷ)','Phiên'],[...ids,['183','Hỗ trợ vận tải hàng không']].filter(([id])=>sec[id]?.records?.length).map(([id,name])=>{const r=sec[id].records.at(-1);return [name,nf(r[2],2),nf(r[1],1),nf(r[3]/1000,1),short(r[0])]}));
 sourceLine('chSectorVal',[['VNDirect finfo','https://dstock.vndirect.com.vn/']],short(dates.at(-1)),'Rổ mã theo dõi: Cảng (GMD, PHP, SGP, VSC, CDN, DVP, PDN); Vận tải biển (HAH); Kho bãi & logistics (TCL, STG); Hỗ trợ vận tải hàng không (SCS, SGN). P/E = tổng vốn hóa / tổng lợi nhuận (vốn hóa ÷ P/E từng mã, VNDirect); mã lỗ không có P/E chỉ vào P/B và vốn hóa. Không phải toàn ngành. Vẽ mỗi 5 phiên.');
 insight('chSectorVal',(()=>{const L=ids.filter(([id])=>sec[id]?.records?.length);const l0=sec[L[0][0]].records.at(-1);return 'P/E rổ mã theo dõi, phiên '+short(l0[0])+': '+L.map(([id,name])=>{const r=sec[id].records,l=r.at(-1),y=r.find(x=>x[0]>=String(+l[0].slice(0,4)-1)+l[0].slice(4));return name+' '+nf(l[1],(1==2?2:1))+'x'+(y&&y[1]!=null?' (1 năm trước '+nf(y[1],(1==2?2:1))+'x)':'')}).join('; ')+'.'})());
}
// Dự án: công suất mới, vốn
const cap=[['2025',[['Lạch Huyện 3–4 (PHP)',1.1],['Nam Đình Vũ 3 (GMD)',0.65]]],['2027',[['Gemalink 2 (GMD, tăng thêm ước)',1.5],['Bạch Đằng (PHP)',0.7]]],['2030',[['Cần Giờ',4.8]]]];
if(document.getElementById('chNewCap')){
 const names=[...new Set(cap.flatMap(([,ps])=>ps.map(p=>p[0])))],colors=['#1D2678','#2938A8','#4354B7','#6171C5','#8997D6','#B3BDE8','#D9DEF4'];
 stack('chNewCap',{categories:cap.map(c=>c[0]),series:names.map((n,i)=>({name:n,color:colors[i%colors.length],values:cap.map(([,ps])=>ps.find(p=>p[0]===n)?.[1]??null)})),unit:'triệu TEU',digits:2,aria:'Công suất container mới theo năm'});
 legend('chNewCap',names.map((n,i)=>[n,colors[i%colors.length]]));
 fillTable('tbl-newcap',['Năm khai thác','Dự án','Triệu TEU/năm'],cap.flatMap(([y,ps])=>ps.map(p=>[y,p[0],nf(p[1],2)])));
 sourceLine('chNewCap',[['Tạp chí Công Thương','https://tapchicongthuong.vn/ben-so-3--4-lach-huyen-tao-cu-hich--cang-hai-phong--php--tang-toc-voi-loat-du-an-moi-525571.htm'],['Gemadept','https://www.gemadept.com.vn/en/groundbreaking-for-gemalink-deep-sea-port-phase-2-elevating-the-status-of-an-international-trade-gateway/'],['Tin nhanh chứng khoán','https://www.tinnhanhchungkhoan.vn/tphcm-thuc-nha-dau-tu-du-an-cang-quoc-te-can-gio-khoi-cong-trong-thang-10-post397552.html']],'09/10/2026','Năm khai thác dự kiến của chủ đầu tư; dự án chậm sẽ dời sang năm sau. Cần Giờ: mốc 2030 theo kế hoạch cũ; tin 11/2026 cho biết khởi công lùi sang 2027 (chưa cập nhật mốc khai thác).',false);
 insight('chNewCap','Từ 2025 Hải Phòng nhận thêm khoảng 2,5–3 triệu TEU công suất (Vietstock; chart chỉ vẽ phần đã xác minh công suất từng bến), tương đương ~30% sản lượng cả cụm: đây là lý do cảng hạ lưu chịu áp lực giá dù cầu tăng 13%. Phía Nam cung mới dồn vào 2027–2030; nếu Cần Giờ đúng tiến độ (khởi công đã lùi sang 2027), trung chuyển quốc tế là mảng mới chứ không chỉ chia hàng của Cái Mép.');
}
if(document.getElementById('chCapex')){
 const cx=[['Cần Giờ',128.873],['Cái Mép Hạ',50.2],['Lạch Huyện 5–6',8.951],['Bạch Đằng',4.2],['Nam Đình Vũ 3',2.8]];
 hbarCompare('chCapex',{items:cx.map(([l,v],i)=>({label:l,value:v,color:i<2?C.navy:C.teal})),unit:'nghìn tỷ',digits:1,labelW:130,ariaLabel:'Vốn đầu tư dự án cảng'});
 sourceLine('chCapex',[['Tin nhanh chứng khoán','https://www.tinnhanhchungkhoan.vn/tphcm-thuc-nha-dau-tu-du-an-cang-quoc-te-can-gio-khoi-cong-trong-thang-10-post397552.html'],['Báo Đấu thầu','https://baodauthau.vn/chay-nuoc-rut-trien-khai-du-an-cang-bien-tai-tphcm-khong-de-nha-dau-tu-vuong-thu-tuc-post196899.html'],['Doanh nhân','https://doanhnhan.baophapluat.vn/viconship-vsc-muon-mua-65-von-mot-doanh-nghiep-de-thuc-hien-du-an-tai-hai-phong-84157.html']],'09/10/2026','Tổng mức đầu tư công bố, chưa phải vốn giải ngân. Chỉ dự án có số vốn trên trang gốc đã mở.',false);
 insight('chCapex','Cần Giờ gần bằng tổng các dự án còn lại cộng lại. Với SGP (15%), phần góp 2.899 tỷ gấp khoảng 6 lần kế hoạch lợi nhuận năm (~480 tỷ); lợi ích chỉ đến sau 2030.');
}

// ---------- 4. KPIs, quick read, catalyst brief ----------
const sL=sea.at(-1),eL=ex.at(-1),aL=air.at(-1),bL=bdi.at(-1),pe=sec['309']?.records||[],peL=pe.at(-1);
const imL=eL?byMonth(im)[ym(eL.date)]:null,trade=eL&&imL?eL.value+imL.value:null;
const tradePrev=(()=>{if(!eL)return null;const k=String(Number(eL.date.slice(0,4))-1)+eL.date.slice(4,7),e=ex.find(r=>r.date.slice(0,7)===k),i=im.find(r=>r.date.slice(0,7)===k);return e&&i?e.value+i.value:null})();
const tradeY=trade&&tradePrev?(trade/tradePrev-1)*100:null;
kpi('spk-sea',sL?nf(sL.value/1000,1):'—',sL?'triệu tấn · '+mon(sL.date):'—',sL?signed(yoyAt(sea,sL),1)+'% so cùng kỳ':'',sea.slice(-12).map(r=>r.value));
kpi('spk-trade',trade?nf(trade/1000,1):'—',eL?'tỷ USD XNK · '+mon(eL.date):'—',tradeY!=null?signed(tradeY,1)+'% so cùng kỳ':'',ex.slice(-12).map(r=>r.value+(byMonth(im)[ym(r.date)]?.value||0)),C.plum);
kpi('spk-air',aL?nf(aL.value,1):'—',aL?'nghìn tấn · '+mon(aL.date):'—',aL?signed(yoyAt(air,aL),1)+'% so cùng kỳ':'',air.slice(-12).map(r=>r.value),C.teal);
const wsp=document.getElementById('spk-wci');if(wsp)sparkline('spk-wci',wk.map(r=>r[1]),C.gold);
kpi('spk-portcalls',hpcm?nf(hpcm.cur,1):'—',hpcm?'lượt tàu container/ngày · 28 ngày đến '+dmy(pwLast):'IMF PortWatch',hpcm&&hpcm.yoy!=null?signed(hpcm.yoy,0)+'% so cùng kỳ':'',PORTS.length?pwT[PORTS[0][0]].filter((r,i)=>(pwT[PORTS[0][0]].length-1-i)%7===0).slice(-26).map(r=>r.value+(pwAt('port903',r.date)?.value||0)):[],C.gold);
kpi('spk-pe',peL?nf(peL[1],1)+'x':'—',peL?'P/E rổ 7 mã cảng · '+short(peL[0]):'—',peL?'P/B '+nf(peL[2],2)+'x · vốn hóa '+nf(peL[3]/1000,1)+' nghìn tỷ':'',pe.slice(-30).map(r=>r[1]),C.grey);
const seaYtd=ytdYo(sea),tradeYtd=pairedYtd()?.pct??null;
const quick=document.querySelector('.hero .insight');
if(quick&&eL){
 quick.innerHTML='';quick.append(make('b','','Đọc nhanh từ dữ liệu công khai: '),`XNK ${mon(eL.date)} ${nf(trade/1000,1)} tỷ USD (${signed(tradeY,1)}% YoY), lũy kế năm ${signed(tradeYtd,1)}%. `+(sL?`Vận chuyển đường biển ${mon(sL.date)} ${nf(sL.value/1000,1)} triệu tấn (${signed(yoyAt(sea,sL),1)}%), lũy kế ${signed(seaYtd,1)}%. `:'')+(hpcm?`Tàu container cập Hải Phòng + Cái Mép ${nf(hpcm.cur,1)} lượt/ngày (${signed(hpcm.yoy,0)}% YoY, PortWatch). `:'')+(peL?`P/E cảng ${nf(peL[1],1)}x.`:''));
 Object.assign(quick.dataset,{updateKind:'ai',cadence:'on-data-change',refreshStatus:'derived'});
}
// Catalyst brief: one tile per moving variable (rendered by catalyst-board.js).
const ppL=ph.at(-1),psL=ps.at(-1),pe0=pe[0];
const row=(group,name,big,evidence,cond,st,who,chart)=>({group,name,big,chart,st,mid:[evidence,cond],end:[who]});
const score=[
 row('Cầu & sản lượng','XNK tăng mạnh',[signed(tradeY,1)+'%','XNK '+(eL?mon(eL.date):'')+' YoY'],'XNK lũy kế '+signed(tradeYtd,1)+'% (USD, tháng đủ số liệu) · container cả nước '+THR.at(-1).p+' '+signed(THR.at(-1).cont,0)+'%','XNK tháng < +5% YoY hai tháng liền',tradeY==null?'na':tradeY>10?'good':tradeY<0?'risk':'watch','▲ cả nhóm cảng · TCL · STG','chTrade'),
 row('Cầu & sản lượng','Nhịp tàu container cập Hải Phòng + Cái Mép',[hpcm?signed(hpcm.yoy,0)+'%':'—','lượt tàu 28 ngày YoY (PortWatch)'],hpcm?nf(hpcm.cur,1)+' lượt/ngày đến '+dmy(pwLast)+'; đếm lượt tàu, chưa kiểm định dẫn trước TEU':'Chưa có feed','Bình quân 28 ngày âm so cùng kỳ 4 tuần liền',!hpcm||hpcm.yoy==null?'na':hpcm.yoy>5?'good':hpcm.yoy<0?'risk':'watch','▲ PHP · GMD · SGP (tàu mẹ)','chPortCalls'),
 row('Cầu & sản lượng','Đội tàu Việt Nam chạy đầy',[signed(seaYtd,1)+'%','đường biển lũy kế YoY'],'Vận chuyển đường biển '+(sL?mon(sL.date)+' '+signed(yoyAt(sea,sL),1)+'% YoY':'—'),'Lũy kế năm về dưới +5%',seaYtd==null?'na':seaYtd>8?'good':seaYtd<0?'risk':'watch','▲ HAH','chSea'),
 row('Cầu & sản lượng','Hàng không quốc tế yếu',['−8%','sản lượng SCS Q2/26'],'SCS quốc tế 50.163 tấn (−8%); hãng Việt Nam '+(aL?mon(aL.date)+' '+signed(yoyAt(air,aL),1)+'%':'—'),'Sản lượng SCS quý trở lại tăng YoY','risk','▼ SCS · SGN','chAir'),
 row('Giá & cạnh tranh','Giá bốc xếp tàu mẹ tăng',['+10%','khung giá sàn từ 01/02/2026'],'Cái Mép, Lạch Huyện 63–73 USD/20\'; chỉ số giá bốc xếp '+(ppL?qtr(ppL.date)+' '+signed(ppL.value,1)+'% YoY':'—'),'Cảng giảm giá dưới sàn hoặc khung giá bị hoãn','good','▲ GMD · PHP · SGP','chTariff'),
 row('Giá & cạnh tranh','Dư cung Hải Phòng',['+2,5–3','triệu TEU công suất mới từ 2025'],'Lạch Huyện 3–6, Nam Đình Vũ 3 so với sản lượng 8,35 triệu TEU (2025)','Sản lượng Hải Phòng tăng > 15% hấp thụ cung mới','risk','▲ PHP · GMD ▼ VSC · DVP','chNewCap'),
 row('Giá & cạnh tranh',wPct>0?'Cước container hồi nhẹ':wPct<0?'Cước container giảm nhẹ':'Cước container đi ngang',[nf(wL.composite,0),'USD/FEU WCI '+wDm(wLast)],'WCI '+(wPct>0?'+':'')+wPct+'% tuần '+wDm(wLast)+'; giá vận tải biển '+(psL?qtr(psL.date)+' '+signed(psL.value,1)+'% YoY':'—'),'WCI giảm > 15% trong một quý hoặc tàu quay lại Suez','watch','▼ HAH','chWciWeeks'),
 row('Cung mới phía Nam','Gemalink 2 · Cần Giờ',['Q4/2027','Gemalink 2 khai thác'],'Gemalink ~27% cụm Cái Mép; Cần Giờ 4,8 triệu TEU theo kế hoạch cũ 2030; khởi công đã lùi sang 2027','Cần Giờ khởi công đúng mốc 2027 (đã lùi từ 10/2026); Cái Mép Hạ chậm','info','▲ GMD (2028) · SGP','chCaiMep'),
 row('Định giá','P/E rổ 7 mã cảng',[peL?nf(peL[1],1)+'x':'—','P/E rổ 7 mã cảng'],'P/E '+(peL?nf(peL[1],1)+'x':'—')+(pe0?' (đầu kỳ '+nf(pe0[1],1)+'x, '+short(pe0[0])+')':'')+'; chưa loại lãi chuyển nhượng một lần của GMD (~612 tỷ, tin 9T/2026)','Lãi lõi quý III tăng tiếp khi bỏ thu nhập một lần',peL?'info':'na','GMD · PHP · VSC','chSectorVal')];
const nGood=score.filter(r=>r.st==='good').length,nRisk=score.filter(r=>r.st==='risk').length;
window.PORT_BRIEF={
 headline:'Cầu XNK và giá bốc xếp đỡ cảng nước sâu; dư cung Hải Phòng và Long Thành là hai rủi ro · '+nGood+' thuận, '+nRisk+' rủi ro',
 segs:[['Cảng nước sâu','GMD · PHP · SGP',tradeY!=null&&tradeY>10?'up':'flat','Giá +10% · XNK '+signed(tradeY,0)+'%'],['Cảng hạ lưu','VSC · DVP · CDN · PDN','down','Cung mới Lạch Huyện'],['Vận tải biển','HAH',seaYtd!=null&&seaYtd>8?'up':'flat','Đường biển lũy kế '+signed(seaYtd,0)+'%'],['Hàng không','SCS · SGN','down','SCS −8% · Long Thành 24/12/2026']],
 headers:['Biến số đang thay đổi','Đang thấy (số mới nhất)','Đổi đánh giá khi','','Hưởng lợi ▲ / chịu thiệt ▼'],
 score,
 events:[['Mỗi lượt job','PortWatch: lượt tàu container cập cảng (trễ ~5 ngày) · FBX'],['Đầu tháng','Hải quan, NSO: XNK, vận chuyển tháng trước'],['Thứ Năm','Drewry WCI'],['24/12/2026','Long Thành khai thác (ACV dự kiến); CTB1 hàng nội địa, quốc tế từ 1/2027'],['Q4/2027','Gemalink 2 khai thác']]
};
const built=document.getElementById('wi-built');if(built&&W.built_at)built.textContent='Dựng từ nguồn công khai lúc '+new Date(W.built_at).toLocaleString('vi-VN')+'; giá hàng hóa: IMF/FRED, EIA, ICE.';
})();
