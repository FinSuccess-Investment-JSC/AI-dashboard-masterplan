p='Cang-bien/app/port-dashboard.js'
s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a))
    s=s.replace(a,b)
rep("const ex=S('exports'),im=S('imports');\n","""const ex=S('exports'),im=S('imports');
// Lũy kế XNK cùng kỳ: chỉ cộng tháng có đủ xuất và nhập ở cả hai năm (thiếu một vế thì bỏ cả tháng, không nội suy)
const pairedYtd=()=>{const l=ex.at(-1);if(!l)return null;const y=+l.date.slice(0,4),mL=+l.date.slice(5,7),em=byMonth(ex),nm=byMonth(im);let cur=0,prev=0,n=0;for(let m=1;m<=mL;m++){const k=y+'-'+String(m).padStart(2,'0'),kp=(y-1)+k.slice(4),a=em[k],b=nm[k],c=em[kp],d=nm[kp];if(a&&b&&c&&d){cur+=a.value+b.value;prev+=c.value+d.value;n++}}return prev?{pct:(cur/prev-1)*100,n,mL}:null};
// Hàng qua cảng cả nước (Cục Hàng hải, % so cùng kỳ). Hàng hóa 9T, 11T gồm cảng thủy nội địa nên chỉ ghi ở bảng, không vẽ cạnh 2025, 5T.
const THR=[{p:'2025',cargo:12,cont:11},{p:'5T/2026',cargo:15,cont:14},{p:'9T/2026',cargo:null,cont:9},{p:'11T/2026',cargo:null,cont:8}];
""")
rep("insight('chTrade','Kim ngạch XNK là chỉ báo cầu sớm nhất của cảng container, có hằng tháng trong khi sản lượng cảng chỉ công bố theo quý. Kim ngạch lũy kế 2026 tăng khoảng 30% trong khi TEU cả nước 5T chỉ +14% cho thấy phần lớn tăng trưởng đến từ hàng giá trị cao (điện tử, máy tính) ít container; vì vậy không suy thẳng TEU từ USD.');",
"""{const yt=pairedYtd(),tc=THR.at(-1);insight('chTrade',yt?('Kim ngạch XNK lũy kế '+yt.n+' tháng đủ số liệu '+signed(yt.pct,1)+'% (USD) so với container cả nước '+tc.p+' '+signed(tc.cont,0)+'% (Cục Hàng hải): kim ngạch '+(yt.pct>tc.cont?'tăng nhanh hơn':'tăng chậm hơn')+' TEU, nên không suy thẳng sản lượng TEU từ USD.'):'Kim ngạch tính bằng USD, không suy thẳng sản lượng TEU.')}""")
rep("""const rows=[['2025','Hàng hóa',12],['2025','Container',11],['5T/2026','Hàng hóa',15],['5T/2026','Container',14]];
 ctBar('chThroughput',{categories:['2025','5T/2026'],series:[{name:'Hàng hóa (tấn)',color:C.navy,values:[12,15]},{name:'Container (TEU)',color:C.teal,values:[11,14]}],unit:'%',digits:0,aria:'Tăng trưởng hàng qua cảng'});""",
"""ctBar('chThroughput',{categories:THR.map(r=>r.p),series:[{name:'Hàng hóa (tấn)',color:C.navy,values:THR.map(r=>r.cargo)},{name:'Container (TEU)',color:C.teal,values:THR.map(r=>r.cont)}],unit:'%',digits:0,aria:'Tăng trưởng hàng qua cảng'});""")
rep("[['5T/2026','>546 triệu tấn','>15 triệu TEU','+15%','+14%'],['2025','~1.170 triệu tấn','34,36 triệu TEU','+12%','+11%']]);",
"[['11T/2026','>1.140 triệu tấn (gồm cảng thủy nội địa)','34,03 triệu TEU','+15%','+8%'],['9T/2026','944,2 triệu tấn (gồm cảng thủy nội địa)','27,5 triệu TEU','+18%','+9%'],['5T/2026','>546 triệu tấn','>15 triệu TEU','+15%','+14%'],['2025','~1.170 triệu tấn','34,36 triệu TEU','+12%','+11%']]);")
rep("['Báo Chính phủ 5T/2026','https://baochinhphu.vn/giam-thu-tuc-hanh-chinh-hang-hoa-qua-cang-bien-tang-manh-102260528153427691.htm']],'5T/2026','Hai mốc công bố, % so cùng kỳ theo nguồn.',false);",
"['Báo Chính phủ 5T/2026','https://baochinhphu.vn/giam-thu-tuc-hanh-chinh-hang-hoa-qua-cang-bien-tang-manh-102260528153427691.htm'],['Báo Xây dựng 9T/2026','https://baoxaydung.vn/hang-hoa-qua-cang-tang-manh-hang-noi-dia-but-toc-hon-28-192260929144217182.htm'],['Báo Xây dựng 11T/2026','https://baoxaydung.vn/hang-qua-cang-vuot-114-ty-tan-tang-truong-hai-con-so-192261126221424241.htm']],'11T/2026','Các mốc công bố, % so cùng kỳ theo nguồn. Hàng hóa 9T, 11T gồm cảng thủy nội địa nên chỉ ở bảng, không vẽ cạnh 2025 và 5T.',false);")
rep("insight('chThroughput','Container tăng nhanh hơn năm 2025 (+14% so với +11%) là tín hiệu cầu tốt cho cảng tàu mẹ. Nhưng tăng trưởng đều cả nước không có nghĩa từng cảng đều tăng: cung mới ở Lạch Huyện hút hàng của cảng hạ lưu Hải Phòng.');",
"insight('chThroughput','Container cả nước giảm tốc: '+THR.filter(r=>r.p.includes('T/')).map(r=>signed(r.cont,0)+'% ('+r.p.replace('/2026','')+')').join(', ')+', so với '+signed(THR[0].cont,0)+'% năm 2025. Tăng trưởng dồn về cảng nước sâu (VPA T10/2026: Cái Mép – Thị Vải và Lạch Huyện ~40% sản lượng, ~3/4 mức tăng), nên cảng hạ lưu chịu áp lực dù cả nước vẫn tăng.');")
rep("Lượt tàu dẫn trước sản lượng TEU công bố theo quý khoảng 1–3 tháng: nhịp tàu tăng mà giá bốc xếp chưa đổi là lúc theo dõi PHP, GMD; nhịp tàu Sài Gòn giảm trong khi Cái Mép tăng là hàng dịch từ cảng sông ra cảng nước sâu.'","Đếm lượt tàu, không phải TEU; chưa có kiểm định lượt tàu dẫn trước sản lượng hay doanh thu cảng.'")
rep("Khối lượng hàng container xuất, nhập qua mọi cảng Việt Nam, ước tính từ AIS (triệu tấn, không phải TEU); PortWatch công bố trễ khoảng 1–2 tháng. Dùng để đọc xu hướng, không thay số Cục Hàng hải.","Khối lượng hàng container xuất, nhập qua các cảng Việt Nam mà PortWatch theo dõi, ước tính từ AIS nên phủ không đầy đủ (triệu tấn, không phải TEU); công bố trễ khoảng 1–2 tháng. Chỉ đối chiếu xu hướng, không thay số Cục Hàng hải, VPA.")
rep("Chuỗi này là sản lượng cảng theo tháng mà thống kê chính thức không có: so với XNK bằng USD, nó không bị giá hàng (điện tử) làm méo.');","Ước tính AIS, phủ một phần cảng; kiểm định ở tab Chu kỳ chưa thấy tương quan dương với doanh thu cảng, nên chỉ để đối chiếu, chưa xác nhận sản lượng.');")
rep("name:'Vận chuyển ngoài nước (mọi phương thức)'","name:'Vận chuyển hàng hóa ngoài nước (NSO)'")
rep("legend('chSea',[['Đường biển',C.navy],['Ngoài nước (mọi phương thức)',C.plum]]);","legend('chSea',[['Đường biển',C.navy],['Ngoài nước (NSO)',C.plum]]);")
rep("dự án chậm sẽ dời sang năm sau.',false);","dự án chậm sẽ dời sang năm sau. Cần Giờ: mốc 2030 theo kế hoạch cũ; tin 11/2026 cho biết khởi công lùi sang 2027 (chưa cập nhật mốc khai thác).',false);")
rep("nếu Cần Giờ đúng tiến độ, trung chuyển","nếu Cần Giờ đúng tiến độ (khởi công đã lùi sang 2027), trung chuyển")
rep("— gồm cả cảng hạ lưu và hàng rời.');","— gồm cả cảng hạ lưu và hàng rời. Giả định: đường giá sàn lấy mức 110 cho cả năm 2024 (hiệu lực từ 15/02/2024) và 121,6 cho cả năm 2026 (hiệu lực từ 01/02/2026), không chia theo ngày.');")
rep("Quy tắc đọc: >85% = chật, cảng được tăng giá; <60% = cạnh tranh giá.'","Ngưỡng minh họa của dashboard, không phải chuẩn ngành: >85% coi là chật, <60% coi là cạnh tranh giá.'")
rep("'P/E cảng & dịch vụ hàng hải · '+short(peL[0])","'P/E rổ 7 mã cảng · '+short(peL[0])")
rep("const WW=B.wci?.weeks||","const WCI_SNAP=!B.wci?.weeks,WW=B.wci?.weeks||")
rep("k.querySelector('.sub').textContent='USD/FEU · '+wDmy(wLast)}}","k.querySelector('.sub').textContent='USD/FEU · '+wDmy(wLast)+(WCI_SNAP?' · ảnh chụp, chưa có feed':'')}}")
rep("tradeYtd=(()=>{const l=ex.at(-1);if(!l)return null;const y=l.date.slice(0,4),m=l.date.slice(5,7),sum=yy=>[...ex,...im].filter(r=>r.date.slice(0,4)===yy&&r.date.slice(5,7)<=m).reduce((a,r)=>a+r.value,0),p=sum(String(y-1));return p?(sum(y)/p-1)*100:null})();","tradeYtd=pairedYtd()?.pct??null;")
rep("'XNK lũy kế '+signed(tradeYtd,1)+'% · container cả nước 5T/2026 +14%'","'XNK lũy kế '+signed(tradeYtd,1)+'% (USD, tháng đủ số liệu) · container cả nước '+THR.at(-1).p+' '+signed(THR.at(-1).cont,0)+'%'")
rep("hpcm?nf(hpcm.cur,1)+' lượt/ngày đến '+dmy(pwLast)+'; dẫn trước TEU quý 1–3 tháng':'Chưa có feed'","hpcm?nf(hpcm.cur,1)+' lượt/ngày đến '+dmy(pwLast)+'; đếm lượt tàu, chưa kiểm định dẫn trước TEU':'Chưa có feed'")
rep("Cần Giờ 4,8 triệu TEU năm 2030, chưa khởi công','Cần Giờ khởi công đúng 10/2026; Cái Mép Hạ chậm'","Cần Giờ 4,8 triệu TEU theo kế hoạch cũ 2030; khởi công đã lùi sang 2027','Cần Giờ khởi công đúng mốc 2027 (đã lùi từ 10/2026); Cái Mép Hạ chậm'")
rep("row('Định giá','Định giá đã chiết khấu',[peL?nf(peL[1],1)+'x':'—','P/E cảng'],'P/E cảng '+(peL?nf(peL[1],1)+'x':'—')+(pe0?' (đầu kỳ '+nf(pe0[1],1)+'x, '+short(pe0[0])+')':''),","row('Định giá','P/E rổ 7 mã cảng',[peL?nf(peL[1],1)+'x':'—','P/E rổ 7 mã cảng'],'P/E '+(peL?nf(peL[1],1)+'x':'—')+(pe0?' (đầu kỳ '+nf(pe0[1],1)+'x, '+short(pe0[0])+')':'')+'; chưa loại lãi chuyển nhượng một lần của GMD (~612 tỷ, tin 9T/2026)',")
open(p,'w',encoding='utf8').write(s)
