/* Dầu khí · khung chuẩn Điện 4 tab (28/11/2026, DASHBOARD_WORKFLOW.md §42; thay khung 5 tab 26/11/2026).
   Tab lớn: Tổng quan ngành (.ov-nav: 00 Bản đồ ngành · 01 Triển vọng; Chuỗi giá trị bỏ 29/11/2026)
          · Bức tranh ngành (.pp-nav: 01 Thượng nguồn VN · 02 Khí & LNG · 03 Lọc dầu · 04 Phân phối xăng dầu
            · 05 Vận tải · 06 Dầu thô toàn cầu · 07 Dòng chảy thương mại (Geopolitical Energy Monitor, app/geo-core.js + geo-s1..s6.js gắn vào #of-mt2-geo-root) — buildPicture(), cây PICT;
            Chính sách là tab lớn riêng #mt4 với thanh con .pp-subnav: Luật Dầu khí 2026 · Kinh doanh xăng dầu & điều hành giá
            · Thuế xăng dầu · Xăng sinh học E10 · Quy hoạch điện VIII & LNG · Mới duyệt gần đây)
          · Tài chính ngành (#mt14, .pp-nav: 01 Tài chính ngành = app/oil-finance.js · 02 Doanh nghiệp niêm yết · 03 Định giá = app/peer-valuation.js)
          · Chủ đề nóng.
   Hai bước: (1) buildTab() dựng khung tạm cho #mt2, #mt4 như cũ để các hàm thêm chart (lngPrices, vnMonthly, opsCards…) có chỗ gắn;
   (2) buildPicture() DỜI thẻ vào câu hỏi đánh số theo PICT. Thẻ không nhân bản, không xóa: thẻ không còn chỗ vào details.of-rest ẩn.
   Deep-link: ?sub=<crude|upstream|gas|refining|retail|flows|geo>#mt2, ?sub=<law|price|tax|e10|plan|docs>#mt4 (tab Chính sách riêng, 28/11/2026; link cũ #mt2 tự chuyển),
   ?sub=<fin|listed|valuation>#mt14. Link cũ: #mt3 → #mt2; #mt4 (?sub=law…) → Bức tranh ngành › Chính sách; #mt5/#mt6/#mt8 → #mt1;
   ?sub=listed#mt1 → Tài chính ngành › 02; ?sub=total|compare#mt14 → 01|02. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
if (!$('#chCurve')) return;  // chỉ trang Dầu khí
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const block = id => $(`[data-block-id="${id}"]`);
const byCanvas = id => $('#' + id)?.closest('.card,.viz-block');

const GAP = t => `<p class="data-gap of-gap">${t}</p>`;
const TREE = {
  // 28/11/2026 (§42): Tổng quan chỉ 00 Bản đồ ngành · 01 Chuỗi giá trị; Doanh nghiệp niêm yết (.business-models) sang Tài chính ngành › 02.
  // Không có khối triển vọng (02 vị trí chu kỳ, 14 chế độ thị trường đã bỏ 26/11/2026) nên không có thẻ 02 Triển vọng. `sm` = dòng phụ trên thẻ.
  mt1: {label: 'Tổng quan ngành', title: 'Tổng quan ngành dầu khí', intro: 'Nhìn để hiểu ngành: chuỗi giá trị → cơ chế lợi nhuận từng khâu.', ov: true, subs: [
    {k: 'map', n: '00', t: 'Bản đồ ngành', sm: 'Hệ sinh thái, vòng đời dự án', d: 'Dòng dầu, dòng khí, dịch vụ và vận tải theo từng mắt xích có mã niêm yết; vị trí doanh nghiệp theo vòng đời dự án.', sel: [], ids: ['dau-khi-01', 'dau-khi-oc-life']},
    // 30/11/2026 (người dùng): bản đồ hệ thống khí + so sánh đường ống tách khỏi 00 thành sub-tab riêng; app/gas-map.js gắn vào #of-mt1-gasmap.
    {k: 'gasmap', n: '01', t: 'Hệ thống khí', sm: 'Mỏ → đường ống → hộ tiêu thụ, LNG', d: 'Bản đồ mỏ khí, đường ống, nhà máy xử lý, kho LNG và so sánh các tuyến ống theo bể.', ids: [], noGap: true, keep: true},  // keep: ngoại lệ §42.2 (người dùng 30/11/2026), sector-overview.js không gộp
    // 06/12/2026 (người dùng): thêm tab Hệ thống dầu ngay sau Hệ thống khí; app/oil-map.js gắn vào #of-mt1-oilmap, dữ liệu data/oil/oil-system.json.
    {k: 'oilmap', n: '02', t: 'Hệ thống dầu', sm: 'Mỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối', d: 'Bản đồ hệ thống cung cấp dầu: mỏ dầu, FPSO/FSO, luồng dầu thô, nhà máy lọc hóa dầu, kho cảng, phân phối xăng dầu và dự án mới.', ids: [], noGap: true, keep: true},
    // 29/11/2026 (người dùng): bỏ sub-tab 01 Chuỗi giá trị (thẻ năm kênh dau-khi-38 vào "Nội dung khác" ẩn, không xóa), thay bằng 01 Triển vọng
    // cùng khuôn Bán lẻ: ba biến, số mới nhất lấy từ dữ liệu trên trang (outlook()).
    {k: 'outlook', n: '03', t: 'Triển vọng', sm: 'Ba biến quyết định các quý tới', d: 'Ba biến cần theo dõi: số mới nhất, hàm ý với doanh nghiệp, mốc cần kiểm tiếp.', ids: [], rest: true},
  ]},
  mt2: {label: 'Bức tranh ngành', title: 'Bức tranh ngành', intro: 'Theo khâu: thượng nguồn Việt Nam → khí & LNG → lọc dầu → phân phối → vận tải → dầu thô toàn cầu → dòng chảy thương mại.', subs: [
    {k: 'upstream', n: '01', t: 'Thượng nguồn VN', d: 'Sản lượng khai thác dầu và khí, chuỗi dự án và dòng khí đầu tiên.', ids: ['dau-khi-15', 'dau-khi-19'],
      gap: 'Chưa có chuỗi giá thuê và tỷ lệ sử dụng giàn khoan Đông Nam Á theo thời gian; thẻ PVD chỉ có số quý gần nhất doanh nghiệp công bố.'},
    {k: 'gas', n: '02', t: 'Khí & LNG', d: 'Khí vào bờ, LNG nhập khẩu và vị trí của PV GAS.', ids: ['dau-khi-16', 'dau-khi-17']},
    // 07/12/2026 (người dùng): Dầu thô toàn cầu theo bố cục Đầu vào – Sản xuất – Đầu ra, đứng ngay trước Lọc dầu.
    {k: 'crude', n: '03', t: 'Dầu thô toàn cầu', d: 'Cung OPEC+ và ngoài OPEC, cầu, tồn kho, Brent/WTI, đường cong kỳ hạn, vị thế quỹ.', ids: ['dau-khi-05', 'dau-khi-12', 'dau-khi-23', 'dau-khi-24', 'dau-khi-25', 'dau-khi-11', 'dau-khi-06', 'dau-khi-07', 'dau-khi-08', 'dau-khi-09', 'dau-khi-10', 'dau-khi-13'], canv: ['chFastPrice'], sel: ['.opec-drivers', '.inventory-group'], kpis: true, rest: true},
    {k: 'refining', n: '04', t: 'Lọc dầu', d: 'Crack spread Singapore và Mỹ, giá sản phẩm, cân đối hai nhà máy lọc dầu.', ids: ['dau-khi-singapore-crack', 'dau-khi-20', 'dau-khi-21', 'dau-khi-18'],
      gap: 'Biên lọc dầu thực tế của BSR không công bố theo tháng; crack Singapore so Dubai là proxy.'},
    {k: 'retail', n: '05', t: 'Phân phối xăng dầu', d: 'Giá bán lẻ trong nước theo kỳ điều hành.', ids: ['dau-khi-22'],
      gap: 'Chưa có chuỗi tiêu thụ xăng dầu thực tế theo tháng, cấu thành giá lịch sử theo kỳ điều hành, số dư Quỹ bình ổn toàn quốc và mức chiết khấu đại lý.'},
    {k: 'flows', n: '06', t: 'Vận tải', d: 'Nhu cầu vận chuyển, đội tàu, cước tàu dầu và hiệu quả PVT.', ids: ['dau-khi-37', 'dau-khi-41', 'dau-khi-40']},
    // 06/12/2026 (người dùng): thêm 07 Dòng chảy thương mại; nội dung do app/geo-core.js + geo-s1..s6.js dựng (GeoFlows), không có thẻ dời vào.
    {k: 'geo', n: '07', t: 'Dòng chảy thương mại', d: 'Geopolitical Energy Monitor: điểm nghẽn hàng hải, lưu lượng tàu, chuyển hướng tuyến, hoạt động cảng dầu khí.', ids: [], noGap: true},
  ]},
  // 27/11/2026 (người dùng chốt flow "ngành nhiều luật", BĐS làm mẫu): mỗi sub-tab là một văn bản, xếp theo khâu chuỗi giá trị
  // (thượng nguồn → phân phối → thuế → nhiên liệu → khí & LNG); tóm tắt 3–5 dòng và sub-tab "Mới duyệt gần đây" do app/oil-legal.js thêm.
  mt4: {label: 'Chính sách', title: 'Chính sách', intro: 'Mỗi sub-tab là một văn bản pháp lý lớn: tóm tắt, quy định trước và sau, tác động lên doanh nghiệp.', subs: [
    {k: 'law', n: '01', t: 'Luật Dầu khí 2026', d: 'Luật 10/2026/QH16, hiệu lực 01/03/2027: tác động ở đầu nguồn chu kỳ đầu tư.', ids: ['dau-khi-28']},
    {k: 'price', n: '02', t: 'Kinh doanh xăng dầu & điều hành giá', d: 'NĐ 83/2014 và sửa đổi, dự thảo nghị định thay thế; cơ chế điều hành giá.', canv: ['chPolicyPremium', 'chPolicyChange'], ids: ['dau-khi-27'], rest: true},
    {k: 'tax', n: '03', t: 'Thuế xăng dầu', d: 'Các mức thuế xăng dầu đang giảm và thời hạn.', ids: []},
    {k: 'e10', n: '04', t: 'Xăng sinh học E10', d: 'TT 50/2025/TT-BCT: E10 bắt buộc từ 01/06/2026.', ids: []},
    {k: 'plan', n: '05', t: 'Quy hoạch điện VIII & LNG', d: 'QĐ 768/QĐ-TTg: nhu cầu khí cho phát điện đến 2030.', ids: []},
    {k: 'docs', n: '06', t: 'Mới duyệt gần đây', d: 'Văn bản mới thông qua, mới hiệu lực, dự thảo đang trình.', ids: []},
  ]},
};
// 28/11/2026 (§42) Chính sách từng là sub-tab 07 của Bức tranh ngành; cùng ngày người dùng: "dầu khí để tab chính sách riêng mà" → 5 tab lớn như §35.
const ROUTES = [['mt1', 'Tổng quan ngành'], ['mt2', 'Bức tranh ngành'], ['mt4', 'Chính sách'], ['mt14', 'Tài chính ngành'], ['mt7', 'Chủ đề nóng']];
const ALIAS = {mt3: 'mt2', mt5: 'mt1', mt6: 'mt1', mt8: 'mt1', mt10: 'mt2'};
const POL = ['law', 'price', 'tax', 'e10', 'plan', 'docs'];
const POL_ALIAS = {lng: 'plan'};  // khóa cũ §35 "Quy hoạch khí & LNG"
// Khóa sub-tab cũ → [tab lớn, sub-tab mới] (link ?sub= của khung 5 tab).
const SUB_ROUTE = {mt1: {listed: ['mt14', 'listed'], chain: ['mt1', 'map']},mt14: {total: ['mt14', 'fin'], compare: ['mt14', 'listed']}};
// Đường đi chuẩn từ (hash, ?sub=, ?pol=) cũ hoặc mới → {key, sub, pol}.
function route(raw, sub, pol) {
  let key = ALIAS[raw] || raw; if (!ROUTES.some(r => r[0] === key)) key = 'mt1';
  if (POL_ALIAS[sub]) sub = POL_ALIAS[sub];
  // Link cũ ?sub=policy&pol=…#mt2 và ?sub=<văn bản>#mt2 về tab Chính sách riêng.
  if (key === 'mt4' || (key === 'mt2' && (POL.includes(sub) || sub === 'policy'))) return {key: 'mt4', sub: POL.includes(sub) ? sub : (POL.includes(pol) ? pol : POL[0])};
  const hit = SUB_ROUTE[key]?.[sub]; if (hit) return {key: hit[0], sub: hit[1]};
  return {key, sub, pol};
}

function style() {
  const st = el('style'); st.id = 'oil-frame-style';
  st.textContent = `.of-lead{margin:6px 0 4px;font-size:14px;line-height:1.6;color:#3B4256}.of-lead b{color:#1F2A5C}.of-lead b.neg{color:#B3303F}.of-lead b.pos{color:#17784A}
.dv-row.dv-total{border-bottom:2px solid #DCE1EE}.dv-row.dv-total .dv-l b{font-weight:800}.dv-row.dv-total .dv-bar{opacity:1}
.dv{margin:10px 0 4px}.dv-axis{display:grid;grid-template-columns:260px 1fr;margin-bottom:4px}.dv-axis{position:relative}.dv-axis span{font:600 11.5px Inter,sans-serif;color:#9AA1BC}
.dv-axis{display:flex;justify-content:space-between;padding-left:276px}.dv-g{margin:12px 0 4px;font:700 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#2938A8}
.dv-row{display:grid;grid-template-columns:260px minmax(0,1fr);gap:16px;align-items:center;min-height:44px;border-bottom:1px solid #F0F2F8}
.dv-l b{display:block;font:600 14px/1.3 Inter,sans-serif;color:#1F2A5C}.dv-l small{font-size:12px;color:#6B7392}
.dv-track{position:relative;height:28px}.dv-zero{position:absolute;left:50%;top:-8px;bottom:-8px;border-left:1.5px solid #C9CEE0}
.dv-bar{position:absolute;top:6px;height:16px;border-radius:4px}.dv-bar.neg{background:#E5484D;opacity:.8;border-radius:4px 0 0 4px}.dv-bar.pos{background:#2BB673;opacity:.85;border-radius:0 4px 4px 0}
.dv-v{position:absolute;top:4px;font:700 13.5px Inter,sans-serif;font-style:normal}.dv-v.neg{color:#B3303F}.dv-v.pos{color:#17784A}
.dv-note{margin:12px 0 0;font-size:12.5px;color:#6B7392}
@media (max-width:900px){.dv-row{grid-template-columns:1fr}.dv-axis{padding-left:0}}
.of-ops-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:12px 0 4px}
.of-ops-i{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border:1px solid #E6E9F2;border-radius:12px;background:#FAFBFE}
.of-ops-i span{font:600 12.5px Inter,sans-serif;color:#6B7392}.of-ops-i b{font:700 26px/1.15 Inter,sans-serif;color:#1F2A5C}.of-ops-i b small{font:600 13px Inter,sans-serif;color:#6B7392;margin-left:4px}.of-ops-i em{font-style:normal;font-size:12px;color:#6B7392}
.tx2{margin:10px 0 6px;font-size:13px}.tx2-head,.tx2-row{display:grid;grid-template-columns:190px minmax(0,1fr);gap:16px;align-items:center}
.tx2-head{height:40px}.tx2-axis{position:relative;height:100%;border-bottom:1px solid #DCE1EE}.tx2-axis span{position:absolute;bottom:6px;transform:translateX(-50%);font:600 12px Inter,sans-serif;color:#7A84A6}
.tx2-row{min-height:64px;border-bottom:1px solid #F0F2F8}.tx2-lane{position:relative;height:64px}
.tx2-bar{position:absolute;top:8px;bottom:8px;display:flex;flex-direction:column;justify-content:center;padding:0 10px;border-radius:9px;overflow:hidden;white-space:nowrap;background:#E8ECFB;border-left:4px solid #2938A8}
.tx2-bar b{font:700 13px Inter,sans-serif;color:#1F2A5C;overflow:hidden;text-overflow:ellipsis}.tx2-bar small{font-size:11.5px;color:#5A6385;overflow:hidden;text-overflow:ellipsis}.tx2-bar small a{color:#2938A8}
.tx2-bar.e10{background:#E7F7EF;border-left-color:#2BB673;right:0;width:auto!important}
.of-group{grid-column:1/-1;margin:18px 0 -4px;padding-top:14px;border-top:1px solid #E6E9F2}
.of-group h3{margin:0;font:700 20px/1.3 Inter,system-ui,sans-serif;color:#1F2A5C}.of-group p{margin:4px 0 0;font-size:13.5px;color:#6B7392}
.of-body>.kpis+.of-group{border-top:0;padding-top:0}
/* Thang chữ thống nhất cho Dầu khí (26/11/2026): tiêu đề thẻ 16 · chữ thường 14 · chú thích 12.5; ba màu chữ */
body[data-oil-frame] .majorpane{--of-t1:#1F2A5C;--of-t2:#3B4256;--of-t3:#6B7392}
body[data-oil-frame] .majorpane :is(.chart-title,.card>h3,.card>h4,.card .research-detail>h3,.research-fold>summary,.business-model h3,.opec-drivers h3,.sectionhead h2.sec,.of-section h2){font:700 16px/1.35 Inter,system-ui,sans-serif!important;color:var(--of-t1)!important;letter-spacing:-.005em}
body[data-oil-frame] .majorpane :is(.business-models>h2,.research-roadmap>h2,.section>h2,.sectionhead h2){font:700 20px/1.3 Inter,system-ui,sans-serif!important;color:var(--of-t1)!important}
body[data-oil-frame] .majorpane :is(.card p,.card li,.card td,.research-detail p,.business-model p,.tx-mech,.tx-who,.gt-lab b){font-size:14px!important;line-height:1.55!important;color:var(--of-t2)!important}
body[data-oil-frame] .majorpane :is(.card th,.chart-sub,.note,.source-note,.research-caption,.srcrow,.srcrow a,.pw-src,.card small,.gt-lab small,.gt-name small,.tx-k,.ct-period label,.cts-legend button){font-size:12.5px!important;line-height:1.5!important;color:var(--of-t3)!important}
body[data-oil-frame] .majorpane .card th{font-weight:600!important}
body[data-oil-frame] .majorpane :is(.card td b,.card p b,.tx-ch,.gt-name b){color:var(--of-t1)!important}
body[data-oil-frame] .majorpane .card [style*="font-size:12.5px"]{font-size:14px!important;color:var(--of-t2)!important}
body[data-oil-frame] .majorpane .comparison-heading h2:not(#fs-x):not(#fs-y){color:#fff!important;background:none!important;box-shadow:none!important;padding:0!important;display:block!important;margin:4px 0 0!important}
body[data-oil-frame] #of-mt14-listed .of-body>.company-trend{margin:0}
:root[data-theme=dark] body[data-oil-frame] .majorpane{--of-t1:#F3F5FF;--of-t2:#C9CFEA;--of-t3:#A9B1D6}
.gt{margin:12px 0 8px;font-size:13px}
.gt-head,.gt-row{display:grid;grid-template-columns:200px minmax(0,1fr) 230px;gap:16px;align-items:center}
.gt-head{height:46px}.gt-axis{position:relative;height:100%;border-bottom:1px solid #DCE1EE}
.gt-axis span{position:absolute;bottom:6px;transform:translateX(-50%);font:600 12px Inter,sans-serif;color:#7A84A6}
.gt-now{position:absolute;top:0;bottom:0;border-left:2px dashed #E5484D;opacity:.7;z-index:0;pointer-events:none}.gt-nowh{position:absolute;top:2px;transform:translateX(-50%);font:700 10.5px Inter,sans-serif;font-style:normal;color:#E5484D;background:#FDECEE;padding:1px 6px;border-radius:6px;white-space:nowrap}

.gt{position:relative;overflow:hidden}
.gt-tbd{font:600 12px Inter,sans-serif;color:#7A84A6}
.gt-row{min-height:58px;border-bottom:1px solid #F0F2F8}
.gt-name b{display:block;font:700 14px/1.3 Inter,sans-serif;color:#1F2A5C}.gt-name small{color:#7A84A6;font-size:12px}
.gt-lane{position:relative;height:58px;background:repeating-linear-gradient(90deg,transparent 0 calc(100%/6 - 1px),#F0F2F8 calc(100%/6 - 1px) calc(100%/6))}
.gt-pin{position:absolute;top:50%;display:flex;align-items:center;gap:8px;transform:translateY(-50%);z-index:1}
.gt-pin .gt-dot{transform:translateX(-50%);flex:none}
.gt-pin.left{flex-direction:row-reverse;transform:translate(calc(-100% + 0px),-50%)}.gt-pin.left .gt-dot{transform:translateX(50%)}.gt-pin.left .gt-lab{text-align:right}
.gt-pin.tbd{position:static;transform:none}.gt-pin.tbd .gt-lab{white-space:normal}.gt-pin.tbd .gt-dot{transform:none}
.gt-lab{display:flex;flex-direction:column;white-space:nowrap;line-height:1.3}.gt-lab b{font:600 13px Inter,sans-serif;color:#1F2A5C}.gt-lab small{font-size:11.5px;color:#6B7392}
.gt-dot{display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(31,42,92,.15),0 3px 8px -2px rgba(31,42,92,.35)}
.gt-dot.on{background:#2BB673}.gt-dot.next{background:#2938A8}.gt-dot.tbd{background:#B4BAD0}
.gt-key{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;font-size:12px;color:#5A6385}.gt-key span{display:inline-flex;align-items:center;gap:6px}.gt-key .gt-dot{width:10px;height:10px}
@media (max-width:900px){.gt-head,.gt-row{grid-template-columns:110px minmax(0,1fr) 70px;gap:8px}.gt-lab small{display:none}}
:root[data-theme=dark] .gt-name b,:root[data-theme=dark] .gt-lab b{color:#F3F5FF}:root[data-theme=dark] .gt-row{border-color:#2A2A2A}
.tx-flow{display:grid;grid-template-columns:170px minmax(0,1fr);gap:0 26px;align-items:stretch;margin:10px 0 8px}
.tx-src{position:relative;align-self:center;display:flex;flex-direction:column;gap:4px;padding:18px 16px;border-radius:16px;color:#fff;background:linear-gradient(150deg,#2938A8,#6C5CE7 60%,#59C5C8);box-shadow:0 10px 26px -10px rgba(41,56,168,.55)}
.tx-src b{font:700 16px/1.25 Inter,sans-serif}.tx-src small{color:#EEF0FF!important;font-size:12px}.tx-src .tx-k{color:#DDE3FF}
.tx-k{display:block;font:700 10px/1 Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8A93B8;margin-bottom:3px}
.tx-rows{position:relative;display:grid;gap:10px;padding-left:22px;border-left:2px dashed #C9C3F5}
.tx-row{position:relative;display:grid;grid-template-columns:150px minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:center;padding:12px 14px;border:1px solid #E6E8F4;border-radius:12px;background:#fff;transition:box-shadow .2s,transform .2s}
.tx-row:hover{box-shadow:0 6px 18px -8px rgba(41,56,168,.3);transform:translateX(2px)}
.tx-row::before{content:'';position:absolute;left:-23px;top:50%;width:22px;border-top:2px dashed #C9C3F5}
.tx-row::after{content:'';position:absolute;left:-28px;top:calc(50% - 4px);width:8px;height:8px;border-radius:50%;background:#A78BFA}
.tx-ch{font:700 14px/1.3 Inter,sans-serif;color:#1F2A5C}.tx-ch b{font-weight:700}
.tx-mech{font-size:13px;line-height:1.5;color:#3B4256}.tx-who{font-size:13px;line-height:1.45;color:#1F2A5C}
.tx-dir{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.45;padding:8px 10px;border-radius:10px}
.tx-dir i{font-style:normal;font-size:11px;line-height:1.6}
.tx-row.neg{border-left:4px solid #E5484D}.tx-row.neg .tx-dir{background:#FDECEE;color:#A1252B}
.tx-row.pos{border-left:4px solid #2BB673}.tx-row.pos .tx-dir{background:#E7F7EF;color:#17784A}
.tx-row.mix{border-left:4px solid #A78BFA}.tx-row.mix .tx-dir{background:#F1EDFF;color:#5B4FD6}
@media (max-width:900px){.tx-flow{grid-template-columns:1fr;gap:12px}.tx-row{grid-template-columns:1fr}.tx-rows{padding-left:14px}.tx-row::before{width:14px;left:-15px}.tx-row::after{left:-20px}}
:root[data-theme=dark] .tx-row{background:var(--card);border-color:var(--line)}:root[data-theme=dark] .tx-ch,:root[data-theme=dark] .tx-who{color:#F3F5FF}:root[data-theme=dark] .tx-mech{color:#A9B1D6}
/* 28/11/2026: thanh .of-nav tự chế bỏ; giao diện .ov-nav/.pp-nav/.pp-* ở app/sector-frame.css (một bản cho mọi ngành).
   Ở đây chỉ còn thanh con của 07 Chính sách (.pp-subnav, kiểu viên thuốc như Dien/app/power-policy.css) và lưới thẻ trong câu hỏi. */
.dk-pol .pp-subnav{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 8px;margin:0 0 12px;scrollbar-width:thin}
.dk-pol .pp-subnav button{flex:0 0 auto;font:500 12.5px/1.2 Inter,system-ui,sans-serif;padding:7px 12px;border-radius:999px;border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);cursor:pointer;white-space:nowrap}
.dk-pol .pp-subnav button[aria-selected=true]{background:#E8ECFB;border-color:#2938A8;color:#1D2678;font-weight:700}
.pp-panel>.of-body{margin:0 0 12px}.pp-panel>.of-body:last-child{margin-bottom:4px}.pp-panel>.of-gap{margin:0 0 10px}
.pp-pane>.of-rest,.pp-pane .of-next{margin-top:8px}
:root[data-theme=dark] .dk-pol .pp-subnav button{background:#161616;border-color:#2A2A2A;color:#B4BBDD}:root[data-theme=dark] .dk-pol .pp-subnav button[aria-selected=true]{background:#2938A8;color:#fff}
.of-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-end;margin:4px 0 12px;padding:10px 0;border-bottom:1px solid var(--line,#e3e7f0)}
.of-head h2{margin:0;font-size:24px}.of-head .of-k{font:500 13px Inter,sans-serif;color:var(--muted,#7a8399);margin-right:8px}.of-head p{margin:4px 0 0;color:var(--ink2,#3b4256)}
.of-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.of-body>*{min-width:0;margin:0!important}
.of-body>.of-wide,.of-body>.of-gap,.of-body>details,.of-body>.kpis,.of-body>.research-grid,.of-body>table,.of-body>.tablewrap{grid-column:1/-1}
@media (max-width:900px){.of-body{grid-template-columns:minmax(0,1fr)}}
.of-body>.of-span{grid-column:1/-1}
.of-body .ct-switch{display:flex!important;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin:6px 0 2px!important}
.of-body .ct-switch .ct-main{margin:0 0 0 auto!important;order:2}.of-body .ct-switch .ct-period{order:1;margin:0!important}
.of-body .ct-canvas{margin-top:4px}
.of-body>.card{padding:18px 20px 12px!important}
.of-body>.card .chart-title{margin-bottom:4px!important}
.of-body .cts-legend{margin:6px 0 0!important}
.of-body .pw-src,.of-body .chart-source,.of-body .source-note,.of-body .srcrow{margin-top:6px!important;padding-top:6px!important}
.of-body>.card::after{margin-top:2px!important}
.of-body .card,.of-body .card *{min-width:0}.of-body canvas{max-width:100%!important}
.of-body>.card{display:flex;flex-direction:column;align-self:stretch}
.of-body>.card .chart{position:relative;width:100%;height:300px!important;min-height:0!important;flex:none}
.of-gap{padding:10px 12px;border:1px dashed var(--line,#d6dbe8);border-radius:10px;color:var(--muted,#6b7280);font-size:13px}
.of-rest{display:none!important}.of-next{display:inline-flex;align-items:center;gap:6px;margin:24px 0 0;padding:9px 18px;border:1px solid #C9D0EC;border-radius:999px;background:#fff;color:#2938A8;font:600 13.5px Inter,sans-serif;cursor:pointer;box-shadow:0 1px 2px rgba(31,42,92,.06);transition:.2s}.of-next:hover{background:#2938A8;color:#fff;border-color:#2938A8;box-shadow:0 4px 12px rgba(41,56,168,.2)}.of-pane .research-roadmap>h2{display:none}.of-hidden-legacy{display:none!important}`;
  document.head.append(st);
}

function wideIfTable(n) {
  if (!n.matches?.('.card')) return;
  const charts = n.querySelectorAll('[id^="ch"]').length;
  if (charts > 1 || (!charts && !n.querySelector('canvas,svg') && n.querySelector('table'))) n.classList.add('of-wide');
}

function buildTab(key) {
  const def = TREE[key], pane = $(`.majorpane[data-tab="${key}"]`);
  if (!pane) return;
  const legacy = [...pane.children];
  // Người dùng bỏ 26/11/2026: ghi chú độ tin cậy (04), thẻ biên phân phối (26), hai ô phân tích AI (02, 14).
  if (key === 'mt1') $$('.research-roadmap').forEach(n => { n.hidden = true; n.classList.add('of-hidden-legacy'); });  // 02/12/2026: bản đồ 3 cột cũ thay bằng app/oil-chain.js
  ['dau-khi-04', 'dau-khi-26', 'dau-khi-02', 'dau-khi-14'].forEach(id => $$(`[data-block-id="${id}"]`).forEach(n => { n.hidden = true; n.classList.add('of-hidden-legacy'); }));
  const sec = el('section', 'section of-section');
  const brief = key === 'mt1' && $('#dataBrief'); if (brief) sec.append(brief);
  // Tổng quan (def.ov): thanh .ov-nav chuẩn Điện (số 00, 01 · tiêu đề · dòng phụ). #mt2, #mt4: khung tạm, buildPicture() dựng lại.
  const nav = el('div', def.ov ? 'ov-nav' : 'of-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', def.title); sec.append(nav);
  const used = new Set();
  const subs = def.subs.map((s, i) => {
    const b = def.ov ? el('button', 'tabbtn ov-tab', `<span>${s.n}</span>${s.t}<small>${s.sm}</small>`) : el('button', 'of-tab', `<span class="of-n">${String(i + 1).padStart(2, '0')}</span><b>${s.t}</b>`);
    b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = s.k; b.id = `of-${key}-${s.k}-tab`;
    if (s.keep) b.dataset.ovKeep = '1';
    const p = el('div', 'pane-subpane of-pane' + (def.ov ? ' ov-pane' : '')); p.id = `of-${key}-${s.k}`; p.dataset.sub = s.k; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', p.id);
        const body = el('div', 'of-body'); p.append(body);
    if (s.kpis) { const k = $('.majorpane[data-tab="mt2"] .kpis'); if (k) { body.append(k); used.add(k); } }
    const put = n => { if (!n || used.has(n) || [...used].some(u => u.contains?.(n))) return; body.append(n); used.add(n); wideIfTable(n); };
    (s.canv || []).forEach(c => put(byCanvas(c)));
    (s.sel || []).forEach(q => $$(q).forEach(n => { put(n); n.classList.add('of-wide'); }));
    s.ids.forEach(id => put(block(id)));
    if (s.gap) body.insertAdjacentHTML('beforeend', GAP(s.gap));
    if (!body.children.length && !s.noGap) body.insertAdjacentHTML('beforeend', GAP('Chưa có dữ liệu cho mục này.'));
    // Nút "Tiếp: …" do buildPicture() thêm cho Bức tranh ngành; khung tạm #mt2, #mt4 và Tổng quan không cần.
    nav.append(b); sec.append(p);
    b.addEventListener('click', () => open(key, s.k, true));
    return {s, b, p, body};
  });
  // Phần còn lại của tab cũ: thẻ có data-block-id chưa dời + khối nội dung khác. Không xóa: gom vào "Nội dung khác".
  const restHost = subs.find(x => x.s.rest) || subs[0];
  const restItems = [];
  legacy.forEach(n => {
    if (sec.contains(n)) return;
    if (n.matches('.sectionhead')) { n.classList.add('of-hidden-legacy'); return; }
    if (n.matches('.pane-subtabs,.supply-tabs,.world-subtabs,[role=tablist]')) { n.classList.add('of-hidden-legacy'); return; }
    // Chỉ giữ khối có dữ liệu (thẻ, chart, bảng); câu dẫn/đường dẫn của bố cục cũ bỏ.
    if (n.matches?.('.of-hidden-legacy')) return;
    if (n.matches?.('[data-block-id]') || n.querySelector?.('[data-block-id],canvas,table,svg')) restItems.push(n);
  });
  if (restItems.length) {
    const d = el('details', 'research-fold of-rest of-wide'); d.append(el('summary', '', 'Nội dung khác của tab cũ'));
    const box = el('div', 'research-detail'); restItems.forEach(n => { n.hidden = false; n.querySelectorAll('[hidden]').forEach(h => { if (h.matches('.supply-pane,.pane-subpane,[role=tabpanel]')) h.hidden = false; }); box.append(n); });
    d.append(box); restHost.body.append(d);
    // Tab con cũ rỗng (khung sub-tab không còn card nào) thì ẩn.
    box.querySelectorAll('.supply-pane,.pane-subpane').forEach(x => { if (!x.querySelector('[data-block-id],canvas,svg,table,.card')) x.classList.add('of-hidden-legacy'); });
    if (!box.querySelector('[data-block-id],canvas,svg,table,.card')) d.remove();
  }
  pane.replaceChildren(sec);
  // Thẻ lẻ đứng một mình trước khối rộng (hoặc cuối) thì trải hết hàng, tránh nửa trang trống.
  subs.forEach(({body}) => { let run = []; const flush = () => { if (run.length % 2) run.at(-1).classList.add('of-span'); run = []; };
    [...body.children].forEach(n => { const wide = n.matches('.of-wide,.of-gap,details,.kpis,.research-grid,table,.tablewrap') || getComputedStyle(n).gridColumnEnd === '-1'; if (wide) flush(); else run.push(n); }); flush(); });
  TABS[key] = subs;
  [100, 600, 1500].forEach(t => setTimeout(() => { window.dispatchEvent(new Event('resize')); $$('.of-body canvas').forEach(c => { const ch = window.Chart?.getChart?.(c); if (ch && c.offsetParent) ch.resize(); }); }, t));
}
const TABS = {};
// key 'mt4' = thanh con của Bức tranh ngành › 07 Chính sách (TABS.mt4 trỏ vào nút .pp-subnav); khóa văn bản ở mt2 cũng về đây.
function open(key, sub, push) {
  if (key === 'mt2' && (POL.includes(sub) || POL_ALIAS[sub])) { open('mt4', POL_ALIAS[sub] || sub, push); return; }
  if (key === 'mt14' && sub === 'valuation') { const vb = $('#of-mt14-valuation-tab'); if (!vb) return;
    // 01/12/2026: pane 01/02 không còn cùng cha với nút 03 (script bố cục dời đi) nên peer-valuation.js không ẩn được → ẩn ở đây trước khi mở 03.
    (TABS.mt14 || []).forEach(x => { x.b.setAttribute('aria-selected', 'false'); x.b.classList.remove('active'); x.b.tabIndex = -1; x.p.hidden = true; });
    vb.click(); return; }  // sub-tab do peer-valuation.js tự thêm
  const subs = TABS[key]; if (!subs) return;
  const hit = subs.find(x => x.s.k === sub) || subs[0];
  subs.forEach(x => { const on = x === hit; x.b.setAttribute('aria-selected', String(on)); x.b.classList.toggle('active', on); x.b.tabIndex = on ? 0 : -1; x.p.hidden = !on; });
  if (push) { const u = new URL(location.href);
    u.searchParams.set('sub', hit.s.k); u.searchParams.delete('pol'); u.hash = key;
    history.replaceState(null, '', u.pathname + u.search + u.hash); }
  // Thanh con cuộn ngang (điện thoại): đưa nút đang chọn vào giữa khung nhìn, nhất là khi vào bằng ?sub=crude (nút thứ 6).
  { const nv = hit.b.parentElement; if (nv && nv.scrollWidth > nv.clientWidth + 2) { const r = hit.b.getBoundingClientRect(), n = nv.getBoundingClientRect(); nv.scrollLeft += (r.left - n.left) - (n.width - r.width) / 2; } }
  if (key === 'mt14' && hit.s.k === 'rsflow' && !hit.p.dataset.rsBuilt) { hit.p.dataset.rsBuilt = '1'; try { window.RSFlow?.build(hit.p.querySelector('.of-body'), window.RS_FLOW?.oil); } catch (e) { console.error(e); } }
  if (key === 'mt2' && hit.s.k === 'geo') window.GeoFlows?.onShow?.();
  setTimeout(() => { window.dispatchEvent(new Event('resize')); hit.p.querySelectorAll('canvas').forEach(c => { const ch = window.Chart?.getChart?.(c); if (ch && c.offsetParent) ch.resize(); }); }, 30);
}

/* ===== Bức tranh ngành theo khung chuẩn Điện (28/11/2026, DASHBOARD_WORKFLOW.md §42) =====
   Mỗi sub-tab: .pp-head (+ "Dữ liệu mới nhất" tính từ chính các chuỗi của sub-tab) · .pp-kpis 2–4 ô số · .pp-flow Đầu vào → Sản xuất → Đầu ra
   · tiêu đề khâu .pp-stage · câu hỏi đánh số .pp-panel (.pp-main chart trả lời chính → .pp-sup1 chart phụ → .pp-more xem thêm).
   Thẻ được DỜI từ khung tạm (buildTab mt2/mt4), không nhân bản; chart ở sub-tab khác thì đặt thẻ dẫn a.th-link.
   Ô số: ô .kpi có sẵn trên trang (['old', nhãn]) hoặc ô tính từ đúng chuỗi dữ liệu chart trong sub-tab dùng (SECTOR_DAILY, OIL_PUBLIC,
   SHIPPING_DAILY) — không nhập tay số mới. Mục trong items: {stage} · {q, id, main, sup, more, gap} · L(href, tiêu đề, mô tả). */
const L = (href, t, s) => ({link: [href, t, s]});
const PICT = [
  // 08/12/2026 (người dùng, prompt sub-tab 01): flow 4 khâu Dự án & đầu tư → Khai thác → Dịch vụ khoan → Đầu ra dầu thô.
  // Bảng dự án dau-khi-19 → timeline #up-projects; chart năm dau-khi-15 + tháng #chVnOutputM → hai thẻ #up-oil, #up-gas (Tháng/Quý/Năm/YTD/TTM/Mùa vụ, YoY; app/oil-output.js);
  // bốn thẻ thị trường giàn → hai cụm #rig-supply, #rig-perf (app/pvd-rigs.js); #chExpCrude → #up-export (app/oil-upstream.js). Thẻ cũ không xóa, vào details.of-rest ẩn.
  {k: 'upstream', t: 'Thượng nguồn VN', goal: 'Dự án dầu khí mới, sản lượng khai thác dầu và khí trong nước, dịch vụ khoan và xuất khẩu dầu thô.',
    kpis: [['old', 'Khai thác dầu thô'], ['cus', 'exp_crude', 'Xuất khẩu dầu thô']],
    asof: {cus: ['exp_crude'], nso: ['crude_output', 'gas_output']},
    flow: [['inv', 'Dự án & đầu tư', 'Dự án dầu khí mới, mốc dòng dầu, dòng khí đầu tiên'], ['prod', 'Khai thác', 'Sản lượng dầu thô và khí tự nhiên trong nước'], ['rig', 'Dịch vụ khoan', 'Lịch hợp đồng giàn PVD, thị trường giàn quốc tế'], ['out', 'Đầu ra dầu thô', 'Xuất khẩu dầu thô']],
    items: [
      {stage: 'inv'},
      {q: 'Các dự án dầu khí mới đưa dòng dầu, dòng khí đầu tiên vào khi nào?', id: 'projects', main: ['#up-projects']},
      L('#of-mt4-law', 'Luật Dầu khí 2026', 'Phân cấp cho Petrovietnam, ưu đãi mỏ cận biên: tác động ở đầu nguồn chu kỳ đầu tư'),
      {stage: 'prod'},
      {q: 'Sản lượng khai thác dầu thô trong nước đang tăng hay giảm?', id: 'output', main: ['#up-oil']},
      {q: 'Sản lượng khai thác khí tự nhiên đang tăng hay giảm?', id: 'gasout', main: ['#up-gas']},
      {stage: 'rig'},
      {q: 'Giàn khoan của PVD có được thuê kín không?', id: 'rigs', main: ['#pvd-gantt', '#pvd-cover']},
      {q: 'Thị trường giàn khoan ngoài khơi thế giới đang thắt chặt hay nới lỏng?', id: 'rigmkt', main: ['#rig-supply', '#rig-perf']},
      {stage: 'out'},
      {q: 'Xuất khẩu dầu thô đang tăng hay giảm, đơn giá bình quân ra sao?', id: 'export', main: ['#up-export'], sup: ['#chTrCrudeExp']},
    ]},
  {k: 'gas', t: 'Khí & LNG', goal: 'Khí nội địa vào bờ, giá và hạ tầng LNG, nhu cầu khí, nhập khẩu LPG và hiệu quả kinh doanh của PV GAS.',
    kpis: [['sd', 'lng_jkm', 'LNG châu Á (JKM)'], ['sd', 'henry_hub', 'Khí Mỹ (Henry Hub)'], ['cus', 'imp_lpg', 'Nhập khẩu khí hóa lỏng (LPG, LNG)']],
    asof: {sd: ['lng_jkm', 'henry_hub'], cus: ['imp_lpg']},
    // 08/12/2026 (prompt nâng cấp, mục SUB-TAB 02): 3 nhóm A Khí nội địa · B LNG · C Nhu cầu & hiệu quả; chart mới ở app/gas-lng.js (data/oil-gas.js).
    // Thẻ cũ rời bố cục (không xóa, vào details.of-rest ẩn): dau-khi-16 (cột chồng khí ẩm + LNG → thay bằng #chGasLanded, hai chuỗi không cộng),
    // #chLngSpread (→ #chGasBench: thêm TTF, LNG Nhật, chênh lệch, YoY, tháng/quý), #chImpLpg (→ #chLpgImp), #chGoRes + #chGoMargin (→ #chGoFin một thẻ có bộ lọc).
    flow: [['dom', 'A · Khí nội địa', 'Khí vào bờ, nguồn khí theo khu vực'], ['lng', 'B · LNG', 'Giá LNG và benchmark, kho Thị Vải'], ['out', 'C · Nhu cầu & hiệu quả', 'Điện khí, LPG, kết quả kinh doanh GAS']],
    items: [
      {stage: 'dom'},
      {q: 'Khí trong nước vào bờ và LNG nhập khẩu thay đổi thế nào qua các năm?', id: 'gasvol', main: ['#chGasLanded']},
      {q: 'Nguồn khí PM3 CAA (cấp cho Cà Mau và Malaysia) đang giữ hay suy giảm?', id: 'pm3', main: ['#chGasPm3']},
      {stage: 'lng'},
      {q: 'LNG nhập khẩu đắt hay rẻ so với các benchmark khí?', id: 'lng', main: ['#chGasBench']},
      {q: 'Việt Nam nhập bao nhiêu LNG, từ nước nào?', id: 'lngimp', main: ['#chTrLng']},
      {q: 'Kho LNG Thị Vải đang mở rộng công suất đến đâu?', id: 'thivai', main: ['#of-ops-thivai']},
      {stage: 'out'},
      // 04/12/2026 (người dùng): ĐẦU RA làm lại theo nhu cầu khí → cơ cấu lợi nhuận → GAS Earnings Monitor (app/gas-output.js).
      // Thẻ cũ dau-khi-17 (vị thế PV GAS, mẫu số khác nhau) và #of-ops-gas (KPI một quý) không xóa, vào details.of-rest ẩn.
      // 07/12/2026 (người dùng): bỏ 2.5 nguồn khí nội địa ĐNB, 2.6 mảng tạo lợi nhuận GAS, 2.9 giá năng lượng tham chiếu, 2.10 LNST khác cùng kỳ (thẻ không xóa, vào details.of-rest ẩn).
      {raw: '#go-kpi-demand'},
      {q: 'Nhu cầu khí từ các nhà máy điện khí đang tăng hay giảm?', id: 'gopower', main: ['#chGoPower']},
      {q: 'Nhập khẩu khí đốt hóa lỏng (LPG, LNG) đang tăng hay giảm, từ đâu?', id: 'lpg', main: ['#chLpgImp'], sup: ['#chTrGasImp'], more: ['#chTrGasHs']},
      {raw: '#go-kpi-earn'},
      {q: 'Doanh thu, lợi nhuận và biên lợi nhuận GAS qua các quý ra sao?', id: 'gores', main: ['#chGoFin']},
      L('#of-mt4-plan', 'Nhu cầu khí cho phát điện đến 2030', 'Quy hoạch điện VIII điều chỉnh: nhiệt điện LNG và khí trong nước'),
    ]},
  {k: 'crude', t: 'Dầu thô toàn cầu', goal: 'Cung – cầu, tồn kho và giá dầu thế giới: biến đầu vào chung của mọi khâu trong ngành.',
    kpis: [['old', 'Brent spot'], ['wb'], ['old', 'Tồn kho dầu thô Mỹ']],
    asof: {sd: ['brent', 'wti', 'crude_stock', 'cushing', 'us_production', 'wti_curve', 'wti_cot', 'opec_capacity', 'top_producers', 'world_demand']},
    // 08/12/2026 (người dùng, prompt nâng cấp Dầu khí mục SUB-TAB 03): NGUỒN CUNG → NHU CẦU → CÂN BẰNG → TỒN KHO → GIÁ & KỲ VỌNG.
    // Thẻ #oc-* do app/oil-crude.js dựng (data/oil-crude.js + SECTOR_DAILY). Thẻ cũ thay thế (không xóa, vào "Nội dung khác của tab cũ"):
    // #of-contrib-supply/#of-contrib-demand → chế độ "Đóng góp YoY" của #oc-supply/#oc-demand; #chSDCombo → #oc-balance (tháng/quý/năm);
    // .inventory-overview, dau-khi-06 (tuần cuối tháng), dau-khi-10 Cushing → #oc-stocks, #oc-spr; dau-khi-24 Brent năm → #oc-price; dau-khi-13 → #oc-cot.
    // Tồn kho xăng, distillate (dau-khi-07, dau-khi-08) chuyển sang Lọc dầu (prompt IV.4): bỏ khỏi đây, thẻ dẫn bên dưới.
    flow: [['sup', 'Nguồn cung', 'Sản lượng theo nước, công suất dự phòng OPEC, dầu Mỹ'], ['dem', 'Nhu cầu', 'Tiêu thụ dầu theo khu vực'],
      ['bal', 'Cân bằng', 'Cung − cầu, EIA sửa dự báo'], ['inv', 'Tồn kho', 'Tồn kho thương mại Mỹ, SPR, Cushing'], ['px', 'Giá & kỳ vọng', 'Brent/WTI, đường cong kỳ hạn, vị thế quỹ']],
    items: [
      {stage: 'sup'},
      {q: 'Nước nào đang kéo nguồn cung dầu tăng hoặc giảm?', id: 'supply', main: ['#oc-supply']},
      {q: 'OPEC còn bao nhiêu công suất dự phòng để bù gián đoạn?', id: 'spare', main: ['dau-khi-12']},
      {q: 'Sản lượng dầu Mỹ và số giàn khoan đang đi lên hay đi xuống?', id: 'usprod', main: ['#oc-us']},
      {stage: 'dem'},
      {q: 'Cầu dầu tăng hay giảm, ở khu vực nào?', id: 'demand', main: ['#oc-demand']},
      {q: 'Nhu cầu từng loại sản phẩm dầu ở các nước lớn thay đổi ra sao?', id: 'jddemand', main: ['#chJdDemand']},
      {stage: 'bal'},
      {q: 'Thị trường dầu đang dư cung hay thiếu cung?', id: 'sd', main: ['#oc-balance']},
      {q: 'EIA đang sửa dự báo cung cầu và giá dầu theo hướng nào?', id: 'revision', main: ['#oc-revision']},
      {stage: 'inv'},
      {q: 'Tồn kho dầu thô thương mại Mỹ đang tích lũy hay rút xuống?', id: 'stock', main: ['#oc-stocks']},
      {q: 'Kho dự trữ chiến lược và Cushing thay đổi ra sao?', id: 'spr', main: ['#oc-spr']},
      {q: 'Tồn kho dầu ở Nhật, Hàn, Ấn và châu Âu đang tăng hay giảm?', id: 'jdstock', main: ['#chJdStocks']},
      {link: ['#dk-q-prodstock', 'Tồn kho xăng và distillate Mỹ', 'Tồn kho sản phẩm lọc dầu theo dõi cùng crack spread', 'Lọc dầu', 'refining']},
      {stage: 'px'},
      {q: 'Giá Brent, WTI và chênh lệch giữa hai loại dầu đang ở đâu?', id: 'brent', main: ['#oc-price']},
      {q: 'Thị trường kỳ hạn đang định giá dầu tương lai thấp hơn hay cao hơn hiện tại?', id: 'curve', main: ['dau-khi-11'], more: ['#oc-spreads']},
      {q: 'Quỹ đầu cơ đang đặt cược giá dầu tăng hay giảm?', id: 'cot', main: ['#oc-cot']},
    ]},
  // 04/12/2026 (người dùng): làm lại cả sub-tab thành Vietnam Refinery Intelligence — thẻ do app/oil-refinery.js dựng (vùng chờ #rf-stage),
  // các thẻ cũ (dau-khi-18 "70% nhu cầu", dau-khi-20/singapore-crack, #chImpCrude, #of-ops-bsr) không xóa, vào details.of-rest ẩn như quy ước.
  {k: 'refining', t: 'Lọc dầu', goal: 'Vietnam Refinery Intelligence: nguyên liệu → công suất và vận hành → sản phẩm → crack spread → hiệu quả BSR.',
    kpis: [], rf: true,
    asof: {sd: ['singapore_cracks', 'diesel', 'gasoline', 'distillate_stock'], cus: ['imp_crude']},
    // 07/12/2026 (người dùng): bố cục Đầu vào – Sản xuất – Đầu ra. 08/12/2026 (prompt nâng cấp mục SUB-TAB 04): tách 5 khâu
    // Nguyên liệu → Công suất & vận hành → Sản phẩm → Crack spread → Hiệu quả BSR; thêm sản lượng xăng dầu sản xuất trong nước (Cục Thống kê).
    flow: [['in', 'Nguyên liệu', 'Dầu thô nhập khẩu, Brent – Dubai'], ['ops', 'Công suất & vận hành', 'Công suất, sản lượng, lịch bảo dưỡng hai nhà máy'],
      ['prod', 'Sản phẩm', 'Sản lượng xăng dầu trong nước, tồn kho sản phẩm'], ['crack', 'Crack spread', 'Chênh lệch giá sản phẩm và dầu thô'],
      ['bsr', 'Hiệu quả BSR', 'Doanh thu theo sản phẩm, biên gộp, tồn kho']],
    items: [
      {stage: 'in'},
      {q: 'Nhập khẩu dầu thô cho lọc dầu đang tăng hay giảm?', id: 'crudeimp', main: ['#chRfImport']},
      {q: 'Dầu thô nhập khẩu đến từ nước nào?', id: 'crudesrc', main: ['#chTrCrudeImp']},
      {q: 'Giá dầu chuẩn Brent và Dubai chênh nhau bao nhiêu?', id: 'brentdubai', main: ['#chRfBrentDubai']},
      {stage: 'ops'},
      {q: 'Hai nhà máy đang vận hành ở mức nào so với công suất thiết kế?', id: 'assets', main: ['#rf-assets']},
      {q: 'Khi nào các nhà máy dừng để bảo dưỡng?', id: 'outage', main: ['#rf-outage']},
      {stage: 'prod'},
      {q: 'Sản lượng xăng dầu sản xuất trong nước đang tăng hay giảm?', id: 'vnoutput', main: ['#chRfVnOutput']},
      {q: 'Tồn kho sản phẩm đang thắt chặt hay dư?', id: 'prodstock', main: ['#chRfStock']},
      {stage: 'crack'},
      {q: 'Crack spread đang nới rộng hay thu hẹp?', id: 'crack', main: ['#chRfCrack']},
      {stage: 'bsr'},
      {q: 'Sản phẩm nào đóng góp doanh thu và biên gộp lớn nhất?', id: 'product', main: ['#chRfProduct']},
      {q: 'Crack thị trường chuyển thành biên lợi nhuận BSR ra sao?', id: 'margin', main: ['#chRfMargin']},
      {q: 'BSR đang giữ bao nhiêu ngày tồn kho?', id: 'invbsr', main: ['#chRfInvBsr']},
    ]},
  // 08/12/2026 (nâng cấp tab 05): flow 4 khâu Nguồn cung → Nhu cầu → Phân phối → Giá bán & economics. Thẻ mới do app/fuel-tracker.js dựng:
  // #fuel-supply-card (5.1), #fuel-impx-card (5.2, gộp #fuel-imp-card + #fuel-ipx-card), #fuel-demand-card (5.6), #fuel-margin-card (5.13), #fuel-bogbal-card (5.14);
  // #fuel-net-card gộp vào #fuel-store-card (chế độ Tăng ròng). Thẻ cũ không xóa, rơi vào details.of-rest ẩn.
  {k: 'retail', t: 'Phân phối xăng dầu', goal: 'Vietnam Fuel Distribution Tracker: nguồn cung (sản xuất, nhập khẩu, xuất khẩu), chỉ báo nhu cầu, phân phối của Petrolimex và PVOIL, giá bán và hiệu quả.',
    kpis: [['fuel', 'net'], ['fuel', 'imp'], ['fuel', 'ipx'], ['fuel', 'ret']],
    asof: {sd: ['retail_fuel'], cus: ['imp_fuel']},
    flow: [['in', 'Nguồn cung', 'Sản xuất trong nước, nhập khẩu, xuất khẩu, giá nhập khẩu'], ['dem', 'Nhu cầu', 'Tiêu thụ theo Bộ Công Thương, chỉ báo vận tải và sản xuất'], ['prod', 'Phân phối', 'Sản lượng, kênh bán và cửa hàng của PLX, OIL'], ['out', 'Giá bán & economics', 'Giá thế giới, giá bán lẻ, biên gộp, Quỹ bình ổn']],
    items: [
      {stage: 'in'},
      {q: 'Nguồn cung xăng dầu đến từ sản xuất trong nước hay nhập khẩu?', id: 'fuelsupply', main: ['#fuel-supply-card']},
      {q: 'Nhập khẩu xăng dầu thành phẩm và giá nhập khẩu đang thế nào?', id: 'fuelimp', main: ['#fuel-impx-card']},
      {q: 'Xăng dầu nhập khẩu đến từ nước nào?', id: 'fuelsrc', main: ['#chTrFuelImp']},
      {stage: 'dem'},
      {q: 'Tiêu thụ xăng dầu trong nước là bao nhiêu?', id: 'fuelcons', main: ['#fuel-bal-card']},
      {q: 'Hoạt động vận tải và sản xuất có đang kéo nhu cầu nhiên liệu tăng?', id: 'fueldemand', main: ['#fuel-demand-card']},
      {stage: 'prod'},
      {q: 'Petrolimex và PVOIL bán bao nhiêu, cơ cấu ra sao?', id: 'fuelvol', main: ['#fuel-vol-card'], sup: ['#fuel-mix-card']},
      {q: 'Mạng lưới cửa hàng xăng dầu đang mở rộng thế nào?', id: 'fuelstore', main: ['#fuel-store-card']},
      {stage: 'out'},
      {q: 'Giá xăng dầu thế giới đang diễn biến ra sao?', id: 'fuelworld', main: ['#fuel-world-card']},
      {q: 'Giá bán lẻ trong nước đang được điều hành thế nào?', id: 'retail', main: ['#fuel-retail-card']},
      L('#of-mt4-tax', 'Thuế và cấu thành giá xăng dầu', 'Các sắc thuế đang áp dụng và thời hạn giảm thuế; chưa có chuỗi lịch sử cấu thành giá theo kỳ điều hành'),
      {q: 'Biên lợi nhuận gộp của Petrolimex và PVOIL thay đổi thế nào?', id: 'fuelmargin', main: ['#fuel-margin-card']},
      {q: 'Quỹ bình ổn giá tại doanh nghiệp đang dư hay âm?', id: 'fuelbog', main: ['#fuel-bogbal-card'], sup: ['#fuel-bog-card']},
    ]},
  // 08/12/2026 (prompt nâng cấp Vận tải): flow Nhu cầu vận chuyển → Nguồn cung tàu → Cước và chi phí → Hiệu quả PVT.
  // Thẻ mới do app/oil-jodi.js (JODI) và app/oil-shipping.js dựng; thẻ cũ dau-khi-40 (Saudi/Kuwait) và #chTankerIdx (BDTI/BCTI) không xóa,
  // vào details.of-rest ẩn vì #chJdCrudeExp, #chFlTanker thay thế. Chi phí (giá bunker) chưa có nguồn miễn phí ổn định nên gộp vào khâu Cước.
  {k: 'flows', t: 'Vận tải', goal: 'Nhu cầu vận chuyển dầu khí, nguồn cung tàu, cước tàu dầu và hiệu quả kinh doanh của PVT.',
    kpis: [['hz', 'hormuz', 'Tàu dầu qua Hormuz'], ['hz', 'bab_el_mandeb', 'Tàu dầu qua Bab el-Mandeb'], ['bdti']],
    asof: {sd: ['hormuz', 'bab_el_mandeb', 'middle_east_crude_exports'], em: ['bdti', 'bcti']},
    flow: [['in', 'Nhu cầu vận chuyển', 'Xuất khẩu dầu thô, sản phẩm, LNG và LPG'], ['ship', 'Nguồn cung tàu', 'Đội tàu dầu thế giới, đội tàu PVT'],
      ['rate', 'Cước và chi phí', 'Chỉ số BDTI/BCTI, cước theo phân khúc'], ['out', 'Hiệu quả PVT', 'Doanh thu, lợi nhuận gộp so với cước']],
    items: [
      {stage: 'in'},
      {q: 'Xuất khẩu dầu thô của các nước lớn đang tăng hay giảm?', id: 'mex', main: ['#chJdCrudeExp']},
      {q: 'Nhu cầu tàu sản phẩm: xuất khẩu xăng, diesel, jet đang thay đổi ra sao?', id: 'prodexp', main: ['#chJdProdExp']},
      {q: 'Thương mại LNG và LPG bằng đường biển đang tăng hay giảm?', id: 'gastrade', main: ['#chJdGasTrade']},
      {q: 'Khối lượng dầu khí Việt Nam xuất nhập khẩu đang tăng hay giảm?', id: 'vntrade', main: ['#chTrVolume']},
      // 07/12/2026 (người dùng): bỏ hai thẻ lượt tàu Hormuz, Bab el-Mandeb ở đây (thẻ dau-khi-37, dau-khi-41 vào details.of-rest ẩn), trỏ sang tab Dòng chảy thương mại.
      {link: ['?sub=geo#mt2', 'Lượt tàu qua Hormuz, Bab el-Mandeb và các eo khác', 'Số lượt tàu từng eo theo ngày, loại tàu, mức cơ sở các năm trước', 'tab Bức tranh ngành › Dòng chảy thương mại', 'geo']},
      {stage: 'ship'},
      {q: 'Đội tàu dầu thế giới tăng nhanh hay chậm?', id: 'fleet', main: ['#chFlFleet']},
      {q: 'PVT có bao nhiêu tàu, ở phân khúc nào?', id: 'pvtfleet', main: ['#chFlPvtFleet']},
      {stage: 'rate'},
      {q: 'Cước tàu dầu đang tăng hay giảm?', id: 'tanker', main: ['#chFlTanker'], more: ['#chFlSegRates']},
      {stage: 'out'},
      {q: 'Cước tàu dầu chuyển thành lợi nhuận của PVT ra sao?', id: 'pvt', main: ['#chFlPvt']},
    ]},
  // 08/12/2026 (tinh gọn tab 07): một khung theo luồng Điểm nghẽn → Lưu lượng → Chuyển hướng → Hoạt động cảng → Thương mại thực tế (app/geo-s1.js);
  // trade: [selector thẻ…] dời thẻ của module khác (vd JODI dầu/LNG theo quốc gia, mục 7.9–7.11) vào khâu E qua GeoFlows.adoptTrade.
  {k: 'geo', t: 'Dòng chảy thương mại', goal: 'Tàu qua các điểm nghẽn hàng hải, thay đổi giữa các tuyến và hoạt động tại cảng dầu khí, theo dữ liệu AIS của IMF PortWatch (Geopolitical Energy Monitor).', geo: true, items: [], trade: ['#chJdCrudeImp', '#chJdLngImp', '#chJdShift']},
  {k: 'policy', t: 'Chính sách', goal: 'Mỗi mục là một văn bản pháp lý lớn: tóm tắt, quy định trước và sau, tác động lên doanh nghiệp.', policy: true,
    asof: {sd: ['retail_fuel', 'vn_power_daily']}},
];

// Ngày dữ liệu và ô số tính từ chuỗi gốc (cùng nguồn với chart trong sub-tab).
const nfv = (v, d = 0) => v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const dmy = s => { const [y, m, d] = s.split('-'); return d ? `${d}/${m}/${y}` : `${m}/${y}`; };
const today = () => new Date().toISOString().slice(0, 10);
function asOf(spec) {
  const S = window.SECTOR_DAILY?.sources || {}, P = window.OIL_PUBLIC || {}, E = window.SHIPPING_DAILY?.eastmoney?.series || {}, t = today(), ds = [];
  (spec.sd || []).forEach(k => (S[k]?.records || []).forEach(r => { if (r.date && !r.estimate && r.date <= t) ds.push(r.date); }));
  (spec.cus || []).forEach(k => ds.push(...Object.keys(P.customs?.series?.[k] || {})));
  (spec.nso || []).forEach(k => ds.push(...Object.keys(P.nso?.series?.[k] || {})));
  (spec.em || []).forEach(k => { const r = E[k]?.records?.at(-1); if (r) ds.push(r[0]); });
  const best = ds.filter(d => d <= t).sort().at(-1);
  return best ? dmy(best) : '';
}
const arrow = v => v > 0 ? '▲' : v < 0 ? '▼' : '■';
const pct = (a, b) => b ? (a / b - 1) * 100 : null;
const sgn = (v, d = 0) => (v > 0 ? '+' : v < 0 ? '−' : '') + nfv(Math.abs(v), d);
// Bản ghi gần nhất có ngày ≤ (ngày cuối − 365 ngày), để so cùng kỳ.
const yearAgo = (rec, date, get = r => r.date) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 365); const k = d.toISOString().slice(0, 10); let hit = null; for (const r of rec) { if (get(r) <= k) hit = r; else break; } return hit; };
function kpiTile(label, value, delta, sub) {
  const k = el('div', 'kpi dk-kpi'); k.innerHTML = `<div class="label l">${label}</div><div class="value v">${value}</div><div class="delta">${delta}</div><div class="sub s">${sub}</div>`; return k;
}
function makeKpi(spec, oldTiles) {
  const [kind, key, label] = spec, S = window.SECTOR_DAILY?.sources || {}, A = (u, t) => u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t;
  if (kind === 'old') return oldTiles.find(t => (t.querySelector('.label')?.textContent || '').trim().startsWith(key)) || null;
  if (kind === 'wb') {  // cân bằng cung – cầu năm hiện tại (EIA STEO), cùng chuỗi chart 1.1
    { const t = window.OilCrude?.kpi?.('balance'); if (t) return t; }  // 08/12/2026: cùng cách tính chart 3.7 (app/oil-crude.js, bình quân theo số ngày)
    const src = S.world_balance, y = +today().slice(0, 4), r = src?.records?.find(x => x.year === y); if (!r) return null;
    return kpiTile(`Cung − cầu ${y}${r.estimate ? 'E' : ''}`, sgn(r.balance, 2), r.balance >= 0 ? 'dư cung' : 'thiếu cung', `triệu thùng/ngày · ${A('https://www.eia.gov/outlooks/steo/', 'EIA STEO ' + (src.issue || ''))}`);
  }
  if (kind === 'cus') {  // Hải quan theo tháng, cùng chuỗi chart nhập/xuất khẩu
    const P = window.OIL_PUBLIC, v = P?.customs?.series?.[key], q = P?.customs?.series?.[key + '_q']; if (!v) return null;
    const ms = Object.keys(q || v).sort(), m = ms.at(-1), prev = (+m.slice(0, 4) - 1) + m.slice(4), mm = `T${+m.slice(5)}/${m.slice(0, 4)}`;
    const cur = q ? q[m] / 1000 : v[m], ago = q ? (q[prev] != null ? q[prev] / 1000 : null) : v[prev], ch = ago ? pct(cur, ago) : null;
    return kpiTile(`${label} ${mm}`, nfv(cur), ch == null ? 'chưa có số cùng kỳ' : `${arrow(ch)} ${sgn(ch)}% so cùng kỳ`, `${q ? 'nghìn tấn' : 'triệu USD'} · ${nfv(v[m])} triệu USD · ${A(P.customs.url, 'Hải quan')}`);
  }
  if (kind === 'sd') {  // giá khí: JKM (nối chuỗi lịch sử như chart 3.1), Henry Hub
    const live = S[key]?.records || [], cut = live[0]?.date || '9999';
    const rec = key === 'lng_jkm' ? [...(S.lng_jkm_history?.records || []).filter(r => r.date < cut), ...live] : live; if (!rec.length) return null;
    const r = rec.at(-1), a = yearAgo(rec, r.date), ch = a ? pct(r.value, a.value) : null;
    return kpiTile(label, nfv(r.value, 2), ch == null ? '' : `${arrow(ch)} ${sgn(ch)}% so cùng kỳ`, `USD/MMBtu · ${dmy(r.date)} · ${A(S[key].source_url, key === 'lng_jkm' ? 'ICE' : 'EIA')}`);
  }
  if (kind === 'crack') {  // crack gasoil Singapore − Dubai, cùng chuỗi chart 4.4
    const src = S.singapore_cracks, rec = (src?.records || []).filter(x => x.gasoil_crack != null); if (!rec.length) return null;
    const r = rec.at(-1), a = yearAgo(rec, r.date), ch = a ? r.gasoil_crack - a.gasoil_crack : null;
    return kpiTile('Crack gasoil Singapore', nfv(r.gasoil_crack, 1), ch == null ? 'gasoil 10ppm − Dubai' : `${arrow(ch)} ${sgn(ch, 1)} USD so cùng kỳ`, `USD/thùng · gasoil 10ppm − Dubai · ${dmy(r.date)} · ${A(src.source_url, 'nguồn')}`);
  }
  if (kind === 'fuel') return window.FuelTracker?.kpi(key) || null;  // 04/12/2026: tab 05 Vietnam Fuel Distribution Tracker
  if (kind === 'rf') {  // giá bán lẻ Petrolimex Vùng 1, cùng chuỗi chart 5.2
    const src = S.retail_fuel, rec = (src?.records || []).filter(x => x[key] != null); if (!rec.length) return null;
    const r = rec.at(-1), p = rec.at(-2), ch = p ? r[key] - p[key] : null;
    return kpiTile(label, nfv(r[key]), ch == null ? '' : `${arrow(ch)} ${sgn(ch)} đ so kỳ ${dmy(p.date).slice(0, 5)}`, `đồng/lít, Vùng 1 · kỳ ${dmy(r.date)} · ${A(r.article_url || src.source_url, 'Petrolimex')}`);
  }
  if (kind === 'hz') {  // tàu chở dầu qua eo biển, bình quân 7 ngày (IMF PortWatch), cùng chuỗi chart 6.2, 6.3
    const src = S[key], rec = (src?.records || []).filter(x => x.tanker != null); if (rec.length < 7) return null;
    const avg = xs => xs.reduce((s, x) => s + x.tanker, 0) / xs.length, r = rec.at(-1), now = avg(rec.slice(-7));
    const a = yearAgo(rec, r.date), i = a ? rec.indexOf(a) : -1, then = i >= 6 ? avg(rec.slice(i - 6, i + 1)) : null;
    return kpiTile(label, nfv(now, 1), then == null ? 'bình quân 7 ngày' : `cùng kỳ năm trước ${nfv(then, 1)}`, `tàu/ngày, bình quân 7 ngày đến ${dmy(r.date)} · ${A(src.source_url, 'IMF PortWatch')}`);
  }
  if (kind === 'bdti') {  // cước tàu dầu thô Baltic, cùng chuỗi chart 6.4
    const rec = window.SHIPPING_DAILY?.eastmoney?.series?.bdti?.records; if (!rec?.length) return null;
    const r = rec.at(-1), a = yearAgo(rec, r[0], x => x[0]), ch = a ? pct(r[1], a[1]) : null;
    return kpiTile('Cước tàu dầu thô (BDTI)', nfv(r[1]), ch == null ? '' : `${arrow(ch)} ${sgn(ch)}% so cùng kỳ`, `điểm · ${dmy(r[0])} · ${A('https://data.eastmoney.com/cjsj/hyzs_list_EMI00107668.html', 'Baltic Exchange qua East Money')}`);
  }
  return null;
}

function buildPicture() {
  const pane = $('.majorpane[data-tab="mt2"]'), polPane = $('.majorpane[data-tab="mt4"]'); if (!pane) return;
  const stage = [...pane.children];  // khung tạm của buildTab('mt2')
  const oldTiles = [...pane.querySelectorAll('.kpis .kpi')];
  // Đổi id khung tạm để sub-tab mới giữ id cũ (#of-mt2-<k>: link Chủ đề nóng, shortTitles, test).
  pane.querySelectorAll('[id^="of-mt2-"]').forEach(n => { n.id = 'dk-old-' + n.id; });
  const used = new Set();
  const pick = sel => {
    let n = /^dau-khi-/.test(sel) ? block(sel) : $(sel); if (!n) return null;
    if (!n.matches('.card,.viz-block,.inventory-group,.inventory-overview')) n = n.closest('.fs-share-host') || n.closest('.card') || n;
    if (used.has(n) || [...used].some(u => u.contains(n))) return null;
    used.add(n); n.hidden = false; n.classList.remove('of-span'); return n;
  };
  // Ô trong câu hỏi (như Dien/app/power-picture.js qpanel): .pp-main một chart · .pp-sup1 một chart · .pp-more (≥2 thẻ: grid two g2 pp-sup pp-more).
  // Khối không phải thẻ (ô tóm tắt tồn kho) trải hết hàng, không tính là chart.
  const slot = (cls, nodes) => { const xs = nodes.filter(Boolean); if (!xs.length) return null; const cards = xs.filter(n => n.matches('.card,.viz-block'));
    const g = el('div', (cls === 'pp-more' ? (cards.length > 1 ? 'grid two g2 pp-sup pp-more' : 'pp-sup1 pp-more') : cls) + ' of-body'); xs.forEach(n => g.append(n));
    xs.filter(n => !cards.includes(n)).forEach(n => n.classList.add('of-wide'));
    if (cards.length % 2) cards.at(-1).classList.add('of-span'); return g; };
  const qnum = {};  // id câu hỏi → [sub-tab, "4.2"] để ghi trên thẻ dẫn
  const sec = el('section', 'section of-section dk-picture');
  const nav = el('div', 'pp-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Bức tranh ngành'); sec.append(nav);
  const PIC = PICT.filter(s => !s.policy);
  const subs = PIC.map((s, i) => {
    const num = String(i + 1).padStart(2, '0');
    const b = el('button', 'tabbtn pp-tab', `<span>${num}</span>${s.t}`); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = s.k; b.id = `of-mt2-${s.k}-tab`;
    const p = el('div', 'pp-pane of-pane' + (s.policy ? ' dk-pol' : '')); p.id = `of-mt2-${s.k}`; p.dataset.sub = s.k; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', p.id);
    const d = asOf(s.asof || {});
    p.append(el('header', 'pp-head', `<div><span class="pp-k">${num}</span><h2>${s.t}</h2><p>${s.goal}</p></div><span class="pp-asof">${d ? 'Dữ liệu mới nhất: ' + d : ''}</span>`));
    nav.append(b); sec.append(p);
    b.addEventListener('click', () => open('mt2', s.k, true));
    b.addEventListener('keydown', e => { const dd = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!dd) return; e.preventDefault(); const j = (i + dd + PIC.length) % PIC.length; nav.children[j].click(); nav.children[j].focus(); });
    const g = el('section', 'grid kpis pp-kpis'); (s.kpis || []).forEach(sp => { const t = makeKpi(sp, oldTiles); if (t && !used.has(t)) { used.add(t); g.append(t); } }); if (g.children.length) p.append(g);
    if (s.rf) { const k = pick('#rf-kpis'); if (k) p.append(k); }  // 04/12/2026: hàng KPI + bộ lọc thời gian chung của Lọc dầu (app/oil-refinery.js)
    if (s.geo) { const gr = el('div', 'gf-root'); gr.id = 'of-mt2-geo-root'; p.append(gr);  // 06/12/2026: app/geo-core.js gắn Geopolitical Energy Monitor vào đây
      const tr = (s.trade || []).map(pick).filter(Boolean); if (tr.length) window.GeoFlows?.adoptTrade?.(tr);  // 08/12/2026: thẻ khâu E «Thương mại thực tế»
      return {s, b, p}; }
    const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Luồng ' + s.t.toLowerCase());
    bar.innerHTML = s.flow.map(([id, k, t], j) => `${j ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<a href="#dk-st-${s.k}-${id}" class="pp-flow-s"><small>${k}</small><b>${t}</b></a>`).join('');
    p.append(bar);
    const gap = $(`#dk-old-of-mt2-${s.k} .of-gap`);
    let qn = 0;
    s.items.forEach(it => {
      if (it.stage) { const f = s.flow.find(x => x[0] === it.stage); const h = el('div', 'pp-stage', `<span>${f[1]}</span><h3>${f[2]}</h3>`); h.id = `dk-st-${s.k}-${f[0]}`; p.append(h); return; }
      if (it.link) { const [href, t, sub, whereTxt, goSub] = it.link, tgt = href.slice(1);
        const where = whereTxt || (qnum[tgt] ? `${qnum[tgt][0]} › ${qnum[tgt][1]}` : 'tab Chính sách › ' + (TREE.mt4.subs.find(x => 'of-mt4-' + x.k === tgt)?.t || ''));
        const a = el('a', 'th-link', `<small>Xem ở ${where}</small><b>${t} →</b><span>${sub}</span>`); a.href = href;
        if (goSub) a.addEventListener('click', e => { e.preventDefault(); open('mt2', goSub, true); window.scrollTo({top: 0, behavior: 'instant'});
          if (tgt.startsWith('dk-q-')) setTimeout(() => document.getElementById(tgt)?.scrollIntoView({block: 'start'}), 120); });  // 08/12/2026: thẻ dẫn tới câu hỏi ở sub-tab khác thì cuộn tới đúng câu hỏi  // sang sub-tab khác của Bức tranh ngành không tải lại trang
        p.append(a); return; }
      if (it.raw) { const n = pick(it.raw); if (n) { n.classList.add('of-wide'); p.append(n); } return; }  // khối không đánh số câu hỏi (KPI, ghi chú dữ liệu)
      let main = (it.main || []).map(pick).filter(Boolean); const sup = (it.sup || []).map(pick).filter(Boolean), more = (it.more || []).map(pick).filter(Boolean);
      if (!main.length && sup.length) main = [sup.shift()];
      if (!main.length && more.length) main = [more.shift()];
      if (!main.length) return;
      qn++; const n = `${i + 1}.${qn}`; qnum['dk-q-' + it.id] = [s.t, n];
      const panel = el('section', 'pp-panel pp-q'); panel.id = 'dk-q-' + it.id;
      panel.innerHTML = `<header class="pp-ph"><span class="pp-num">${n}</span><div><h3>${it.q}</h3></div></header>`;
      panel.append(slot('pp-main', main));
      const s1 = slot('pp-sup1', sup); if (s1) panel.append(s1);
      const m1 = slot('pp-more', more); if (m1) panel.append(m1);
      if (it.gap && gap) { gap.hidden = false; panel.append(gap); }
      p.append(panel);
    });
    return {s, b, p};
  });
  // Phần còn lại của khung tạm: thẻ chưa dời (đã ẩn từ trước: trùng chart khác, người dùng bỏ 26/11/2026) và ô số không dùng. Không xóa: vào of-rest ẩn.
  const rest = [];
  const keep = n => { if (!n || used.has(n) || [...used].some(u => u.contains(n))) return;
    if (n.matches('.of-group,.of-gap,.of-next,.pp-head') || !(n.matches('[data-block-id],.card,.viz-block,.kpi') || n.querySelector('[data-block-id],.card,canvas,svg,table'))) return; rest.push(n); };
  oldTiles.forEach(keep);
  stage.forEach(root => root.querySelectorAll('.of-body').forEach(b => [...b.children].forEach(n => {
    if (n.matches('details.of-rest')) { [...(n.querySelector('.research-detail') || n).children].forEach(keep); return; }
    if (n.matches('.kpis')) return; keep(n); })));
  if (rest.length) { const d = el('details', 'research-fold of-rest'); const box = el('div', 'research-detail'); rest.forEach(n => box.append(n)); d.append(el('summary', '', 'Nội dung khác của tab cũ'), box); sec.append(d); }
  pane.replaceChildren(sec);
  TABS.mt2 = subs;
  window.GeoFlows?.mount?.($('#of-mt2-geo-root'));
  open('mt2', subs[0]?.s.k);  // mặc định = sub-tab đầu tiên (Thượng nguồn VN, từ 06/12/2026); ?sub=crude vẫn mở Dầu thô toàn cầu qua go()
  // Tab lớn Chính sách (#mt4): đầu trang kiểu sub-tab + thanh con văn bản (.pp-subnav).
  const ps = PICT.find(s => s.policy);
  if (polPane && ps) { const sp = el('section', 'section of-section dk-picture'); const p = el('div', 'pp-pane of-pane dk-pol'); p.id = 'of-mt2-policy';
    const d = asOf(ps.asof || {});
    p.append(el('header', 'pp-head', `<div><h2>${ps.t}</h2><p>${ps.goal}</p></div><span class="pp-asof">${d ? 'Dữ liệu mới nhất: ' + d : ''}</span>`));
    sp.append(p);
    if (window.OilPolicy) {  // 02/12/2026: tab Chính sách theo flow Điện (app/oil-policy.js); khối văn bản cũ giữ trong #dk-old-policy (ẩn) cho oil-legal.js
      const host = el('div'); host.id = 'oil-policy'; host.dataset.mounted = '1'; p.append(host);
      const old = el('div'); old.id = 'dk-old-policy'; old.hidden = true; [...polPane.children].forEach(n => old.append(n)); p.append(old);
      polPane.replaceChildren(sp); window.OilPolicy.mount(host);
    } else { buildPolicy(p, polPane); polPane.replaceChildren(sp); } }
}

// 07 Chính sách: dời 6 sub-tab văn bản của tab Chính sách cũ (#mt4, khung tạm buildTab) vào thanh con .pp-subnav.
// Giữ id #of-mt4-<k> và .of-body bên trong để app/oil-legal.js gắn tóm tắt, chart như trước.
function buildPolicy(p, polPane) {
  const sn = el('div', 'pp-subnav'); sn.setAttribute('role', 'tablist'); sn.setAttribute('aria-label', 'Chính sách'); p.append(sn);
  const items = TREE.mt4.subs.map(s => {
    const sp = $('#of-mt4-' + s.k); if (!sp) return null;
    const b = el('button', 'tabbtn', s.t); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = s.k; b.id = `of-mt4-${s.k}-tab`; b.setAttribute('aria-controls', sp.id); sp.setAttribute('aria-labelledby', b.id);
    b.addEventListener('click', () => open('mt4', s.k, true)); sn.append(b); p.append(sp);
    return {s, b, p: sp};
  }).filter(Boolean);
  // Phần còn lại của tab Chính sách cũ (nếu có) cũng dời theo; pane #mt4 để trống trong DOM (link #mt4 chuyển ở route()).
  polPane?.querySelectorAll('details.of-rest').forEach(d => p.append(d));
  TABS.mt4 = items; open('mt4', POL[0]);
}

// Tài chính ngành (#mt14) theo §42: .pp-nav đúng ba sub-tab 01 Tài chính ngành (app/oil-finance.js, số cộng gộp BCTC quý)
// · 02 Doanh nghiệp niêm yết (mô hình kinh doanh từng mã từ Tổng quan cũ + bảng so sánh, xu hướng theo kỳ) · 03 Định giá (peer-valuation.js tự thêm).
const FIN = {built: false};
function finBuild() {
  const mp = $('.majorpane[data-tab="mt14"]');
  if (FIN.built || !FIN.host || !window.OilFinance || !mp || mp.hidden || FIN.pane.hidden) return;
  FIN.built = true; window.OilFinance.build(FIN.host);
}
function financePane() {
  let p = $('.majorpane[data-tab="mt14"]');
  if (!p) { p = el('section', 'majorpane'); p.dataset.tab = 'mt14'; p.id = 'pane-mt14'; p.hidden = true; ($('.majorpane[data-tab="mt7"]') || $('.majorpane:last-of-type')).before(p); }
  const sec = el('section', 'section');
  sec.append(el('div', 'sectionhead', '<div><h2 class="sec">Tài chính ngành</h2><p>Số liệu tài chính của 12 doanh nghiệp dầu khí niêm yết: tổng hợp theo khâu, từng doanh nghiệp và định giá.</p></div>'));
  const host = el('div', 'of-fin'); host.id = 'dk-fin-root';
  const CMP_IDS = ['dau-khi-34', 'dau-khi-30', 'dau-khi-31', 'dau-khi-32', 'dau-khi-33', 'dau-khi-35'];  // thẻ cũ tab Key players (research-layout.js đã rút khỏi trang; còn thì dời vào 02)
  const fnav = el('div', 'pp-nav'); fnav.setAttribute('role', 'tablist'); fnav.setAttribute('aria-label', 'Tài chính ngành'); sec.append(fnav);
  const subs = [{k: 'fin', t: 'Tài chính ngành', d: 'Chỉ số cộng gộp của doanh nghiệp dầu khí niêm yết theo khâu (tổng tử số ÷ tổng mẫu số), từ BCTC hợp nhất quý.'},
    {k: 'listed', t: 'Doanh nghiệp niêm yết', d: 'So từng doanh nghiệp với nhau bằng chỉ tiêu đặc trưng ngành (biên, ROE, tiền ròng, tồn kho, khách trả trước…), xu hướng theo kỳ, số vận hành và mô hình kinh doanh. Định giá ở 03.'},
    {k: 'rsflow', t: 'Sức mạnh giá', d: 'Cổ phiếu dầu khí mạnh hay yếu hơn ngành và thị trường.'}].map((s, i) => {
    const num = String(i + 1).padStart(2, '0');
    const b = el('button', 'tabbtn pp-tab', `<span>${num}</span>${s.t}`); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = s.k; b.id = `of-mt14-${s.k}-tab`;
    const sp = el('div', 'pane-subpane pp-pane of-pane'); sp.id = `of-mt14-${s.k}`; sp.dataset.sub = s.k; sp.setAttribute('role', 'tabpanel'); sp.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', sp.id);
    sp.append(el('header', 'pp-head', `<div><span class="pp-k">${num}</span><h2>${s.t}</h2><p>${s.d}</p></div>`));
    const body = el('div', 'of-body'); sp.append(body); fnav.append(b); sec.append(sp);
    b.addEventListener('click', () => open('mt14', s.k, true));
    return {s, b, p: sp, body};
  });
  subs[0].body.append(host); host.classList.add('of-wide');
  const cb = subs[1].body, moved = new Set();
  const take = n => { if (!n || moved.has(n) || [...moved].some(m => m.contains(n))) return; const was = n.closest('.of-rest'); n.hidden = false; cb.append(n); moved.add(n);
    if (n.matches('.financial-comparison,.business-models') || n.querySelector('table')) n.classList.add('of-wide');
    if (was && !was.querySelector('[data-block-id],canvas,svg,table,.card')) was.remove(); };
  take($('.business-models'));  // 28/11/2026: từ Tổng quan › Doanh nghiệp niêm yết cũ (§42: doanh nghiệp niêm yết thuộc Tài chính ngành › 02)
  // 01/12/2026 (người dùng): 02 chỉ so sánh số, khối mô tả mô hình kinh doanh bị lặp → ẩn, không xóa.
  { const bm = cb.querySelector('.business-models'); if (bm) { bm.hidden = true; bm.classList.add('of-hidden-legacy'); } }  // sec chưa gắn vào trang nên phải tìm trong cb
  take($('.financial-comparison'));
  CMP_IDS.forEach(id => take(block(id)));
  if (!cb.children.length) cb.insertAdjacentHTML('beforeend', GAP('Chưa có dữ liệu so sánh doanh nghiệp.'));
  // 30/11/2026 (người dùng): chart xu hướng lên đầu, bảng so sánh giữa, mô hình kinh doanh cuối; số 12 mã từ OIL_FIN (app/oil-listed-data.js).
  { const fc = cb.querySelector('.financial-comparison'), tr = fc?.querySelector('.company-trend'), bm = cb.querySelector('.business-models');
    if (tr) { tr.classList.add('of-wide'); tr.style.gridColumn = ''; cb.prepend(tr); } if (fc) tr ? tr.after(fc) : cb.prepend(fc); if (bm) cb.append(bm);
    // 01/12/2026 (người dùng): 02 chỉ so sánh doanh nghiệp bằng chỉ tiêu đặc trưng ngành (app/oil-listed.js), định giá chỉ ở 03;
    // bảng cũ "So sánh tài chính & định giá" trộn hai thứ và lặp → ẩn, không xóa.
    if (fc) { fc.hidden = true; fc.classList.add('of-hidden-legacy'); }
    const note = fc?.querySelector('.comparison-source-body > p'), src = window.COMPANY_COMPARISON?.oil_source;
    if (note && src) note.innerHTML = `Nguồn: <a href="${src.url}" target="_blank" rel="noopener">${src.name}</a>, cùng bộ số với sub-tab 01 (12 mã, dựng ${esc((window.OIL_FIN?.built_at || '').slice(0, 10))}). Trung vị 5 năm bỏ ngày P/E hoặc P/B ≤ 0.`; }
  { let run = []; const flush = () => { if (run.length % 2) run.at(-1).classList.add('of-span'); run = []; };
    [...cb.children].forEach(n => { if (n.matches('.of-wide,.of-gap,details,table,.tablewrap')) flush(); else run.push(n); }); flush(); }
  p.replaceChildren(sec);
  FIN.host = host; FIN.pane = subs[0].p;
  // Sức mạnh giá luôn đứng cuối (sau Định giá do peer-valuation.js gắn thêm), đánh số theo vị trí.
  { const rb = subs[2].b; const renum = () => { if (rb !== fnav.lastElementChild) fnav.append(rb); [...fnav.children].forEach((x, i) => { const sp = x.querySelector('span'), w = String(i + 1).padStart(2, '0'); if (sp && sp.textContent !== w) sp.textContent = w; }); };
    new MutationObserver(renum).observe(fnav, {childList: true}); renum(); }
  TABS.mt14 = subs; open('mt14', 'fin');
  // 01/12/2026: bấm thẳng nút 03 (peer-valuation.js tự thêm) cũng phải ẩn pane 01/02 — script bố cục đã dời pane khỏi cha chung nên peer-valuation.js không ẩn được.
  fnav.addEventListener('click', e => { if (e.target.closest('[data-sub="valuation"]')) subs.forEach(x => { x.b.setAttribute('aria-selected', 'false'); x.b.classList.remove('active'); x.b.tabIndex = -1; x.p.hidden = true; }); });
  return host;
}

function nav() {
  const bar = $('.majortabbtn')?.parentElement; if (!bar) return;
  bar.replaceChildren();
  const syncUrl = key => { const u = new URL(location.href), cur = TABS[key]?.find(x => !x.p.hidden), pv = key === 'mt14' && $('#of-mt14-valuation:not([hidden])');
    if (cur) u.searchParams.set('sub', cur.s.k); else if (pv) u.searchParams.set('sub', 'valuation'); else u.searchParams.delete('sub');
    u.searchParams.delete('pol');
    u.hash = key; history.replaceState(null, '', u.pathname + u.search + u.hash); };
  const select = (key, hash) => {
    key = ALIAS[key] || key; if (!ROUTES.some(r => r[0] === key)) key = 'mt1';
    $$('.majorpane').forEach(p => { const on = p.dataset.tab === key; p.hidden = !on; p.classList.toggle('active', on); });
    [...bar.children].forEach(b => { const on = b.dataset.tab === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    if (key === 'mt14') finBuild();
    if (hash) syncUrl(key);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
    return key;
  };
  // Mở theo đường đi chuẩn (link cũ #mt4, ?sub=listed#mt1… được chuyển ở route()).
  const go = (raw, sub, pol, push) => { const r = route(raw, sub, pol); select(r.key, false); if (TABS[r.key] && r.sub) open(r.key, r.sub); if (push) syncUrl(r.key); return r; };
  ROUTES.forEach(([key, label], i) => {
    const b = el('button', 'majortabbtn', label); b.type = 'button'; b.dataset.tab = key; b.id = 'research-tab-' + key; b.setAttribute('role', 'tab');
    const p = $(`.majorpane[data-tab="${key}"]`); if (p) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', p.id); }
    b.addEventListener('click', () => { select(key, true); window.scrollTo({top: 0, behavior: 'instant'}); });
    b.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return; e.preventDefault();
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? ROUTES.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : ROUTES.length - 1)) % ROUTES.length; bar.children[j].click(); bar.children[j].focus(); });
    bar.append(b);
  });
  window.showMajorTab = k => go(k, null, null, true);
  window.OilFrame = {go: (k, sub, pol) => go(k, sub, pol, true), open};
  window.addEventListener('hashchange', () => { const u = new URL(location.href); go(location.hash.slice(1), u.searchParams.get('sub'), u.searchParams.get('pol'), true); });
  // Mở lần đầu theo URL; link cũ thì viết lại URL về dạng mới.
  const u0 = new URL(location.href), raw0 = location.hash.slice(1) || 'mt1', s0 = u0.searchParams.get('sub'), r0 = go(raw0, s0, u0.searchParams.get('pol'), false);
  if (location.hash && (raw0 !== r0.key || (s0 && s0 !== r0.sub))) syncUrl(r0.key);
  // Link trỏ vào thẻ đã dời: mở đúng tab lớn + sub-tab (+ mục Chính sách) rồi cuộn tới. Link "#mtN" cũ trong nội dung đi qua route().
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.matches('.re-lg-go')) return;
    const href = a.getAttribute('href').slice(1);
    if (/^mt\d+$/.test(href)) { e.preventDefault(); go(href, null, null, true); window.scrollTo({top: 0}); return; }
    const t = href && document.getElementById(href); if (!t || t.matches('.majorpane')) return;
    const pane = t.closest('.majorpane'), sub = t.closest('.of-pane,.pp-pane');
    if (!pane) return; e.preventDefault();
    select(pane.dataset.tab, false); if (sub) open(pane.dataset.tab, sub.dataset.sub, true); else syncUrl(pane.dataset.tab);
    setTimeout(() => t.scrollIntoView({behavior: 'smooth', block: 'start'}), 120);
  });
}

// Năm kênh truyền dẫn (dau-khi-38): vẽ sơ đồ cú sốc → kênh → ai chịu → chiều tác động; bảng gốc giữ trong "Xem bảng".
function channelDiagram() {
  const card = $('[data-block-id="dau-khi-38"]'), wrap = card?.querySelector('.tablewrap'); if (!wrap || card.querySelector('.tx-flow')) return;
  const rows = [...wrap.querySelectorAll('tbody tr')].map(tr => [...tr.cells].map(td => td.innerHTML)); if (!rows.length) return;
  const tone = t => /Tích cực/i.test(t) ? 'pos' : /Tiêu cực/i.test(t) ? 'neg' : 'mix';
  const icon = {pos: '▲', neg: '▼', mix: '◆'};
  const flow = el('div', 'tx-flow');
  flow.innerHTML = `<div class="tx-src"><span class="tx-k">Cú sốc</span><b>Gián đoạn vùng Vịnh</b><small>giá dầu &amp; dòng chảy</small></div>
  <div class="tx-rows">${rows.map(([ch, mech, who, dir]) => { const t = tone(dir.replace(/<[^>]+>/g, '')); return `<div class="tx-row ${t}">
    <div class="tx-ch">${ch}</div><div class="tx-mech">${mech}</div><div class="tx-who"><span class="tx-k">Ai chịu</span>${who}</div>
    <div class="tx-dir"><i>${icon[t]}</i>${dir}</div></div>`; }).join('')}</div>`;
  const d = el('details', 'dtable'); d.append(el('summary', '', 'Xem dạng bảng')); wrap.before(flow); wrap.replaceWith(d); d.append(wrap);
}

// Thanh sub-tab dính ngay dưới thanh tab chính khi cuộn.
function stickySub() {
  const set = () => { const m = $('nav.majortabs'); if (!m) return; const cs = getComputedStyle(m); const top = (parseFloat(cs.top) || 0) + m.offsetHeight + 4; document.documentElement.style.setProperty('--of-top', top + 'px'); };
  set(); window.addEventListener('resize', set); setTimeout(set, 1500);
}

// Chuỗi dự án khí (dau-khi-19): dòng thời gian dòng khí đầu tiên, chấm to theo trữ lượng; bảng gốc trong "Xem dạng bảng".
function gasTimeline() {
  const card = $('[data-block-id="dau-khi-19"]'), wrap = card?.querySelector('.tablewrap'); if (!wrap || card.querySelector('.gt')) return;
  const txt = n => n.textContent.replace(/\s+/g, ' ').trim(), num = t => { const m = t.match(/[\d.]+(?:,\d+)?/); return m ? +m[0].replace(/\./g, '').replace(',', '.') : null; };
  const when = t => { let m;
    if ((m = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return +m[3] + (+m[2] - .5) / 12;
    if ((m = t.match(/quý\s*(\d)\/(\d{4})/i))) return +m[2] + (+m[1] - .5) / 4;
    if ((m = t.match(/(\d{4})\s*[–-]\s*(\d{4})/))) return (+m[1] + +m[2] + 1) / 2;
    if ((m = t.match(/cuối\s*(\d{4})/i))) return +m[1] + .85;
    if ((m = t.match(/(\d{4})/))) return +m[1] + .5; return null; };
  const rows = [...wrap.querySelectorAll('tbody tr')].map(tr => { const c = [...tr.cells].map(txt); return {name: c[0], lot: c[1], res: num(c[2]), out: num(c[3]), first: c[4], capex: num(c[5]), t: when(c[4])}; });
  if (!rows.length) return;
  const now = 2026 + (10 + 26 / 30) / 12, y0 = 2026, y1 = 2032, X = t => ((Math.min(Math.max(t, y0), y1) - y0) / (y1 - y0) * 100).toFixed(2) + '%';
  const maxR = Math.max(...rows.map(r => r.res || 0)), size = r => r.res ? 12 + 30 * Math.sqrt(r.res / maxR) : 10;
  const f = v => v == null ? '—' : v.toLocaleString('vi-VN');
  rows.sort((a, b) => (a.t ?? 9999) - (b.t ?? 9999));
  const axis = [...Array(y1 - y0 + 1)].map((_, i) => `<span style="left:${X(y0 + i)}">${y0 + i}</span>`).join('');
  const box = el('div', 'gt');
  box.innerHTML = `<div class="gt-head"><div></div><div class="gt-axis">${axis}<i class="gt-nowh" style="left:${X(now)}">Hôm nay</i></div><div class="gt-tbd">Chưa có lịch</div></div>` +
    rows.map(r => { const st = r.t == null ? 'tbd' : (r.t <= now && /\d{1,2}\/\d{1,2}\/\d{4}/.test(r.first)) ? 'on' : 'next', d = size(r);  // 'on' chỉ khi có ngày cụ thể đã qua; mốc theo quý vẫn là sắp vận hành
      const dot = `<span class="gt-dot ${st}" style="width:${d}px;height:${d}px" title="${r.first}"></span>`;
      const lab = `<span class="gt-lab"><b>${r.first}</b><small>${r.res ? 'Trữ lượng ' + f(r.res) + ' tỷ m³' : 'Trữ lượng chưa công bố'}${r.out ? ' · ' + f(r.out) + ' tỷ m³/năm' : ''}${r.capex ? ' · ' + f(r.capex) + ' tr USD' : ''}</small></span>`;
      return `<div class="gt-row"><div class="gt-name"><b>${r.name}</b><small>${r.lot}</small></div>
      <div class="gt-lane"><i class="gt-now" style="left:${X(now)}"></i>${r.t != null ? `<span class="gt-pin ${r.t > 2029 ? 'left' : ''}" style="left:${X(r.t)}">${dot}${lab}</span>` : ''}</div>
      <div class="gt-tbd">${r.t == null ? `<span class="gt-pin tbd">${dot}${lab}</span>` : ''}</div></div>`; }).join('') +
    `<div class="gt-key"><span><i class="gt-dot on"></i>Đã có dòng khí</span><span><i class="gt-dot next"></i>Sắp vận hành</span><span><i class="gt-dot tbd"></i>Chưa có mốc chắc chắn</span><span>Chấm càng to, trữ lượng càng lớn</span></div>`;
  const d = el('details', 'dtable'); d.append(el('summary', '', 'Xem dạng bảng')); wrap.before(box); wrap.replaceWith(d); d.append(wrap);
  // Không gập: bỏ lớp "research-fold" bọc thẻ, hiện tiêu đề gốc.
  const unfold = () => card.querySelectorAll(':scope > details.research-fold').forEach(f => { const body = f.querySelector(':scope > .research-detail') || f; f.replaceWith(...[...body.childNodes].filter(n => n.tagName !== 'SUMMARY')); card.querySelectorAll('.research-repeated-heading').forEach(h => h.classList.remove('research-repeated-heading')); });
  unfold(); [800, 3000].forEach(t => setTimeout(unfold, t));
}

// Dầu thô toàn cầu: sắp theo 4 nhóm (Cung–cầu → Tồn kho → Giá → Dòng tiền đầu cơ); tách 2 chart cung cầu khỏi khối gộp cho to; bỏ chart Brent 24 tháng trùng với Brent so với WTI.
function crudeLayout() {
  const body = $('#of-mt2-crude .of-body'); if (!body || body.dataset.ofCrude) return; body.dataset.ofCrude = '1';
  const card = id => { const n = $('#' + id); return n && (n.closest('.fs-share-host') || n.closest('.card')); };
  // Móc cho app/crude-layout.js (06/12/2026): có window.CrudeLayout.run thì dùng bố cục mới, không thì chạy code cũ bên dưới.
  if (window.CrudeLayout && typeof window.CrudeLayout.run === 'function') { window.CrudeLayout.run({ $, $$, el, block, card, body }); return; }
  const wrap05 = block('dau-khi-05');
  const sd = card('chWorldSD'), gap = card('chWorldBalance');
  if (sd && wrap05) { const t = wrap05.querySelector('details'); if (t) sd.append(t); }
  const hide = n => { if (n) { n.hidden = true; n.classList.add('of-hidden-legacy'); } };
  const head = (t, d) => { const h = el('div', 'of-group of-wide', `<h3>${t}</h3>${d ? `<p>${d}</p>` : ''}`); return h; };
  const groups = [
    ['Cung – cầu', 'Cân bằng cung cầu toàn cầu, dư địa công suất và các nguồn cung chính.', [sd, gap, block('dau-khi-12'), $('#of-top-exporters'), $('.opec-drivers'), block('dau-khi-09')]],
    ['Tồn kho', 'Tồn kho Mỹ cập nhật theo tuần, chỉ báo sớm cho cân bằng.', [$('.inventory-group'), block('dau-khi-06'), block('dau-khi-07'), block('dau-khi-08'), block('dau-khi-10')]],
    ['Giá', 'Mặt bằng giá dài hạn theo năm và đường cong kỳ hạn WTI.', [block('dau-khi-24'), block('dau-khi-11')]],
    ['Dòng tiền đầu cơ', '', [block('dau-khi-13')]],
  ];
  const kpis = body.querySelector(':scope > .kpis');
  const keep = [kpis].filter(Boolean);
  groups.forEach(([t, d, items]) => { const xs = items.filter(n => n && body.contains(n) && (n.parentElement === body || n === sd || n === gap) && !keep.includes(n) && !keep.some(k => k.contains(n))); if (!xs.length) return; keep.push(head(t, d), ...xs); });
  [...body.children].forEach(n => { if (!keep.includes(n)) keep.push(n); });
  keep.forEach(n => body.append(n));
  [sd, gap, block('dau-khi-12')].forEach(n => n && n.classList.add('of-wide'));
  hide(wrap05); hide(block('dau-khi-23')); hide(block('dau-khi-25')); hide(card('chFastPrice'));  // 23, 25 trùng Brent Futures theo ngày
  hide(card('chUsProd'));
  hide($('#of-top-exporters'));
  hide($('#opec-drivers'));  // 26/11/2026: số nhập tay bản T8/2026, trùng combo cung–cầu (2026E) và chart đóng góp theo nước/khu vực  // 26/11/2026: trùng chart đóng góp thay đổi cung theo nước (cùng 10 nước, so cùng kỳ)  // 26/11/2026: Mỹ đã có trong chart 10 nước xuất khẩu lớn + ticker
  [...body.children].forEach(n => n.classList.remove('of-span'));
  let run = []; const flush = () => { if (run.length % 2) run.at(-1).classList.add('of-span'); run = []; };
  [...body.children].forEach(n => { if (n.hidden) return; if (n.matches('.of-wide,.of-group,details,.kpis')) flush(); else run.push(n); }); flush();
}

// 10 nước xuất khẩu dầu lớn: sản lượng tháng gần nhất (EIA STEO, tổng chất lỏng) và thay đổi so cùng kỳ.
function topExporters() {
  const src = window.SECTOR_DAILY?.sources?.top_producers, rec = src?.records; if (!rec?.length || $('#of-top-exporters')) return;
  const last = rec.at(-1), ym = last.date.slice(0, 7), prev = rec.find(r => r.date.slice(0, 7) === (+ym.slice(0, 4) - 1) + ym.slice(4));
  const names = src.names || {}, nf = (v, d = 2) => v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const rows = Object.keys(names).map(k => ({k, name: names[k], v: last[k], d: prev ? last[k] - prev[k] : null})).sort((a, b) => b.v - a.v);
  const mm = +ym.slice(5), yy = ym.slice(0, 4);
  const card = el('div', 'card of-wide'); card.id = 'of-top-exporters';
  card.innerHTML = `<div class="chart-title">Sản lượng dầu của 10 nước xuất khẩu lớn (triệu thùng/ngày)</div>
    <div class="chart-sub">Tháng ${mm}/${yy} · tổng chất lỏng (dầu thô, condensate, NGL) · nhãn: so cùng kỳ ${mm}/${+yy - 1}</div>
    <div class="ct-canvas" style="position:relative;height:340px"><canvas id="chTopExporters" role="img" aria-label="Sản lượng dầu 10 nước xuất khẩu lớn"></canvas></div>
    <div class="pw-src">Nguồn: <a href="https://www.eia.gov/outlooks/steo/" target="_blank" rel="noopener">EIA STEO ${src.issue || ''}</a> · bảng 3b, 3c; chỉ tháng đã có số, không dùng dự báo</div>`;
  const anchor = block('dau-khi-12'); if (!anchor) return; anchor.after(card);
  if (!window.Chart) return;
  new Chart(card.querySelector('canvas'), {type: 'bar', data: {labels: rows.map(r => r.name), datasets: [{data: rows.map(r => r.v), backgroundColor: rows.map(r => r.d == null ? '#2938A8' : r.d >= 0 ? '#2938A8' : '#8C95C9'), borderRadius: 6, barThickness: 20}]},
    options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, layout: {padding: {right: 120}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => ` ${nf(rows[c.dataIndex].v)} tr thùng/ngày` + (rows[c.dataIndex].d == null ? '' : ` · ${rows[c.dataIndex].d >= 0 ? '+' : ''}${nf(rows[c.dataIndex].d)} so cùng kỳ`)}}},
      scales: {x: {beginAtZero: true, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}}}, y: {grid: {display: false}, ticks: {color: '#1F2A5C', font: {size: 13, weight: 600}}}}},
    plugins: [{id: 'ofLabels', afterDatasetsDraw(ch) { const {ctx} = ch, meta = ch.getDatasetMeta(0); ctx.save(); ctx.font = '600 12.5px Inter, sans-serif'; ctx.textBaseline = 'middle';
      meta.data.forEach((b, i) => { const r = rows[i]; ctx.fillStyle = '#1F2A5C'; ctx.fillText(nf(r.v), b.x + 8, b.y); if (r.d != null) { const w = ctx.measureText(nf(r.v)).width; ctx.fillStyle = r.d >= 0 ? '#17784A' : '#B3303F'; ctx.fillText(`${r.d >= 0 ? '▲ +' : '▼ '}${nf(r.d)}`, b.x + 16 + w, b.y); } }); ctx.restore(); }}]});
}

// Thẻ chỉ có một nội dung thì không gập (bỏ lớp research-fold, hiện tiêu đề gốc).
function unfoldCards(ids) {
  const go = () => ids.forEach(id => { const card = block(id); if (!card) return; card.querySelectorAll(':scope > details.research-fold').forEach(f => { const body = f.querySelector(':scope > .research-detail') || f; f.replaceWith(...[...body.childNodes].filter(n => n.tagName !== 'SUMMARY')); }); card.querySelectorAll('.research-repeated-heading').forEach(h => h.classList.remove('research-repeated-heading')); });
  go(); [800, 3000].forEach(t => setTimeout(go, t));
}

// Thẻ chart đường dùng chung cho các chart bổ sung (26/11/2026).
function lineCard(host, o) {
  if (!host || $('#' + o.id)) return null;
  const card = el('div', 'card ' + (o.wide === false ? '' : 'of-wide')); card.dataset.ofAdded = o.id;
  card.innerHTML = `<div class="chart-title">${o.title}</div>${o.sub ? `<div class="chart-sub">${o.sub}</div>` : ''}
    <div class="ct-canvas" style="position:relative;height:${o.h || 300}px"><canvas id="${o.id}" role="img" aria-label="${o.title}"></canvas></div>
    <div class="pw-src">Nguồn: ${o.src}</div>`;
  (o.before ? o.before.before(card) : host.append(card));
  if (!window.Chart) return card;
  const nf = (v, d) => v == null ? '—' : v.toLocaleString('vi-VN', {maximumFractionDigits: d ?? 1});
  new Chart(card.querySelector('canvas'), {type: o.type || 'line', data: {labels: o.labels, datasets: o.series.map(s => ({label: s.name, data: s.values, borderColor: s.color, backgroundColor: s.fill || s.color, borderWidth: 2, pointRadius: 0, tension: .25, yAxisID: s.axis || 'y', type: s.type, borderRadius: s.type === 'bar' || o.type === 'bar' ? 4 : 0, spanGaps: true}))},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false},
      plugins: {legend: {display: o.series.length > 1, position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256', font: {size: 12.5}}}, tooltip: {callbacks: {label: c => ` ${c.dataset.label}: ${nf(c.parsed.y, o.digits)}${o.unit ? ' ' + o.unit : ''}`}}},
      scales: Object.assign({x: {grid: {display: false}, ticks: {color: '#6B7392', maxRotation: 0, autoSkip: true, maxTicksLimit: 10, font: {size: 12}}, stacked: !!o.stacked},
        y: {beginAtZero: !!o.zero, stacked: !!o.stacked, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}, callback: v => nf(v, o.digits)}, title: o.yTitle ? {display: true, text: o.yTitle, color: '#6B7392'} : undefined}},
        o.y2 ? {y2: {position: 'right', grid: {display: false}, ticks: {color: '#6B7392', font: {size: 12}}, title: {display: true, text: o.y2, color: '#6B7392'}}} : {})}});
  return card;
}
const vnDate = d => { const [y, m, dd] = d.split('-'); return dd ? `${dd}/${m}/${y.slice(2)}` : `${m}/${y.slice(2)}`; };

// Vận tải: chỉ số cước tàu dầu thô (BDTI) và tàu sản phẩm (BCTI), 2 năm gần nhất, số ngày.
function tankerRates() {
  const s = window.SHIPPING_DAILY?.eastmoney?.series; if (!s?.bdti?.records?.length) return;
  const from = '2019-01-01';  // 26/11/2026: cả chuỗi East Money (từ 2019) thay vì 2 năm
  const bcti = new Map(s.bcti.records.map(r => [r[0], r[1]]));
  const rows = s.bdti.records.filter(r => r[0] >= from);
  lineCard($('#of-mt2-flows .of-body'), {id: 'chTankerIdx', title: 'Cước tàu dầu: Baltic Dirty Tanker (dầu thô) và Clean Tanker (sản phẩm) — 2 năm', sub: `điểm chỉ số, số ngày · mới nhất ${vnDate(rows.at(-1)[0])}: BDTI ${rows.at(-1)[1].toLocaleString('vi-VN')}, BCTI ${(bcti.get(rows.at(-1)[0]) ?? '—').toLocaleString('vi-VN')}`,
    labels: rows.map(r => vnDate(r[0])), series: [{name: 'BDTI · tàu dầu thô', color: '#2938A8', values: rows.map(r => r[1])}, {name: 'BCTI · tàu sản phẩm', color: '#59C5C8', values: rows.map(r => bcti.get(r[0]) ?? null)}], digits: 0,
    src: '<a href="https://data.eastmoney.com/cjsj/hyzs_list_EMI00107668.html" target="_blank" rel="noopener">East Money datacenter (số Baltic Exchange)</a> · cùng chuỗi dashboard Vận tải biển'});
}

// Khí & LNG: giá LNG châu Á (JKM) so với khí Mỹ (Henry Hub), bình quân tuần 2 năm — biên nhập LNG và giá khí đầu vào điện.
function lngPrices() {
  const src = window.SECTOR_DAILY?.sources, live = src?.lng_jkm?.records || [], h = src?.henry_hub?.records;
  // Phần trước chuỗi ICE lấy từ JKM=F liên tục 10 năm (lng_jkm_history); từ ngày đầu của chuỗi ICE trở đi dùng ICE.
  const cut = live[0]?.date || '9999', j = [...(src?.lng_jkm_history?.records || []).filter(r => r.date < cut), ...live];
  if (!j.length || !h?.length) return;
  const from = '2019-01-01';  // 26/11/2026: từ 2019 thay vì 2 năm
  const wk = d => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
  const avg = recs => { const m = new Map(); recs.filter(r => r.date >= from).forEach(r => { const k = wk(r.date); (m.get(k) || m.set(k, []).get(k)).push(r.value); }); return new Map([...m].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length])); };
  const J = avg(j), H = avg(h), keys = [...J.keys()].sort();
  const lj = j.at(-1), lh = h.at(-1);
  lineCard($('#of-mt2-gas .of-body'), {id: 'chLngSpread', title: 'Giá LNG châu Á (JKM) so với khí Mỹ (Henry Hub) — bình quân tuần, 2 năm', sub: `USD/MMBtu · JKM ${lj.value.toLocaleString('vi-VN', {maximumFractionDigits: 2})} (${vnDate(lj.date)}), Henry Hub ${lh.value.toLocaleString('vi-VN', {maximumFractionDigits: 2})} (${vnDate(lh.date)})`,
    labels: keys.map(vnDate), series: [{name: 'JKM (LNG giao Nhật–Hàn)', color: '#2938A8', values: keys.map(k => J.get(k))}, {name: 'Henry Hub (Mỹ)', color: '#D4A72C', values: keys.map(k => H.get(k) ?? null)}], digits: 2, unit: 'USD/MMBtu', zero: true,
    src: `<a href="${src.lng_jkm.source_url}" target="_blank" rel="noopener">ICE · JKM (Platts) hợp đồng tương lai, dữ liệu biểu đồ công khai</a> · <a href="https://www.eia.gov/dnav/ng/hist/rngwhhdd.htm" target="_blank" rel="noopener">EIA · Henry Hub giao ngay</a>`});
}

// Chính sách › Thuế & xăng E10: dòng thời gian các mức thuế đang áp dụng (đã mở văn bản gốc, xem data/oil/evidence.json).
function taxTimeline() {
  const host = $('#of-mt4-tax .of-body'); if (!host || $('#of-tax')) return;
  const t = s => { const [d, m, y] = s.split('/').map(Number); return y + (m - 1) / 12 + (d - 1) / 365; };
  const y0 = 2026, y1 = 2027.5, X = v => ((Math.min(Math.max(v, y0), y1) - y0) / (y1 - y0) * 100).toFixed(2) + '%', W = (a, b) => ((Math.min(b, y1) - Math.max(a, y0)) / (y1 - y0) * 100).toFixed(2) + '%';
  const now = 2026 + 10 / 12 + 25 / 365;
  const L = (u, n) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`;
  const U19 = 'https://lsvn.vn/ban-hanh-nghi-quyet-ve-thue-xang-dau-va-nhien-lieu-bay-a172369.html', U43 = 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/43_2026_nq-cp_30092026_1-signed.signed.pdf',
    U45 = 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/45_2026_nq-cp_31102026-signed.signed.pdf', UE = 'https://hatinh.gov.vn/vi/bai-viet/bo-cong-thuong-chot-lo-trinh-cung-ung-xang-e10-tren-toan-quoc-tu-0162026';
  const rows = [
    ['Thuế bảo vệ môi trường', 'xăng, dầu, nhiên liệu bay', [['16/4/2026', '31/12/2026', '0 đồng/lít', 'cut', `${L(U19, 'NQ 19/2026/QH16')} · kéo dài bởi ${L(U43, 'NQ 43/2026/NQ-CP')}`]]],
    ['Thuế GTGT', 'xăng, dầu, nhiên liệu bay', [['16/4/2026', '31/12/2026', 'Không phải nộp, vẫn khấu trừ đầu vào', 'cut', `${L(U19, 'NQ 19/2026/QH16')} · ${L(U43, 'NQ 43/2026/NQ-CP')}`]]],
    ['Thuế tiêu thụ đặc biệt', 'xăng các loại', [['16/4/2026', '30/6/2026', '0%', 'cut', L(U19, 'NQ 19/2026/QH16')], ['1/11/2026', '31/3/2027', '0%', 'cut', L(U45, 'NQ 45/2026/NQ-CP')]]],
    ['Thuế nhập khẩu ưu đãi', 'xăng, dầu, nguyên liệu', [['9/3/2026', '31/12/2026', 'Mức ưu đãi theo NĐ 72/2026', 'cut', L(U43, 'NQ 43/2026/NQ-CP')]]],
    ['Xăng sinh học', 'TT 50/2025/TT-BCT', [['1/6/2026', '30/6/2027', 'E10 bắt buộc toàn quốc · E5 RON92 bán song song đến 31/12/2030', 'e10', L(UE, 'Bộ Công Thương')]]],
  ];
  const axis = ['1/2026', '4/2026', '7/2026', '10/2026', '1/2027', '4/2027'].map(m => { const [mm, yy] = m.split('/'); return `<span style="left:${X(+yy + (mm - 1) / 12)}">T${m}</span>`; }).join('');
  const card = el('div', 'card of-wide'); card.id = 'of-tax';
  card.innerHTML = `<div class="chart-title">Thuế xăng dầu đang được giảm thế nào, đến khi nào</div><div class="chart-sub">Mỗi thanh là một mức thuế đặc biệt đang áp dụng, đặt theo thời gian hiệu lực trong văn bản · ngoài các thanh: mức thuế theo luật thông thường</div>
    <div class="tx2"><div class="tx2-head"><div></div><div class="tx2-axis">${axis}<i class="gt-nowh" style="left:${X(now)}">Hôm nay</i></div></div>
    ${rows.map(([n, sub, bars]) => `<div class="tx2-row"><div class="gt-name"><b>${n}</b><small>${sub}</small></div><div class="tx2-lane"><i class="gt-now" style="left:${X(now)}"></i>${bars.map(([a, b, lab, k, src]) => `<div class="tx2-bar ${k}" style="left:${X(t(a))};width:${W(t(a), t(b) + 1 / 365)}" title="${a} → ${b}"><b>${lab}</b><small>${a} → ${b === '30/6/2027' ? 'tiếp tục' : b} · ${src}</small></div>`).join('')}</div></div>`).join('')}</div>
    <div class="pw-src">Nguồn: văn bản gốc trên Cổng thông tin Chính phủ (NQ 43, NQ 45), Luật sư Việt Nam (tóm lược NQ 19), Bộ Công Thương qua VOV (TT 50/2025). Từ 01/10/2026 thuế TTĐB xăng theo Luật 66/2025 cho tới khi NQ 45 có hiệu lực.</div>`;
  host.append(card);
}

// Hải quan / Cục Thống kê theo tháng (data/oil-public-data.js): nhập xăng dầu, dầu thô, LPG; xuất dầu thô; sản lượng khai thác.
function vnMonthly() {
  const P = window.OIL_PUBLIC; if (!P) return;
  const C = P.customs?.series || {}, N = P.nso?.series || {};
  const lab = m => { const [y, mm] = m.split('-'); return `T${+mm}/${y.slice(2)}`; };
  const cusSrc = `<a href="${P.customs.url}" target="_blank" rel="noopener">Cục Hải quan · số liệu xuất nhập khẩu hằng tháng</a> (báo cáo 2N/2X, bản tốt nhất mỗi tháng)`;
  const pair = (host, id, title, vk, qk, color) => { const v = C[vk], q = C[qk]; if (!v) return; const ms = Object.keys(v).sort(); if (!ms.length) return;
    const last = ms.at(-1), yoy = v[(+last.slice(0, 4) - 1) + last.slice(4)];
    lineCard(host, {id, title, sub: `Tháng ${lab(last).slice(1)}: ${q ? Math.round(q[last] / 1000).toLocaleString('vi-VN') + ' nghìn tấn · ' : ''}${Math.round(v[last]).toLocaleString('vi-VN')} triệu USD${yoy ? ` (${v[last] >= yoy ? '+' : ''}${Math.round((v[last] / yoy - 1) * 100)}% so cùng kỳ)` : ''}`,
      labels: ms.map(lab), series: [...(q ? [{name: 'Lượng (nghìn tấn)', type: 'bar', color: color, fill: color + '99', values: ms.map(m => q[m] != null ? q[m] / 1000 : null)}] : []), {name: 'Trị giá (triệu USD)', type: 'line', color: '#1F2A5C', axis: q ? 'y2' : 'y', values: ms.map(m => v[m])}],
      y2: q ? 'triệu USD' : null, yTitle: q ? 'nghìn tấn' : 'triệu USD', zero: true, digits: 0, src: cusSrc}); };
  window.FuelTracker?.mount($('#of-mt2-retail .of-body'));  // thay chart nhập khẩu cũ
  pair($('#of-mt2-refining .of-body'), 'chImpCrude', 'Nhập khẩu dầu thô theo tháng (nguyên liệu lọc dầu)', 'imp_crude', 'imp_crude_q', '#7C3AED');
  pair($('#of-mt2-gas .of-body'), 'chImpLpg', 'Nhập khẩu khí đốt hóa lỏng (LPG, gồm cả LNG từ 7/2023) theo tháng', 'imp_lpg', 'imp_lpg_q', '#59C5C8');
  pair($('#of-mt2-upstream .of-body'), 'chExpCrude', 'Xuất khẩu dầu thô theo tháng', 'exp_crude', 'exp_crude_q', '#D4A72C');
  const nsoSrc = `<a href="${P.nso.url}" target="_blank" rel="noopener">Cục Thống kê · biểu số liệu kinh tế – xã hội hằng tháng</a>`;
  // 04/12/2026: chart tháng 2.2 (chuỗi 2015-07 → nay, lọc kỳ, YoY, TTM) do app/oil-output.js dựng từ data/oil-output.js
  window.OilOutput?.monthlyCard($('#of-mt2-upstream .of-body'));
  // 08/12/2026: thẻ mới sub-tab 01 (cụm sản lượng dầu/khí, timeline dự án, xuất khẩu dầu thô); thẻ cũ phía trên giữ để rơi vào of-rest
  window.OilOutput?.clusterCards?.($('#of-mt2-upstream .of-body'));
  window.OilUpstream?.mount($('#of-mt2-upstream .of-body'));
}
// Sub-tab đã có chart bổ sung thì ẩn ô "Chưa có dữ liệu cho mục này".
function hideEmptyGaps() { $$('.of-body').forEach(b => { if (b.querySelector('[data-of-added], #of-tax')) b.querySelectorAll(':scope > .of-gap').forEach(g => { if (/Chưa có dữ liệu cho mục này/.test(g.textContent)) g.hidden = true; }); }); }

// 04/12/2026 (người dùng): thẻ "Kho LNG Thị Vải — năng lực nhập và tái hóa" thay bằng Gantt lộ trình mở rộng công suất.
// Ba dòng: giai đoạn 1 (đã vận hành), nâng cấp tái hóa (đã hoàn thành, đơn vị tấn/giờ — KHÔNG cộng với triệu tấn/năm), giai đoạn 2 (đã phê duyệt, chưa xác nhận khởi công).
function thivaiGantt(host) {
  if (!host || $('#of-ops-thivai')) return;
  const Y0 = 2023, Y1 = 2030, SPAN = Y1 - Y0 + 1, T = iso => { const d = iso ? Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) : Date.now(); return (d - Date.UTC(Y0, 0, 1)) / (365.25 * 864e5); };
  const pct = iso => Math.min(Math.max(T(iso) / SPAN * 100, 0), 100), nowIso = new Date().toISOString().slice(0, 10);
  const esc = s => s.replace(/"/g, '&quot;');
  const PVG = '<a href="https://www.pvgas.com.vn/bai-viet/artmid/576/articleid/14478" target="_blank" rel="noopener">PV GAS 07/04/2026</a>', DTM = '<a href="https://www.pvgas.com.vn/sanpham-dichvu/Nhap-khau-khi" target="_blank" rel="noopener">PV GAS · Nhập khẩu khí</a>';
  const tip = (t, l, s) => esc(`<b>${t}</b>${l.map(x => `<div>${x}</div>`).join('')}<div class="tv-ts">Nguồn: ${s}</div>`);
  const rows = [
    {n: 'Kho LNG giai đoạn 1', s: 'Đã vận hành', it: [
      {k: 'bar', c: 'run', a: '2023-01-01', b: nowIso, l: '1 triệu tấn/năm', tp: tip('Kho LNG giai đoạn 1', ['Vận hành từ 2023', 'Công suất: 1 triệu tấn LNG/năm', 'Trạng thái: đã vận hành'], DTM)}]},
    {n: 'Nâng cấp hệ thống tái hóa', s: 'Đã hoàn thành', it: [
      {k: 'ms', c: 'run', a: '2026-04-07', l: '171 → 288 tấn/giờ (+68,4%)', l2: '≈ 9,5 triệu Sm³/ngày', tp: tip('Nâng cấp hệ thống tái hóa', ['Hoàn thành tháng 4/2026 (PV GAS công bố 07/04/2026)', 'Công suất tái hóa: 171 → 288 tấn/giờ (+68,4%), tương đương 9,5 triệu Sm³/ngày', 'Chỉ tiêu tái hóa theo giờ, khác công suất qua kho theo năm nên không cộng với triệu tấn/năm'], PVG)}]},
    {n: 'Kho LNG giai đoạn 2', s: 'Đã phê duyệt dự án, chưa xác nhận khởi công thực tế', it: [
      {k: 'bar', c: 'plan', a: '2025-05-19', b: '2029-08-31', l: 'Dự kiến → tổng 3 triệu tấn/năm', tp: tip('Kho LNG giai đoạn 2 · thời gian triển khai dự kiến', ['Từ phê duyệt 19/05/2025 đến dự kiến hoàn thành tháng 8/2029', 'Chưa xác nhận khởi công thực tế'], DTM)},
      {k: 'ms', c: 'appr', a: '2025-05-19', l: '', tp: tip('Phê duyệt dự án', ['Ngày 19/05/2025 · Quyết định 555/QĐ-KVN của PV GAS (hồ sơ ĐTM mở rộng 1 → 3 triệu tấn/năm)', 'Trạng thái: đã phê duyệt dự án'], DTM)},
      {k: 'bar', c: 'add', a: '2029-08-31', b: (Y1 + 1) + '-01-01', l: '+2', tp: tip('Công suất bổ sung giai đoạn 2', ['Tăng thêm 2 triệu tấn/năm, nâng tổng công suất lên 3 triệu tấn/năm', 'Dự kiến hoàn thành tháng 8/2029 · kế hoạch, chưa vận hành'], DTM)}]}];
  const axis = Array.from({length: SPAN}, (_, i) => `<span style="left:${i / SPAN * 100}%;width:${100 / SPAN}%">${Y0 + i}</span>`).join('');
  const lane = r => `<div class="tv-lane">${Array.from({length: SPAN}, (_, i) => `<i class="tv-g" style="left:${i / SPAN * 100}%"></i>`).join('')}<i class="tv-now" style="left:${pct(nowIso)}%"></i>${r.it.map(x => x.k === 'ms'
    ? `<span class="tv-ms ${x.c}" tabindex="0" style="left:${pct(x.a)}%" data-tip="${x.tp}"></span>${x.l ? `<span class="tv-lb" style="left:calc(${pct(x.a)}% + 14px)">${x.l}${x.l2 ? `<small>${x.l2}</small>` : ''}</span>` : ''}`
    : `<span class="tv-bar ${x.c}" tabindex="0" style="left:${pct(x.a)}%;width:${pct(x.b) - pct(x.a)}%" data-tip="${x.tp}">${x.l ? `<b>${x.l}</b>` : ''}</span>`).join('')}</div>`;
  if (!$('#tv-style')) { const st = el('style'); st.id = 'tv-style'; st.textContent = `.tv-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:10px 0 12px}.tv-kpis>div{border:1px solid #E6E9F2;border-radius:10px;padding:9px 12px;background:#FAFBFE;display:flex;flex-direction:column;gap:2px}
.tv-kpis span{font:600 12px Inter,sans-serif;color:#6B7392}.tv-kpis b{font:700 20px/1.2 Inter,sans-serif;color:#1F2A5C}.tv-kpis b small{font:600 12px Inter,sans-serif;color:#6B7392;margin-left:4px}
.tv-leg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:#3B4256;margin:2px 0 8px}.tv-leg span{display:inline-flex;align-items:center;gap:6px}.tv-leg i{width:18px;height:10px;border-radius:3px;display:inline-block}
.tv-g-run{background:#2E8B6E}.tv-g-plan{background:#E4DEF7;border:1.5px dashed #8B7FD0}.tv-g-add{background:#3A2E9C}.tv-leg .tv-g-now{width:2px;height:14px;background:#E5484D;border-radius:0}
div.tv{border:1px solid #E6E9F2;border-radius:10px;background:#fff;overflow:hidden}.tv-head,.tv-row{display:grid;grid-template-columns:minmax(150px,26%) 1fr}
.tv-head{background:#F5F7FC;border-bottom:1px solid #DCE1EE}.tv-axis{position:relative;height:32px}.tv-axis span{position:absolute;top:8px;text-align:center;font:600 12px Inter,sans-serif;color:#6B7392;border-left:1px solid #E6E9F2;box-sizing:border-box}
.tv-row{min-height:66px;border-bottom:1px solid #F0F2F8}.tv-row:last-child{border-bottom:0}.tv-name{padding:8px 12px;display:flex;flex-direction:column;justify-content:center;border-right:1px solid #DCE1EE}
.tv-name b{font:700 13.5px/1.3 Inter,sans-serif;color:#1F2A5C}.tv-name small{font-size:12px;color:#6B7392;line-height:1.4}.tv-lane{position:relative;height:66px}.tv-g{position:absolute;top:0;bottom:0;border-left:1px solid #F0F2F8}.tv-now{position:absolute;top:0;bottom:0;border-left:2px dashed #E5484D;opacity:.75;z-index:2;pointer-events:none}
.tv-bar{position:absolute;top:20px;height:26px;border-radius:7px;box-sizing:border-box;display:flex;align-items:center;padding:0 8px;overflow:hidden;cursor:pointer;z-index:1}.tv-bar b{font:700 12px Inter,sans-serif;white-space:nowrap}.tv-bar.plan{justify-content:flex-end}.tv-lb small{display:block;font:500 11.5px Inter,sans-serif;color:#6B7392}
.tv-bar.run{background:#2E8B6E;color:#fff}.tv-bar.plan{background:#E4DEF7;border:2px dashed #8B7FD0;color:#3A2E9C}.tv-bar.add{background:#3A2E9C;color:#fff;border-radius:0 7px 7px 0}
.tv-ms{position:absolute;top:26px;width:14px;height:14px;margin-left:-7px;transform:rotate(45deg);border-radius:2px;z-index:3;cursor:pointer}.tv-ms.run{background:#2E8B6E}.tv-ms.appr{background:#3A2E9C;border:2px solid #fff;box-shadow:0 0 0 1px #3A2E9C}
.tv-lb{position:absolute;top:16px;line-height:1.3;white-space:nowrap;font:600 12.5px Inter,sans-serif;color:#3B4256;z-index:1;pointer-events:none}.tv-tip{position:fixed;z-index:9999;max-width:360px;background:#fff;color:#3B4256;border:1px solid #D9DEF0;border-radius:10px;box-shadow:0 8px 28px rgba(31,42,92,.2);padding:10px 14px;font:13px/1.5 Inter,sans-serif}
.tv-tip b{display:block;color:#1F2A5C;font-size:14px;margin-bottom:3px}.tv-tip div{margin:2px 0}.tv-ts{font-size:12px;color:#6B7392;border-top:1px solid #EDF0F7;padding-top:5px;margin-top:6px!important}
@media (max-width:700px){.tv-kpis{grid-template-columns:1fr}.tv-head,.tv-row{grid-template-columns:120px 1fr}.tv-lb{font-size:11.5px}}`; document.head.append(st); }
  const c = el('div', 'card of-wide of-ops'); c.id = 'of-ops-thivai'; c.dataset.ofAdded = 'of-ops-thivai';
  c.innerHTML = `<div class="chart-title">Kho LNG Thị Vải – Lộ trình mở rộng công suất</div>
    <div class="tv-kpis"><div><span>Công suất hiện hữu</span><b>1<small>triệu tấn LNG/năm</small></b></div><div><span>Công suất mục tiêu năm 2029</span><b>3<small>triệu tấn LNG/năm</small></b></div><div><span>Công suất tăng thêm</span><b>+200%</b></div></div>
    <div class="tv-leg"><span><i class="tv-g-run"></i>Đã vận hành</span><span><i class="tv-g-plan"></i>Tiến độ kế hoạch</span><span><i class="tv-g-add"></i>Công suất dự kiến bổ sung</span><span><i class="tv-g-now"></i>Hôm nay</span></div>
    <div class="tv"><div class="tv-head"><div></div><div class="tv-axis">${axis}</div></div>${rows.map(r => `<div class="tv-row"><div class="tv-name"><b>${r.n}</b><small>${r.s}</small></div>${lane(r)}</div>`).join('')}</div>
    <div class="pw-src">Nguồn: ${PVG} · Quyết định 555/QĐ-KVN ngày 19/05/2025 (PV GAS, hồ sơ ĐTM) · ${DTM}. Công suất tái hóa (tấn/giờ) và công suất qua kho (triệu tấn/năm) là hai chỉ tiêu khác nhau, không cộng với nhau.</div>`;
  c.querySelectorAll('[data-tip]').forEach(n => { const h = n.dataset.tip, show = e => { let t = $('.tv-tip'); if (!t) { t = el('div', 'tv-tip'); document.body.append(t); } t.innerHTML = h; t.hidden = false; const r = e.currentTarget.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2)) + 'px'; t.style.top = (r.bottom + t.offsetHeight + 12 > innerHeight ? r.top - t.offsetHeight - 8 : r.bottom + 8) + 'px'; }, hide = () => { const t = $('.tv-tip'); if (t) t.hidden = true; };
    n.addEventListener('mouseenter', show); n.addEventListener('focus', show); n.addEventListener('mouseleave', hide); n.addEventListener('blur', hide); });
  host.append(c);
}

// Chỉ số vận hành doanh nghiệp (nhập tay, đã mở trang gốc; xem data/oil/evidence.json khối dau-khi-ops).
function opsCards() {
  const kpi = (host, id, title, items, src) => { if (!host || $('#' + id)) return; const c = el('div', 'card of-wide of-ops'); c.id = id; c.dataset.ofAdded = id;
    c.innerHTML = `<div class="chart-title">${title}</div><div class="of-ops-grid">${items.map(([k, v, u, note]) => `<div class="of-ops-i"><span>${k}</span><b>${v}<small>${u}</small></b><em>${note}</em></div>`).join('')}</div><div class="pw-src">Nguồn: ${src} · số doanh nghiệp công bố, báo chí trích lại; BCTC quý chưa kiểm toán</div>`; host.append(c); };
  thivaiGantt($('#of-mt2-gas .of-body'));  // 04/12/2026: Gantt lộ trình mở rộng công suất thay thẻ KPI cũ
  // 04/12/2026: mục 2.3 = PVD Rig Contract & Utilization Tracker (app/pvd-rigs.js; thẻ KPI doanh thu, lãi gộp, LNST cũ đã bỏ)
  window.PvdRigs?.mount($('#of-mt2-upstream .of-body'));
  kpi($('#of-mt2-gas .of-body'), 'of-ops-gas', 'PV GAS (GAS) — quý 3/2026', [
    ['Khí khô và LNG tiêu thụ', '+24', '%', 'so cùng kỳ'], ['Brent bình quân quý', '97', ' USD/thùng', 'cùng kỳ 69'],
    ['Doanh thu thuần', '39.708', ' tỷ đồng', '+11,26% so cùng kỳ'], ['LNST', '4.569', ' tỷ đồng', '+74,86% so cùng kỳ'], ['Biên lãi gộp', '15,66', '%', 'cùng kỳ 11,49%']],
    '<a href="https://mekongasean.vn/khi-kho-va-lng-dan-dat-da-tang-truong-doanh-thu-cua-pv-gas-trong-quy-3-61334.html" target="_blank" rel="noopener">Mekong ASEAN 31/10/2026, theo BCTC hợp nhất Q3/2026 và thuyết minh</a> · BCTC không tách sản lượng tuyệt đối theo quý');
  kpi($('#of-mt2-refining .of-body'), 'of-ops-bsr', 'Lọc dầu Dung Quất (BSR) — 9 tháng 2026', [
    ['Sản lượng sản xuất', '6,15', ' triệu tấn', 'khoảng, 9 tháng 2026'], ['Sản lượng tiêu thụ', '6,08', ' triệu tấn', 'khoảng, 9 tháng 2026']],
    '<a href="https://giaoduc.net.vn/bsr-cung-co-noi-luc-mo-rong-khong-gian-tang-truong-post263415.gd" target="_blank" rel="noopener">Giáo dục & Thời đại, hội thảo nhà đầu tư BSR 15/10/2026</a>');
}

// Cung – cầu: một chart gộp. Cột = cung trừ cầu (trục phải, xanh dư cung / đỏ thiếu cung), đường = cung và cầu (trục trái).
function supplyDemandCombo() {
  const wb = window.SECTOR_DAILY?.sources?.world_balance, rec = wb?.records; const old = $('#chWorldSD'); if (!rec?.length || !old || $('#chSDCombo')) return;
  const sdCard = old.closest('.fs-share-host') || old.closest('.card'), gapCard = $('#chWorldBalance')?.closest('.fs-share-host') || $('#chWorldBalance')?.closest('.card');
  const labels = rec.map(r => r.year + (r.estimate ? 'E' : '')), nf = (v, d = 2) => v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const last = rec.filter(r => !r.estimate).at(-1), next = rec.filter(r => r.estimate);
  const sub = `triệu thùng/ngày, bình quân năm · ${last.year}: cung ${nf(last.supply)}, cầu ${nf(last.demand)} → ${last.balance >= 0 ? 'dư' : 'thiếu'} ${nf(Math.abs(last.balance))}` + (next.length ? ` · EIA dự báo ${next.map(r => `${r.year}E ${r.balance >= 0 ? 'dư' : 'thiếu'} ${nf(Math.abs(r.balance))}`).join(', ')}` : '');
  const card = lineCard(sdCard.parentElement, {id: 'chSDCombo', before: sdCard, title: 'Cân bằng cung – cầu dầu toàn cầu', sub, h: 360,
    labels, series: [], src: `<a href="https://www.eia.gov/outlooks/steo/" target="_blank" rel="noopener">EIA STEO ${wb.issue || ''}</a> · bảng 3a: cung (papr_world), cầu (patc_world); năm có tháng dự báo ghi E`});
  if (!card) return;
  const t = sdCard.querySelector('details'); if (t) card.append(t);
  const cv = card.querySelector('canvas'), ch = window.Chart?.getChart?.(cv); if (ch) ch.destroy();
  const bal = rec.map(r => r.balance), lim = Math.ceil(Math.max(...bal.map(Math.abs)) + .5);
  new Chart(cv, {data: {labels, datasets: [
      {type: 'line', label: 'Cung toàn cầu', data: rec.map(r => r.supply), borderColor: '#7A1F4F', backgroundColor: '#7A1F4F', borderWidth: 2.5, pointRadius: 4, tension: .2, yAxisID: 'y', order: 1, segment: {borderDash: c => rec[c.p1DataIndex]?.estimate ? [6, 4] : undefined}},
      {type: 'line', label: 'Cầu toàn cầu', data: rec.map(r => r.demand), borderColor: '#2BA5A8', backgroundColor: '#2BA5A8', borderWidth: 2.5, pointRadius: 4, tension: .2, yAxisID: 'y', order: 1, segment: {borderDash: c => rec[c.p1DataIndex]?.estimate ? [6, 4] : undefined}},
      {type: 'bar', label: 'Cung trừ cầu (dư + / thiếu −)', data: bal, backgroundColor: rec.map(r => (r.balance >= 0 ? 'rgba(43,165,168,' : 'rgba(229,72,77,') + (r.estimate ? '.35)' : '.6)')), borderColor: rec.map(r => r.balance >= 0 ? '#2BA5A8' : '#E5484D'), borderWidth: rec.map(r => r.estimate ? 1.5 : 0), borderRadius: 4, barPercentage: .55, yAxisID: 'y2', order: 2}]},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false},
      plugins: {legend: {position: 'bottom', labels: {usePointStyle: true, boxWidth: 8, color: '#3B4256', font: {size: 12.5}}}, tooltip: {callbacks: {label: c => ` ${c.dataset.label}: ${nf(c.parsed.y)} tr thùng/ngày`}}},
      scales: {x: {grid: {display: false}, ticks: {color: '#3B4256', font: {size: 12.5, weight: 600}}},
        y: {position: 'left', grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', callback: v => nf(v, 0)}, title: {display: true, text: 'Cung, cầu (tr thùng/ngày)', color: '#6B7392'}},
        y2: {position: 'right', min: -lim, max: lim, grid: {display: false}, ticks: {color: '#6B7392', callback: v => (v > 0 ? '+' : '') + nf(v, 0)}, title: {display: true, text: 'Cung − cầu', color: '#6B7392'}}}},
    plugins: [{id: 'zeroLine', afterDraw(c) { const y = c.scales.y2.getPixelForValue(0), {left, right} = c.chartArea, x = c.ctx; x.save(); x.strokeStyle = '#9AA1BC'; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(left, y); x.lineTo(right, y); x.stroke(); x.restore(); }}]});
  [sdCard, gapCard].forEach(n => { if (n) { n.hidden = true; n.classList.add('of-hidden-legacy'); } });
}

// Động lực cung cầu: một biểu đồ thanh hai chiều (âm trái, dương phải) thay cho 4 ô nhỏ; số giữ nguyên từ research-sources.js.
function driversChart() {
  const card = $('#opec-drivers'), grid = card?.querySelector('.opec-driver-grid'); if (!grid || card.querySelector('.dv')) return;
  const groups = [
    ['Cung', [['OPEC+ so với mục tiêu', -6, 'T7/2026 · IEA'], ['Vùng Vịnh so với trước chiến sự', -8.3, 'T7/2026 · IEA'], ['Cung toàn cầu 2026E', -4.3, 'so cùng kỳ, cả năm']]],
    ['Cầu', [['Tăng trưởng cầu 2026 · IEA', -1.6, 'dự báo tại T8/2026'], ['Tăng trưởng cầu 2026 · OPEC', 0.58, 'dự báo tại T8/2026']]],
    ['Lọc dầu', [['Công suất chạy lọc dầu toàn cầu', -5, 'T7/2026 so cùng kỳ, xấp xỉ']]],
  ];
  const max = 9, pct = v => (Math.abs(v) / max * 50).toFixed(2) + '%', nf = v => (v > 0 ? '+' : '') + v.toLocaleString('vi-VN');
  const box = el('div', 'dv');
  box.innerHTML = `<div class="dv-axis"><span>← giảm</span><span>0</span><span>tăng →</span></div>` + groups.map(([g, rows]) => `<div class="dv-g">${g}</div>` + rows.map(([l, v, n]) =>
    `<div class="dv-row"><div class="dv-l"><b>${l}</b><small>${n}</small></div><div class="dv-track"><i class="dv-zero"></i><span class="dv-bar ${v < 0 ? 'neg' : 'pos'}" style="${v < 0 ? 'right:50%' : 'left:50%'};width:${pct(v)}"></span><em class="dv-v ${v < 0 ? 'neg' : 'pos'}" style="${v < 0 ? `right:calc(50% + ${pct(v)} + 6px)` : `left:calc(50% + ${pct(v)} + 6px)`}">${nf(v)}</em></div></div>`).join('')).join('') +
    `<p class="dv-note">Triệu thùng/ngày. Các dòng dùng mốc so sánh khác nhau nên không cộng với nhau.</p>`;
  grid.replaceWith(box);
  const sub = card.querySelector('.chart-sub'); if (sub) sub.textContent = 'Thay đổi so với mốc tham chiếu · bản nguồn tháng 8/2026';
}

// Đóng góp vào thay đổi cung và cầu so cùng kỳ (EIA STEO, tháng gần nhất có số): nước/khu vực nào kéo tăng, kéo giảm.
function contribCharts() {
  const S = window.SECTOR_DAILY?.sources, anchor = $('#chSDCombo')?.closest('.card'); if (!anchor || $('#of-contrib-supply')) return;
  const nf = (v, d = 2) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const build = (src, id, kind) => {
    const rec = src?.records; if (!rec?.length) return null;
    const last = rec.at(-1), ym = last.date.slice(0, 7), prev = rec.find(r => r.date.slice(0, 7) === (+ym.slice(0, 4) - 1) + ym.slice(4)); if (!prev) return null;
    const names = src.names, keys = Object.keys(names).filter(k => k !== 'WD');
    const rows = keys.map(k => [names[k], last[k] - prev[k]]);
    const total = last.WD - prev.WD, other = total - rows.reduce((a, r) => a + r[1], 0);
    rows.push([kind === 'cung' ? 'Các nước khác' : 'Khu vực khác', other]);
    rows.sort((a, b) => a[1] - b[1]);
    const max = Math.max(...rows.map(r => Math.abs(r[1])), Math.abs(total)) * 1.15, pct = v => (Math.abs(v) / max * 50).toFixed(2) + '%';
    const mm = `${+ym.slice(5)}/${ym.slice(0, 4)}`, mp = `${+ym.slice(5)}/${+ym.slice(0, 4) - 1}`;
    const bar = (l, v, cls = '') => `<div class="dv-row ${cls}"><div class="dv-l"><b>${l}</b></div><div class="dv-track"><i class="dv-zero"></i><span class="dv-bar ${v < 0 ? 'neg' : 'pos'}" style="${v < 0 ? 'right:50%' : 'left:50%'};width:${pct(v)}"></span><em class="dv-v ${v < 0 ? 'neg' : 'pos'}" style="${v < 0 ? `right:calc(50% + ${pct(v)} + 6px)` : `left:calc(50% + ${pct(v)} + 6px)`}">${nf(v)}</em></div></div>`;
    const card = el('div', 'card of-wide'); card.id = id; card.dataset.ofAdded = id;
    card.innerHTML = `<div class="chart-title">${kind === 'cung' ? 'Thay đổi nguồn cung dầu toàn cầu theo quốc gia' : 'Thay đổi nhu cầu dầu toàn cầu theo khu vực'}</div>
      <div class="dv">${bar(`Tổng ${kind} toàn cầu`, total, 'dv-total')}${rows.map(r => bar(r[0], r[1])).join('')}</div>
      <div class="pw-src">Nguồn: <a href="https://www.eia.gov/outlooks/steo/" target="_blank" rel="noopener">EIA STEO ${src.issue || ''}</a> · ${kind === 'cung' ? 'sản lượng tổng chất lỏng, bảng 3b, 3c; "các nước khác" = thế giới trừ 10 nước' : 'tiêu thụ, bảng 3e; "khu vực khác" = thế giới trừ các nhóm trên (Canada, Mexico, châu Á khác…)'} · triệu thùng/ngày, số ước tính của EIA có thể được sửa ở bản sau</div>`;
    return card;
  };
  const sup = build(S?.top_producers, 'of-contrib-supply', 'cung'), dem = build(S?.world_demand, 'of-contrib-demand', 'cầu');
  if (sup) anchor.after(sup); if (dem) (sup || anchor).after(dem);
}
// Tổng quan › 01 Triển vọng (29/11/2026, khuôn Bán lẻ): ba biến; số mới nhất lấy từ đúng chuỗi dữ liệu các chart trên trang (SECTOR_DAILY).
function outlook() {
  const body = $('#of-mt1-outlook .of-body'); if (!body || body.querySelector('.ol3')) return;
  const S = window.SECTOR_DAILY?.sources || {}, last = k => S[k]?.records?.at(-1), dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const yago = (k, r) => { if (!r) return null; const t = Date.parse(r.date) - 365 * 864e5; const p = (S[k]?.records || []).filter(x => Date.parse(x.date) <= t).at(-1); return p ? (r.value / p.value - 1) * 100 : null; };
  const sg = v => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nfv(Math.abs(v), 0);
  const br = last('brent'), brY = yago('brent', br), curve = S.wti_curve?.records || [], cFar = curve.at(-1), wb = (S.world_balance?.records || []).filter(r => r.year >= 2026);
  const ck = last('singapore_cracks'), rf = last('retail_fuel'), jkm = last('lng_jkm_history') || last('lng_jkm');
  const V = [
    ['Giá dầu và cân đối cung cầu 2027', [br && `Brent ${dm(br.date)}: ${nfv(br.value, 1)} USD/thùng, ${sg(brY)}% so cùng kỳ`,
        cFar && `WTI kỳ hạn ${cFar.maturity.slice(5)}/${cFar.maturity.slice(0, 4)}: ${nfv(cFar.value, 1)} USD/thùng`,
        ...wb.map(r => `EIA STEO ${r.year}${r.estimate ? ' (dự báo)' : ''}: ${r.balance >= 0 ? 'dư' : 'thiếu'} ${nfv(Math.abs(r.balance), 2)} triệu thùng/ngày`)],
      (() => {  // Quan sát có số -> hàm ý; hướng đường cong và dư/thiếu lấy từ cùng số liệu động; hệ số kiểm định lấy từ tab Chu kỳ khi đã nạp.
        const vi = (window.SECTOR_CYCLE?.oil?.validation?.items || []).find(x => x.indicator === 'brent_usd' && x.view === 'upstream' && x.target === 'revenue_yoy');
        const vr = vi ? ` (kiểm định tab Chu kỳ: tương quan Brent với doanh thu nhóm thượng nguồn r = ${nfv(vi.corr, 3)}, ${vi.verdict === 'supported' ? 'có ủng hộ' : 'chưa đủ bằng chứng'})` : '';
        const b0 = wb.at(-1), cv = br && cFar ? (cFar.value < br.value ? 'thấp hơn' : 'cao hơn') : null;
        const bal = b0 ? (b0.balance >= 0 ? `EIA dự báo dư cung ${b0.year}, áp lực giảm giá dầu nếu thành hiện thực` : `EIA dự báo thiếu cung ${b0.year}, đỡ giá dầu`) : '';
        return `Giá dầu truyền nhanh vào doanh thu PLX, BSR. Doanh thu PVD, PVS đi theo backlog và giá thuê giàn nhiều quý${vr}, nên giá dầu cao chưa đủ để suy ra lợi nhuận thượng nguồn.${cv ? ` WTI kỳ hạn xa ${cv} giao ngay` : ''}${bal ? `${cv ? '; ' : ' '}${bal}` : ''}.`;
      })(),
      'EIA STEO kỳ tới, tồn kho Mỹ hằng tuần', ['mt2', 'crude'], 'Dầu thô toàn cầu'],
    ['Biên lọc dầu và giá bán lẻ từ 2027', [ck && `Crack dầu diesel Singapore ${dm(ck.date)}: ${nfv(ck.gasoil_crack, 1)} USD/thùng; xăng: ${nfv(ck.gasoline_crack, 1)} USD/thùng`,
        rf && `Giá bán lẻ ${dm(rf.date)}: E10 RON95 ${nfv(rf.ron95)} đ/lít, diesel ${nfv(rf.diesel)} đ/lít`, 'Thuế BVMT 0 đồng và miễn GTGT xăng dầu hết 31/12/2026'],
      'BSR hưởng lợi khi crack diesel cao; với PLX, OIL, nếu giảm thuế không được gia hạn thì giá bán lẻ có thể tăng ở kỳ điều hành đầu 2027, kèm nghị định kinh doanh xăng dầu thay NĐ 83/2014 đang trình.',
      'quyết định gia hạn thuế trước 31/12/2026, kỳ điều hành giá đầu tháng 1/2027', ['mt2', 'refining'], 'Lọc dầu'],
    ['Đầu tư thượng nguồn và giá LNG', [jkm && `LNG JKM ${dm(jkm.date)}: ${nfv(jkm.value, 2)} USD/MMBtu`, 'Luật Dầu khí 10/2026/QH16 hiệu lực 01/03/2027'],
      'Phân cấp cho Petrovietnam và nâng trần thu hồi chi phí mỏ cận biên giúp ra quyết định đầu tư nhanh hơn: PVD, PVS có hợp đồng mới trước; GAS hưởng sau khi dòng khí mới vào bờ. LNG nhập khẩu đắt làm giá điện khí cao, ảnh hưởng nhu cầu khí phát điện.',
      'nghị định hướng dẫn Luật Dầu khí, mốc dòng khí đầu tiên các dự án', ['mt2', 'upstream'], 'Thượng nguồn VN'],
  ];
  const box = el('div', 'ol3 of-wide');
  box.innerHTML = V.map(([t, nums, imp, next, to, lab], i) => `<article class="card ol3-c"><h4><span>${i + 1}</span>${t}</h4><p class="ol3-num">${nums.filter(Boolean).map(x => `<span>${x}</span>`).join('')}</p><p><b>Hàm ý:</b> ${imp}</p><p class="ol3-next"><b>Kiểm tiếp:</b> ${next} · <a href="?sub=${to[1]}#${to[0]}" data-ol-key="${to[0]}" data-ol-sub="${to[1]}">${lab} →</a></p></article>`).join('')
    + `<p class="pw-src ol3-src">Nguồn: EIA (Brent, STEO), Yahoo Finance (WTI kỳ hạn, JKM; không chính thức), KNOC Opinet (crack Singapore), Petrolimex (giá bán lẻ); văn bản ở Bức tranh ngành › 07 Chính sách. Số lấy từ cùng chuỗi dữ liệu với chart trên trang.</p>`;
  body.querySelectorAll(':scope > .of-gap').forEach(g => g.remove());
  body.prepend(box);
  if (!window.SECTOR_CYCLE?.oil) { const again = () => { if (window.SECTOR_CYCLE?.oil && body.contains(box)) { box.remove(); outlook(); } }; document.readyState === 'complete' ? setTimeout(again, 1500) : addEventListener('load', again, {once: true}); }  // dữ liệu chu kỳ nạp sau cùng: dựng lại thẻ để có hệ số kiểm định
  box.addEventListener('click', e => { const a = e.target.closest('a[data-ol-key]'); if (!a) return; e.preventDefault(); window.OilFrame?.go(a.dataset.olKey, a.dataset.olSub, null, true); window.scrollTo({top: 0, behavior: 'smooth'}); });
  if (!$('#ol3-style')) { const st = el('style'); st.id = 'ol3-style'; st.textContent = `.ol3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.ol3-c{padding:16px}.ol3-c h4{display:flex;gap:8px;align-items:center;margin:0 0 10px;font:700 15px/1.3 Inter,sans-serif;color:#1F2A5C}.ol3-c h4 span{flex:none;width:24px;height:24px;border-radius:50%;background:#2938A8;color:#fff;display:grid;place-items:center;font-size:12.5px}
.ol3-num{display:flex;flex-direction:column;gap:4px;margin:0 0 10px;padding:10px;border-radius:8px;background:#F6F8FE}.ol3-num span{font:600 13px/1.45 Inter,sans-serif;color:#2938A8}.ol3-c p{font-size:13.5px;line-height:1.55;margin:0 0 8px}.ol3-next{color:#6B7392}.ol3-src{grid-column:1/-1;margin:0}@media(max-width:900px){.ol3{grid-template-columns:1fr}}`; document.head.append(st); }
}
function run() {
  if (document.body.dataset.oilFrame) return; document.body.dataset.oilFrame = '1';
  style();
  channelDiagram();
  gasTimeline();
  stickySub();
  // Hormuz: thẻ đang nằm trong chủ đề "Hormuz · dòng chảy & tác động" ở Chủ đề nóng → Bức tranh ngành › 06.
  ['mt1', 'mt2', 'mt4'].forEach(buildTab); outlook();  // mt1: Tổng quan (.ov-nav); mt2, mt4: khung tạm cho các hàm thêm chart bên dưới
  open('mt1', 'map');
  // Thẻ truyền dẫn dau-khi-38 nằm cùng chủ đề Hormuz; đã dời sang Tổng quan › 01. Chủ đề rỗng thì ẩn.
  // 28/11/2026: Chủ đề nóng là luồng tin như Điện (app/oil-news.js); chủ đề Hormuz nằm trong "Chủ đề đang theo dõi"
  // (data/oil/news.json, topic hormuz → ?sub=flows#mt2). Đoạn dưới chỉ còn chạy khi thiếu data/oil-news.js
  // (research-editorial.js khi đó vẫn gói tab thành chủ đề Hormuz): thêm đường dẫn tới số liệu đã chuyển.
  $$('.majorpane[data-tab="mt7"] .research-topic').forEach(t => {
    if (!/Hormuz/.test(t.textContent) || t.querySelector('.of-moved')) return;
    const a = el('p', 'research-caption of-moved', 'Biểu đồ Hormuz, Bab el-Mandeb và xuất khẩu dầu Trung Đông đã chuyển sang <a href="#of-mt2-flows">Bức tranh ngành › 06 Vận tải</a>.');
    (t.querySelector('details.research-fold > :not(summary)') || t).prepend(a);
  });
  topExporters();
  unfoldCards(['dau-khi-28']);
  crudeLayout();
  supplyDemandCombo();
  driversChart();
  contribCharts();
  tankerRates();
  lngPrices();
  taxTimeline();
  vnMonthly();
  opsCards();
  // 26/11/2026: Giá sản phẩm USGC (Brent, xăng, diesel) trùng chart Crack spread USGC, cùng ba chuỗi EIA.
  { const m = block('dau-khi-21'); if (m) { m.hidden = true; m.classList.add('of-hidden-legacy'); } }
  hideEmptyGaps();
  buildPicture();  // 28/11/2026: khung tạm #mt2 + #mt4 → Bức tranh ngành theo câu hỏi, Chính sách là sub-tab 07
  financePane();
  nav();
  // Tab Sources không còn trong thanh tab (nguồn đã ghi dưới từng chart, như Điện); nội dung vẫn trong DOM.
  shortTitles(); setTimeout(shortTitles, 1600);  // lần hai sau các module đặt lại tiêu đề muộn
  window.dispatchEvent(new Event('oil:frame'));
}
// 26/11/2026: tiêu đề chart gọn ở Bức tranh ngành; kỳ và đơn vị để ở dòng phụ dưới tiêu đề.
function shortTitles() {
  const T = {chSDCombo: 'Cân bằng cung – cầu dầu toàn cầu', chSpare: 'Công suất dự phòng OPEC và gián đoạn cung',
    chCrudeStock: 'Tồn kho dầu thô Mỹ', chProdStock: 'Tồn kho xăng và distillate Mỹ', chDistYear: 'Tồn kho distillate Mỹ theo mùa', chCushing: 'Tồn kho Cushing',
    chBrentYear: 'Giá Brent bình quân năm', chCurve: 'Đường cong kỳ hạn WTI', chCot: 'Vị thế ròng quỹ đầu cơ WTI',
    chVnUpstream: 'Sản lượng khai thác dầu khí trong nước theo năm', chVnOutputY: 'Sản lượng khai thác dầu khí trong nước theo năm', chVnOutputM: 'Sản lượng khai thác dầu khí trong nước theo tháng', chExpCrude: 'Xuất khẩu dầu thô Việt Nam',
    chGasVol: 'Khí vào bờ và LNG nhập khẩu', chGasCustomer: 'Vị thế của PV GAS trong nền kinh tế', chLngSpread: 'Giá LNG châu Á và khí Mỹ', chImpLpg: 'Nhập khẩu LPG',
    chSingaporeCrack: 'Crack spread Singapore', chCrack: 'Crack spread Mỹ', chImpCrude: 'Nhập khẩu dầu thô',
    chRetailFuelMini: 'Giá bán lẻ xăng dầu', chImpFuel: 'Nhập khẩu xăng dầu thành phẩm',
    chHormuzM: 'Tàu dầu qua Hormuz', chBabMandeb: 'Lưu lượng tàu qua Bab el-Mandeb', chMiddleEastExports: 'Xuất khẩu dầu thô Ả Rập Xê Út và Kuwait', chTankerIdx: 'Cước tàu dầu Baltic'};
  Object.entries(T).forEach(([id, t]) => document.querySelectorAll('[id="' + id + '"]').forEach(c => {
    if (!c.closest('[id^="of-mt2"]')) return;
    const h = (c.closest('.fs-share-host') || c.closest('.card'))?.querySelector('.chart-title'); if (!h) return;
    const n = [...h.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); if (n) n.textContent = t; else h.prepend(t);
  }));
}

// 26/11/2026: dựng khung trong lượt SectorBoot (mốc 1600, sau mọi module ≤ 1500) để trang chỉ hiện khi khung đã xong.
// Trước đây chạy load + 1700 ms, tức SAU khi sector-boot đã hiện trang: người xem thấy bố cục cũ rồi giật sang khung mới.
if (window.SectorBoot) SectorBoot.add(1600, run);
else { const start = () => setTimeout(run, 1700); if (document.readyState === 'complete') start(); else window.addEventListener('load', start); }
})();
