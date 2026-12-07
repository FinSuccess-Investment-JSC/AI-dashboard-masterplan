const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),M=require('../Cang-bien/app/port-authority.js');
const src=fs.readFileSync(path.join(__dirname,'../data/port-authority.js'),'utf8');
const D=JSON.parse(src.slice('window.PORT_AUTHORITY = '.length).replace(/;\s*$/,''));
const open=D.meta.open_calendar_month,flags=D.quality.documented_flags;
const A=Object.fromEntries(D.authorities.map(a=>[a.id,{...a,periods:D.periods}]));
const at=p=>D.periods.indexOf(p),last=at(D.meta.latest_closed_calendar_month);

// Tháng mở không có MoM/YoY.
assert.equal(M.mom(A.HAI_PHONG,at(open),open).why,'open');
assert.equal(M.yoy(A.HAI_PHONG,at(open),open,flags).why,'open');
// MoM/YoY đúng công thức trên tháng đã đóng.
const hp=A.HAI_PHONG.values;
assert.ok(Math.abs(M.mom(A.HAI_PHONG,last,open).v-(hp[last]/hp[last-1]-1))<1e-12);
assert.ok(Math.abs(M.yoy(A.HAI_PHONG,last,open,flags).v-(hp[last]/hp[last-12]-1))<1e-12);
// Thiếu số: Thái Bình trước 10/2025 không tính; tháng đầu có số không làm mẫu số MoM.
assert.equal(M.mom(A.THAI_BINH,at('2025-10'),open).why,'missing');
assert.equal(M.mom(A.THAI_BINH,at('2025-11'),open).why,'first');
assert.equal(M.mom(A.THAI_BINH,at('2025-12'),open).why,null);
assert.equal(M.yoy(A.THAI_BINH,last,open,flags).why,null);  // 11/2026 vs 11/2025, cả hai có số và không phải tháng đầu
assert.equal(M.yoy(A.THAI_BINH,at('2026-10'),open,flags).why,'first');  // kỳ so sánh 10/2025 là tháng đầu có số
assert.equal(M.yoy(A.THAI_BINH,at('2024-10'),open,flags).why,'none');  // chưa đủ 12 kỳ trước
assert.equal(M.yoy(A.NGHE_AN,last,open,flags).why,'missing');  // 11/2025 chưa có số
// Chuỗi bắt đầu 07/2026: tháng 08/2026 MoM bị loại, 09/2026 tính được.
for(const id of ['NGHE_AN','THUA_THIEN_HUE','QUY_NHON']){assert.equal(M.mom(A[id],at('2026-08'),open).why,'first');assert.notEqual(M.mom(A[id],at('2026-09'),open).v,null);}
// Đổi mức: Đồng Nai 11/2026 vs 11/2025 đi qua 07/2026 → không tính; TP.HCM 11/2026 vs 11/2025 sau 08/2025 → tính; TP.HCM 07/2026 vs 07/2025 đi qua 08/2025 → không tính.
assert.equal(M.yoy(A.DONG_NAI,last,open,flags).why,'break');
assert.equal(M.yoy(A.HO_CHI_MINH,last,open,flags).why,null);
assert.equal(M.yoy(A.HO_CHI_MINH,at('2026-07'),open,flags).why,'break');
assert.equal(M.yoy(A.HO_CHI_MINH,at('2025-08'),open,flags).why,'break');
// Chart tháng đủ bỏ tháng mở, giữ null, không đổi thành 0.
const cs=M.closedSeries(D.periods,A.THAI_BINH.values,open);
assert.equal(cs.periods.length,36);assert.equal(cs.periods.at(-1),'2026-11');assert.equal(cs.values[0],null);assert.equal(cs.values.filter(v=>v===0).length,0);
// Nhóm so sánh: 5 cảng vụ lớn nhất tháng đã đóng gần nhất, TP.HCM đứng đầu.
const top=M.topAt(Object.values(A),last,5);assert.equal(top.length,5);assert.equal(top[0].id,'HO_CHI_MINH');assert.equal(top[1].id,'HAI_PHONG');
assert.equal(M.shiftPeriod('2025-12',1),'2026-01');assert.equal(M.shiftPeriod('2026-01',-12),'2025-01');
console.log('PASS: port authority MoM/YoY guards, open month, series start, level shift, null gaps');
