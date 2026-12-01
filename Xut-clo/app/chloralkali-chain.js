/* P4 – Xút – Clo · Tổng quan › 0.1 Chuỗi giá trị (30/11/2026): sơ đồ chuyển hóa hóa chất dựng bằng ChemFlow (app/chem-flow.js).
   Nội dung ngành ở cấu hình dưới đây (node, đường nối, mã doanh nghiệp, biến số), tách khỏi bộ vẽ.
   - Chuỗi phospho: tuyến nhiệt (apatit + than cốc + silica + điện → lò điện → P4 → TPA, P4 thương phẩm) và tuyến ướt
     (apatit + H2SO4 → trích ly → WPA → phân bón, phụ gia TACN); nguồn FPTS DGC 10/05/2024 tr. 3–5, 12–15.
   - Chuỗi xút – clo: điện phân màng đồng sản xuất NaOH, Cl2, H2; cây chế biến sâu theo phản ứng (HCl = Cl2 + H2; Javen = Cl2 + NaOH;
     PAC = HCl + nhôm hydroxit; bột tẩy = Cl2 + vôi; CaCl2 = HCl + đá vôi; Chloramin B từ NaClO); danh mục Nghi Sơn theo FPTS/Yuanta.
   - Tích hợp: P4 + Cl2 → PCl3 → H3PO3 (+ HCl phụ phẩm), thuộc dự án Nghi Sơn — nét đứt, chưa vận hành.
   - Tỷ lệ đồng sản xuất lý thuyết từ khối lượng mol (NaOH 39,997; Cl2 70,906; H2 2,016 g/mol): 1 t Cl2 ↔ 1,128 t NaOH 100% + 28,4 kg H2.
   Chỉ mô tả cơ chế và số đã có nguồn; không tự tạo định mức, tỷ trọng chi phí, công suất. */
(() => {
'use strict';
const D = window.XC_DATA || {}, PL = D.plants || {}, IN = D.inputs || {}, FP = D.fpts || {};
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const dL = d => String(d || '').slice(0, 10).split('-').reverse().join('/');
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };

const C = {p4: '#1D2678', wpa: '#5b6bb8', ca: '#1f8a8e', naoh: '#17707a', cl2: '#2a9fa3', h2: '#7aaeb1', integ: '#c98a00'};
const FPTS = {title: 'FPTS – Báo cáo định giá DGC (10/05/2024)', url: null, published: '2024-05-10'};
const YUANTA = (PL.nghison_products && PL.nghison_products.latest_source) || {title: 'Yuanta – DGC KQKD Q3/2026', url: 'https://static1.vietstock.vn/edocs/23041/DGC_3Q26_results_VN.pdf'};
const plant = id => (PL.plants || []).find(p => p.id === id) || {};
const p4last = (D.p4 && D.p4.monthly || []).at(-1);
const tariff = (IN.tariffs || []).at(-1);
const naoh = (() => { const a = D.trade && D.trade.vn_annual || {}; const ys = Object.keys(a).filter(k => k.endsWith('|281511') && a[k].price).sort(); return ys.length ? {y: ys.at(-1).slice(0, 4), v: a[ys.at(-1)].price} : null; })();
const quota = (IN.salt_quota || []).filter(x => fin(x.quota_tonnes)).sort((a, b) => a.year - b.year).at(-1);

// Tỷ lệ đồng sản xuất lý thuyết: 2NaCl + 2H2O → 2NaOH + Cl2 + H2.
const M = {NaOH: 39.997, Cl2: 70.906, H2: 2.016};
const R_NAOH = 2 * M.NaOH / M.Cl2, R_H2 = M.H2 / M.Cl2;   // 1,1282 và 0,02843 t trên 1 t Cl2

const T = (t, st, note) => ({t, st: st || 'op', note: note || ''});
const DGCp = n => T('DGC', 'proj', 'Dự án Nghi Sơn' + (n ? ': ' + n : '') + ' — chưa vận hành thương mại');
const ALL = ['all', 'p4', 'ca'], P4M = ['all', 'p4'], CAM = ['all', 'ca'];

const CFG = {
  cols: ['Nguyên liệu', 'Công nghệ', 'Hóa chất cơ bản', 'Chế biến sâu', 'Ứng dụng'],
  lanes: [{id: 'p4', label: 'Chuỗi phospho', row: 2, color: C.p4, modes: P4M},
    {id: 'integ', label: 'Tích hợp phospho – clo (dự án Nghi Sơn)', row: 8, color: C.integ},
    {id: 'ca', label: 'Chuỗi xút – clo', row: 11, color: C.ca, modes: CAM}],
  nodes: [
    // ── phospho, tuyến nhiệt
    {id: 'apatit', col: 1, row: 3, kind: 'input', label: 'Quặng apatit', sub: 'Lào Cai; dùng cho cả hai tuyến', tickers: [T('DGC', 'op', 'Tự khai thác khai trường 25 + bao tiêu 19b, ~80% nhu cầu (FPTS 05/2024)')], modes: P4M,
      data: {src: [FPTS], text: 'Nhu cầu quặng của DGC ~1 triệu tấn/năm (quy loại I); tự chủ ~80% đến 2026 (FPTS 05/2024). Quặng chiếm ~27% chi phí nguyên, nhiên liệu của DGC năm 2023.'}},
    {id: 'thancoc', col: 1, row: 4, kind: 'aux', label: 'Than cốc · đá quarzit (silica)', sub: 'chất khử, chất trợ dung', modes: P4M, data: {src: [FPTS], text: 'Than cốc chiếm ~9% chi phí nguyên, nhiên liệu của DGC năm 2023 (FPTS).'}},
    {id: 'dien_p4', col: 1, row: 5, kind: 'input', label: 'Điện năng', sub: 'lò điện tiêu thụ điện lớn', modes: P4M, data: {src: [FPTS], text: 'Điện chiếm ~30% chi phí nguyên, nhiên liệu của DGC năm 2023 (FPTS).'}},
    {id: 'lodien', col: 2, row: 3, span: 3, kind: 'tech', color: C.p4, label: 'Lò điện', sub: 'Tuyến nhiệt · 1.300–1.500 °C', tickers: [T('DGC')], modes: P4M,
      data: {src: [FPTS], text: 'Nung quặng apatit với than cốc và đá quarzit trong lò điện, thu phospho vàng. Sản phẩm độ tinh khiết cao; tiêu tốn nhiều điện, phát thải CO2. Tại Việt Nam tuyến nhiệt phổ biến hơn nhờ giá điện thấp (FPTS).'}},
    {id: 'p4', col: 3, row: 3, span: 3, kind: 'core', color: C.p4, formula: 'P₄', label: 'Phospho vàng', sub: 'DGC: công suất thiết kế 69,8 nghìn tấn/năm (56% cả nước)',
      kpi: p4last ? `Giá TQ ${nf(p4last.value)} CNY/tấn · ${dL(p4last.date)}` : '', tickers: [T('DGC')], modes: ALL,
      data: {src: [FPTS, {title: 'Sunsirs qua WiData (giá P4 giao ngay Trung Quốc)', url: 'https://www.sunsirs.com/'}], text: 'Việt Nam có 5 doanh nghiệp sản xuất P4, tập trung tại Lào Cai; DGC lớn nhất (69,8 nghìn tấn/năm). P4 chiếm 38% doanh thu DGC năm 2023 (FPTS). Giá trên node là giá giao ngay tại Trung Quốc, không phải giá bán của DGC.'}},
    {id: 'tpa', col: 4, row: 3, kind: 'product', color: C.p4, formula: 'H₃PO₄', label: 'Axit phosphoric nhiệt (TPA)', sub: 'đốt P4 rồi hấp thụ nước', tickers: [T('DGC', 'op', 'Công suất TPA 100.000 t, dùng ~27.000 t P4 (FPTS)')], modes: P4M,
      data: {src: [FPTS], text: 'DGC: công suất TPA 100.000 tấn/năm, dùng khoảng 27.000 tấn P4 (38,7% công suất P4). TPA chiếm 22% doanh thu DGC năm 2023 (FPTS).'}},
    {id: 'p4com', col: 4, row: 4, kind: 'product', color: C.p4, label: 'P4 thương phẩm', sub: 'bán trực tiếp, chủ yếu xuất khẩu', tickers: [T('DGC')], modes: P4M,
      data: {src: [FPTS], text: '~80% doanh thu DGC từ xuất khẩu; P4, TPA, WPA chủ yếu xuất sang Ấn Độ, Nhật Bản, Hàn Quốc, Đài Loan (FPTS).'}},
    {id: 'fepo4', col: 4, row: 5, kind: 'product', color: C.p4, formula: 'FePO₄', label: 'Tiền chất pin LFP', sub: 'thử nghiệm, gửi mẫu', tickers: [T('DGC', 'test', 'Qua CTCP Ắc quy Tia Sáng; đang thử nghiệm (FPTS 05/2024)')], modes: ['p4'],
      data: {src: [FPTS], text: 'DGC đã sản xuất thử FePO4 và gửi mẫu cho đối tác Hàn Quốc, Đài Loan; sản xuất pin LFP còn nghiên cứu, thử nghiệm (FPTS 05/2024).'}},
    {id: 'mkt_tpa', col: 5, row: 3, kind: 'market', label: 'Thực phẩm, đồ uống (mía đường, nước ngọt), làm sạch bề mặt', modes: P4M},
    {id: 'mkt_p4', col: 5, row: 4, kind: 'market', label: 'Nhà sản xuất hóa chất phospho: thực phẩm, điện tử, thuốc diệt cỏ, chất chống cháy', modes: P4M},
    {id: 'mkt_lfp', col: 5, row: 5, kind: 'market', label: 'Pin LFP', modes: ['p4']},
    // ── phospho, tuyến ướt (chỉ ở chế độ P4)
    {id: 'h2so4', col: 1, row: 6, kind: 'aux', label: 'Axit sulfuric (từ lưu huỳnh)', modes: ['p4'], data: {src: [FPTS], text: 'Lưu huỳnh chiếm ~6% chi phí nguyên, nhiên liệu của DGC năm 2023 (FPTS).'}},
    {id: 'trichly', col: 2, row: 6, kind: 'tech', color: C.wpa, label: 'Trích ly', sub: 'Tuyến ướt · quặng + H₂SO₄', tickers: [T('DGC')], modes: ['p4'],
      data: {src: [FPTS], text: 'Phân hủy quặng bằng axit sulfuric. Ít năng lượng, chi phí thấp nhưng độ tinh khiết thấp; 89% lượng quặng apatit thế giới đi tuyến này (FPTS).'}},
    {id: 'wpa', col: 3, row: 6, kind: 'product', color: C.wpa, formula: 'H₃PO₄', label: 'Axit phosphoric trích ly (WPA)', tickers: [T('DGC')], modes: ['p4'], data: {src: [FPTS], text: 'WPA chiếm 13% doanh thu DGC năm 2023 (FPTS).'}},
    {id: 'phanbon', col: 4, row: 6, kind: 'product', color: C.wpa, label: 'Phân bón: supe lân, MAP, DAP, NPK', tickers: [T('DGC')], modes: ['p4'], data: {src: [FPTS], text: 'Phân bón chiếm 14% doanh thu DGC năm 2023 (FPTS).'}},
    {id: 'tacn', col: 4, row: 7, kind: 'product', color: C.wpa, label: 'Phụ gia thức ăn chăn nuôi: DCP, MCP', tickers: [T('DGC')], modes: ['p4'], data: {src: [FPTS], text: 'Phụ gia TACN chiếm 8% doanh thu DGC năm 2023 (FPTS).'}},
    {id: 'mkt_agri', col: 5, row: 6, kind: 'market', label: 'Nông nghiệp', modes: ['p4']},
    {id: 'mkt_feed', col: 5, row: 7, kind: 'market', label: 'Chăn nuôi', modes: ['p4']},
    // ── tích hợp
    {id: 'pcl3', col: 4, row: 9, kind: 'integ', formula: 'PCl₃', label: 'Phospho triclorua', sub: 'P₄ + 6Cl₂ → 4PCl₃', tickers: [DGCp('nhóm gốc phospho, trần 10.000 t quy H₃PO₃')], modes: ALL,
      data: {src: [FPTS, YUANTA], text: 'DGC kế hoạch kết hợp P4 từ Lào Cai và clo từ Nghi Sơn để sản xuất PCl3, H3PO3 (FPTS). Bảng sản phẩm Nghi Sơn (Yuanta 10/2026): nhóm H3PO3, H3PO4, PCl3, PCl5 dùng chung trần 10.000 tấn/năm quy H3PO3. Chưa vận hành.'}},
    {id: 'h3po3', col: 4, row: 10, kind: 'integ', formula: 'H₃PO₃', label: 'Axit phosphorơ', sub: 'PCl₃ + 3H₂O → H₃PO₃ + 3HCl', tickers: [DGCp()], modes: ALL,
      data: {src: [FPTS, YUANTA], text: 'Thủy phân PCl3 tạo H3PO3 và HCl; Yuanta ghi phụ phẩm HCl 31% ~75.000 tấn/năm khi sản xuất 10.000 tấn H3PO3, không cộng vào tổng 151.000 tấn.'}},
    {id: 'mkt_herb', col: 5, row: 10, kind: 'market', label: 'Thuốc diệt cỏ (glyphosate), chất chống cháy', modes: ALL},
    // ── xút – clo
    {id: 'muoi', col: 1, row: 12, kind: 'input', label: 'Muối công nghiệp (NaCl)', sub: 'nhập khẩu Ấn Độ, Trung Quốc', modes: CAM,
      data: {src: [FPTS], text: `Muối trong nước chưa đạt độ tinh khiết; nhập theo hạn ngạch (toàn nhóm HS 2501${quota ? ', ' + quota.year + ': ' + nf(quota.quota_tonnes) + ' tấn' : ''}), ngoài hạn ngạch thuế 50% (FPTS).`}},
    {id: 'nuoc', col: 1, row: 13, kind: 'input', label: 'Nước', modes: CAM},
    {id: 'dien_ca', col: 1, row: 14, kind: 'input', label: 'Điện năng', sub: 'khoảng 50% giá thành xút (ước tính FPTS 2024)', modes: CAM,
      data: {src: [FPTS], text: 'FPTS ước tính điện chiếm khoảng 50% giá thành sản xuất xút (2024); không phải số doanh nghiệp công bố, không áp chung cho mọi nhà máy.'}},
    {id: 'dp', col: 2, row: 12, span: 3, kind: 'tech', color: C.ca, label: 'Điện phân màng', sub: '2NaCl + 2H₂O → 2NaOH + Cl₂ + H₂', tickers: [T('CSV'), T('HVT'), DGCp('50.000 t NaOH/năm')], modes: CAM,
      data: {src: [FPTS, YUANTA], text: 'Điện phân dung dịch muối qua màng trao đổi ion: một lần chạy sinh đồng thời xút, clo và hydro theo tỷ lệ cố định. HVT, CSV dùng công nghệ màng (tài liệu doanh nghiệp).'}},
    {id: 'naoh', col: 3, row: 12, kind: 'core', color: C.naoh, formula: 'NaOH', label: 'Xút', sub: 'dung dịch 32–50%, xút rắn', kpi: '1.128 kg*', tickers: [T('CSV'), T('HVT'), DGCp('50.000 t/năm quy 100%')], modes: CAM,
      data: {src: [FPTS], text: '* Theo cân bằng hóa học, trên 1.000 kg Cl2; quy NaOH 100%, không so trực tiếp với khối lượng dung dịch 32% hay 50%.'}},
    {id: 'cl2', col: 3, row: 13, kind: 'core', color: C.cl2, formula: 'Cl₂', label: 'Clo', sub: 'phải có đầu ra thì xút mới chạy được', kpi: '1.000 kg*', tickers: [T('CSV'), T('HVT'), DGCp()], modes: ALL,
      data: {src: [FPTS], text: 'Clo khó lưu trữ; nhu cầu clo trong nước hạn chế vì chưa có sản xuất PVC từ clo nội địa, nên nhà sản xuất chuyển sang hóa chất gốc clo (FPTS).'}},
    {id: 'h2', col: 3, row: 14, kind: 'product', color: C.h2, formula: 'H₂', label: 'Hydro', sub: 'sản phẩm đồng hành', kpi: '28,4 kg*', modes: CAM,
      data: {text: 'Dùng tổng hợp HCl cùng Cl2. Chưa có công bố doanh nghiệp về lượng hydro bán ra ngoài.'}},
    {id: 'clolong', col: 4, row: 13, kind: 'product', color: C.cl2, label: 'Clo lỏng thương phẩm', tickers: [T('CSV'), T('HVT'), DGCp('5.000 t/năm')], modes: CAM},
    {id: 'hcl', col: 4, row: 14, kind: 'product', color: C.cl2, formula: 'HCl', label: 'Axit clohydric', sub: 'H₂ + Cl₂ → 2HCl', tickers: [T('CSV'), T('HVT'), DGCp('15.000 t/năm (31%)')], modes: CAM},
    {id: 'javen', col: 4, row: 15, kind: 'product', color: C.cl2, formula: 'NaClO', label: 'Javen', sub: 'Cl₂ + 2NaOH → NaClO + NaCl + H₂O', tickers: [T('CSV'), T('HVT'), DGCp('10.000 t/năm')], modes: CAM},
    {id: 'alu', col: 3, row: 16, kind: 'aux', label: 'Nhôm hydroxit', modes: CAM},
    {id: 'pac', col: 4, row: 16, kind: 'product', color: C.cl2, label: 'PAC (poly nhôm clorua)', sub: 'từ HCl + nguyên liệu nhôm', tickers: [T('CSV'), T('HVT'), DGCp('30.000 t/năm')], modes: CAM},
    {id: 'voi', col: 3, row: 17, kind: 'aux', label: 'Vôi · đá vôi', modes: ['ca']},
    {id: 'botay', col: 4, row: 17, kind: 'product', color: C.cl2, formula: 'Ca(OCl)₂', label: 'Bột tẩy', sub: '2Cl₂ + 2Ca(OH)₂ → Ca(OCl)₂ + CaCl₂ + 2H₂O', tickers: [T('HVT', 'op', 'Vi-CHLORiNE'), DGCp('20.000 t/năm')], modes: ['ca']},
    {id: 'cacl2', col: 4, row: 18, kind: 'product', color: C.cl2, formula: 'CaCl₂', label: 'Canxi clorua', sub: 'CaCO₃ + 2HCl → CaCl₂ + CO₂ + H₂O', tickers: [DGCp('10.000 t/năm')], modes: ['ca']},
    {id: 'chloramin', col: 4, row: 19, kind: 'product', color: C.cl2, label: 'Chloramin B', sub: 'từ NaClO và benzensulfonamit', tickers: [DGCp('1.000 t/năm')], modes: ['ca']},
    {id: 'h2fuel', col: 4, row: 20, kind: 'product', color: C.h2, label: 'Nhiên liệu, thu hồi năng lượng', sub: 'hướng tận dụng kỹ thuật', modes: ['ca']},
    {id: 'mkt_naoh', col: 5, row: 12, kind: 'market', label: 'Giấy, dệt nhuộm, alumin, xà phòng – chất tẩy rửa, thực phẩm, xử lý nước', modes: CAM},
    {id: 'mkt_cl', col: 5, row: 13, kind: 'market', label: 'Công nghiệp hóa dầu, hóa chất', modes: CAM},
    {id: 'mkt_hcl', col: 5, row: 14, kind: 'market', label: 'Hoàn thiện kim loại, tẩy rửa', modes: CAM},
    {id: 'mkt_javen', col: 5, row: 15, kind: 'market', label: 'Tẩy rửa, tẩy trắng bột giấy, khử trùng', modes: CAM},
    {id: 'mkt_pac', col: 5, row: 16, kind: 'market', label: 'Xử lý nước', modes: CAM},
    {id: 'mkt_botay', col: 5, row: 17, kind: 'market', label: 'Xử lý nước, khử trùng, tẩy trắng', modes: ['ca']},
    {id: 'mkt_cacl2', col: 5, row: 18, kind: 'market', label: 'Phụ gia bê tông, xử lý nước', modes: ['ca']},
    {id: 'mkt_chloramin', col: 5, row: 19, kind: 'market', label: 'Chất khử trùng', modes: ['ca']},
    {id: 'mkt_pvc', col: 5, row: 20, kind: 'market', label: 'PVC: AGC Phú Mỹ dùng VCM nhập khẩu, không dùng clo trong nước', modes: ['ca'],
      data: {src: (PL.pvc || []).flatMap(x => x.sources || []).slice(0, 2), text: 'Không xếp PVC vào đầu ra của clo nội địa.'}},
  ],
  edges: [
    ['apatit', 'lodien', C.p4], ['thancoc', 'lodien', 0, 'aux'], ['dien_p4', 'lodien', C.p4], ['lodien', 'p4', C.p4],
    ['p4', 'tpa', C.p4], ['p4', 'p4com', C.p4], ['tpa', 'fepo4', C.p4, 'main', 'plan'], ['tpa', 'mkt_tpa', C.p4], ['p4com', 'mkt_p4', C.p4], ['fepo4', 'mkt_lfp', C.p4, 'main', 'plan'],
    ['apatit', 'trichly', C.wpa], ['h2so4', 'trichly', 0, 'aux'], ['trichly', 'wpa', C.wpa], ['wpa', 'phanbon', C.wpa], ['wpa', 'tacn', C.wpa], ['phanbon', 'mkt_agri', C.wpa], ['tacn', 'mkt_feed', C.wpa],
    ['p4', 'pcl3', 0, 'integ', 'plan'], ['cl2', 'pcl3', 0, 'integ', 'plan'], ['pcl3', 'h3po3', 0, 'integ', 'plan'], ['h3po3', 'mkt_herb', 0, 'integ', 'plan'],
    ['muoi', 'dp', C.ca], ['nuoc', 'dp', C.ca], ['dien_ca', 'dp', C.ca], ['dp', 'naoh', C.naoh], ['dp', 'cl2', C.cl2], ['dp', 'h2', C.h2],
    ['naoh', 'mkt_naoh', C.naoh], ['cl2', 'clolong', C.cl2], ['clolong', 'mkt_cl', C.cl2], ['cl2', 'hcl', C.cl2], ['h2', 'hcl', C.h2], ['hcl', 'mkt_hcl', C.cl2],
    ['cl2', 'javen', C.cl2], ['naoh', 'javen', C.naoh], ['javen', 'mkt_javen', C.cl2], ['hcl', 'pac', C.cl2], ['alu', 'pac', 0, 'aux'], ['pac', 'mkt_pac', C.cl2],
    ['cl2', 'botay', C.cl2], ['voi', 'botay', 0, 'aux'], ['botay', 'mkt_botay', C.cl2], ['hcl', 'cacl2', C.cl2], ['voi', 'cacl2', 0, 'aux'], ['cacl2', 'mkt_cacl2', C.cl2],
    ['javen', 'chloramin', C.cl2], ['chloramin', 'mkt_chloramin', C.cl2], ['h2', 'h2fuel', C.h2],
  ].map(([from, to, color, type, status]) => ({from, to, color: color || undefined, type: type || 'main', status: status || 'op'})),
};

// Biến số → node chịu tác động (g thuận lợi · r bất lợi · a tùy cơ cấu/chuyển giá) + cơ chế + chỉ tiêu cần kiểm.
const DRIVERS = [
  {id: 'dien', label: 'Giá điện', nodes: {dien_p4: 'r', lodien: 'r', p4: 'r', tpa: 'r', dien_ca: 'r', dp: 'r', naoh: 'r', cl2: 'r'},
    path: 'Giá điện thực trả tăng → chi phí lò điện (P4) và điện phân (xút – clo) tăng → giá thành tăng → biên chịu áp lực nếu không chuyển được sang giá bán.',
    kpi: 'Định mức điện/tấn sản phẩm · giá điện thực trả · công suất sử dụng · giá thành · biên gộp',
    facts: [tariff && `Giá bán lẻ điện bình quân ${nf(tariff.avg_price, 0)} đ/kWh từ ${dL(tariff.effective)} (${tariff.decision})`, 'Điện ~30% chi phí nguyên, nhiên liệu DGC 2023 (FPTS)', 'Điện ~50% giá thành xút (ước tính FPTS 2024)'], co: 'DGC (lò điện P4; dự án điện phân) · CSV, HVT (điện phân)'},
  {id: 'quang', label: 'Giá quặng', nodes: {apatit: 'r', lodien: 'r', p4: 'r', trichly: 'r', wpa: 'r'},
    path: 'Giá quặng phosphate tăng → chi phí P4 và WPA tăng → tác động phụ thuộc mức tự chủ quặng và giá bán đầu ra.',
    kpi: 'Tỷ lệ tự chủ quặng · giá mua quặng · hàm lượng P₂O₅ · định mức tiêu hao · giá vốn',
    facts: ['DGC tự chủ ~80% nhu cầu quặng đến 2026 (FPTS 05/2024)', 'Quặng ~27% chi phí nguyên, nhiên liệu DGC 2023 (FPTS)'], co: 'DGC'},
  {id: 'than', label: 'Giá than cốc', nodes: {thancoc: 'r', lodien: 'r', p4: 'r'},
    path: 'Chi phí chất khử tăng → giá thành P4 tăng → biên gộp giảm nếu giá bán không tăng tương ứng.', kpi: 'Định mức than cốc · giá than cốc · giá thành P4',
    facts: ['Than cốc ~9% chi phí nguyên, nhiên liệu DGC 2023 (FPTS)'], co: 'DGC'},
  {id: 'muoi', label: 'Giá muối', nodes: {muoi: 'r', dp: 'r', naoh: 'r', cl2: 'r'},
    path: 'Giá muối công nghiệp tăng → chi phí điện phân tăng → giá thành cả tổ hợp xút – clo tăng.', kpi: 'Giá muối nhập khẩu · hạn ngạch · cước vận chuyển · tỷ giá · giá vốn',
    facts: [quota && `Hạn ngạch nhập khẩu muối ${quota.year}: ${nf(quota.quota_tonnes)} tấn (toàn nhóm HS 2501)`, 'Ngoài hạn ngạch thuế 50% (FPTS)'], co: 'CSV, HVT · DGC (dự án)'},
  {id: 'p4', label: 'Giá P4', nodes: {p4: 'g', p4com: 'g', tpa: 'a', pcl3: 'a', fepo4: 'a'},
    path: 'Giá P4 thương phẩm tăng → giá trị sản lượng P4 bán ra tăng. P4 dùng nội bộ (TPA, PCl3) phải tính chi phí cơ hội của việc không bán ra.', kpi: 'Giá P4 · sản lượng bán · tỷ trọng P4 dùng nội bộ · giá TPA',
    facts: [p4last && `Giá P4 giao ngay Trung Quốc ${nf(p4last.value)} CNY/tấn (${dL(p4last.date)})`, 'P4 38% doanh thu DGC 2023 (FPTS)'], co: 'DGC'},
  {id: 'xut', label: 'Giá xút', nodes: {naoh: 'g', dp: 'a', cl2: 'a'},
    path: 'Giá xút tăng → doanh thu mỗi tấn NaOH tăng → hiệu quả tổ hợp có thể cải thiện; tăng sản lượng vẫn phụ thuộc đầu ra của clo và công suất khả dụng.', kpi: 'Giá bán xút · đơn giá nhập khẩu · công suất sử dụng · tồn kho clo',
    facts: [naoh && `Đơn giá nhập khẩu bình quân xút rắn ${naoh.y}: ${nf(naoh.v)} USD/tấn (UN Comtrade)`], co: 'CSV, HVT · DGC (dự án)'},
  {id: 'clo', label: 'Nhu cầu clo', nodes: {cl2: 'g', clolong: 'g', hcl: 'g', javen: 'g', pac: 'g', botay: 'g', cacl2: 'g', pcl3: 'g', dp: 'a', naoh: 'a'},
    path: 'Đầu ra cho Cl2 và dẫn xuất tăng → nới ràng buộc vận hành điện phân → khai thác thêm công suất nếu các điều kiện khác phù hợp → hỗ trợ sản lượng xút.', kpi: 'Sản lượng bán HCl, PAC, Javen, clo lỏng · công suất chế biến sâu · tồn kho clo',
    facts: ['Nhu cầu clo trong nước hạn chế, clo khó lưu trữ (FPTS)'], co: 'CSV, HVT · DGC (dự án; PCl3 dùng clo nội bộ)'},
];
const DR_COL = {g: '#1f9d55', r: '#dd4b1a', a: '#c98a00', n: '#9aa1b2'};

// Doanh nghiệp: công đoạn tham gia + số đã có nguồn.
const CO = {
  DGC: {name: 'Hóa chất Đức Giang', lines: ['P4: công suất thiết kế 69,8 nghìn tấn/năm, 56% cả nước (FPTS 05/2024)', 'TPA 100.000 tấn/năm, dùng ~27.000 tấn P4 (FPTS)', 'Cơ cấu doanh thu 2023: P4 38%, TPA 22%, WPA 13%, phân bón 14%, phụ gia TACN 8% (FPTS)', 'Xuất khẩu ~80% doanh thu (FPTS)',
    'Đang đầu tư: Nghi Sơn — xút 50.000 tấn/năm quy 100%, tổng 151.000 tấn/năm sản phẩm (Yuanta 10/2026)'], plant: 'dgc_nghison', src: [FPTS, YUANTA]},
  CSV: {name: 'Hóa chất Cơ bản Miền Nam', plant: 'csv_bienhoa', proj: 'csv_nhontrach'},
  HVT: {name: 'Hóa chất Việt Trì', plant: 'hvt'},
};

function build(host) {
  if (!window.ChemFlow) return;
  const card = el('div', 'card xc-cf'); card.dataset.blockId = 'xc-01'; card.dataset.updateKind = 'static'; card.dataset.cadence = 'rare';
  card.innerHTML = `<div class="xc-cf-bar"><div class="fb-gm-seg xc-cf-seg" role="group" aria-label="Phân khúc"><button type="button" data-v="all" aria-pressed="true">Toàn ngành</button><button type="button" data-v="p4" aria-pressed="false">P4 – Phospho</button><button type="button" data-v="ca" aria-pressed="false">Xút – Clo</button></div>
    <div class="xc-cf-tks" role="group" aria-label="Doanh nghiệp niêm yết">${Object.keys(CO).map(t => `<button type="button" data-t="${t}" aria-pressed="false">${t}</button>`).join('')}</div></div>
    <div class="xc-cf-host"></div>
    <div class="xc-cf-legend"><span><i class="ln"></i>Quan hệ công nghệ / đang vận hành</span><span><i class="ln plan"></i>Dự án, thử nghiệm, chưa vận hành</span><span><i class="ln aux"></i>Nguyên liệu bổ sung</span><span><i class="ln integ"></i>Tích hợp phospho – clo</span><span><b>DGC*</b> mã có dự án tại công đoạn</span><span>* tỷ lệ lý thuyết trên 1.000 kg Cl₂</span></div>
    <div class="xc-cf-detail" hidden></div>
    <div class="pw-src">Nguồn: FPTS – báo cáo định giá DGC 10/05/2024 (tr. 3–5, 12–15, 20–22); Yuanta – DGC Q3/2026 (danh mục Nghi Sơn); tài liệu doanh nghiệp CSV, HVT; phản ứng và tỷ lệ tính từ khối lượng mol</div>`;
  host.append(card);
  const detail = card.querySelector('.xc-cf-detail');
  const api = ChemFlow.mount(card.querySelector('.xc-cf-host'), {...CFG, mode: 'all', onNode: n => showNode(n)});
  const nodeById = id => CFG.nodes.find(n => n.id === id);

  const srcHtml = arr => (arr || []).filter(Boolean).map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>` : esc(s.title)).join(' · ');
  function showNode(n) {
    if (!n) { detail.hidden = true; return; }
    const ins = CFG.edges.filter(e => e.to === n.id).map(e => nodeById(e.from)).filter(Boolean), outs = CFG.edges.filter(e => e.from === n.id).map(e => nodeById(e.to)).filter(Boolean);
    const nm = x => (x.formula ? x.formula.replace(/<[^>]+>/g, '') + ' · ' : '') + x.label;
    detail.innerHTML = `<button type="button" class="xc-cf-x" aria-label="Đóng">×</button><h4>${n.formula ? `<b>${n.formula}</b> ` : ''}${esc(n.label)}</h4>
      ${n.sub ? `<p class="xc-cf-sub">${esc(n.sub)}</p>` : ''}
      <dl>${ins.length ? `<dt>Đầu vào</dt><dd>${ins.map(x => esc(nm(x))).join(' · ')}</dd>` : ''}${outs.length ? `<dt>Đầu ra</dt><dd>${outs.map(x => esc(nm(x))).join(' · ')}</dd>` : ''}
      ${(n.tickers || []).length ? `<dt>Doanh nghiệp</dt><dd>${n.tickers.map(t => `<b>${t.t}</b> ${t.st === 'proj' ? '(dự án)' : t.st === 'test' ? '(thử nghiệm)' : '(đang vận hành)'}${t.note ? ' — ' + esc(t.note) : ''}`).join('<br>')}</dd>` : ''}
      ${n.kpi ? `<dt>Số liệu</dt><dd>${n.kpi}</dd>` : ''}</dl>
      ${n.data && n.data.text ? `<p>${esc(n.data.text)}</p>` : ''}${n.data && n.data.src && n.data.src.length ? `<p class="xc-cf-src">Nguồn: ${srcHtml(n.data.src)}</p>` : ''}`;
    detail.hidden = false; detail.querySelector('.xc-cf-x').onclick = () => { api.clear(); detail.hidden = true; };
  }
  function showCo(t) {
    const c = CO[t], ids = CFG.nodes.filter(n => (n.tickers || []).some(x => x.t === t)).map(n => n.id);
    api.highlight(ids, Object.fromEntries(CFG.nodes.filter(n => ids.includes(n.id)).map(n => [n.id, n.tickers.find(x => x.t === t).st === 'op' ? 'g' : 'a'])));
    const p = plant(c.plant), q = c.proj ? plant(c.proj) : null;
    const lines = c.lines || [p.capacity_naoh_tpy && `${p.plant || 'Nhà máy'}: công suất xút ${nf(p.capacity_naoh_tpy)} tấn/năm (${p.capacity_basis || ''})`, p.products && 'Sản phẩm: ' + p.products, p.status && 'Trạng thái: ' + p.status,
      q && q.capacity_naoh_tpy && `Đang đầu tư: ${q.plant || ''} — xút ${nf(q.capacity_naoh_tpy)} tấn/năm; ${q.status || ''}`].filter(Boolean);
    detail.innerHTML = `<button type="button" class="xc-cf-x" aria-label="Đóng">×</button><h4><b>${t}</b> ${esc(c.name)}</h4><p class="xc-cf-sub">Viền xanh: công đoạn đang vận hành · viền vàng: dự án, thử nghiệm</p>
      <ul>${lines.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="xc-cf-src">Nguồn: ${srcHtml(c.src || [...(p.sources || []), ...((q && q.sources) || [])].slice(0, 4))}</p>`;
    detail.hidden = false; detail.querySelector('.xc-cf-x').onclick = () => { api.clear(); setPressed(tks, null); detail.hidden = true; };
  }
  const seg = card.querySelector('.xc-cf-seg'), tks = card.querySelector('.xc-cf-tks');
  const setPressed = (g, b) => g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setPressed(seg, b); setPressed(tks, null); detail.hidden = true; api.setMode(b.dataset.v); });
  tks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; setPressed(tks, on ? b : null); if (on) showCo(b.dataset.t); else { api.clear(); detail.hidden = true; } });
  tks.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b && !tks.querySelector('[aria-pressed="true"]')) api.highlight(CFG.nodes.filter(n => (n.tickers || []).some(x => x.t === b.dataset.t)).map(n => n.id)); });
  tks.addEventListener('mouseleave', () => { if (!tks.querySelector('[aria-pressed="true"]')) api.clear(); });
  card.querySelector('.xc-cf-host').addEventListener('click', e => { const t = e.target.closest('.cf-tk'); if (!t) return; const b = tks.querySelector(`[data-t="${t.dataset.t}"]`); if (b) { setPressed(tks, b); showCo(t.dataset.t); } });

  // ── Sản phẩm đồng hành: tỷ lệ lý thuyết + công cụ quy đổi + ràng buộc công suất
  const co = el('div', 'card xc-co'); co.dataset.blockId = 'xc-03'; co.dataset.updateKind = 'static'; co.dataset.cadence = 'rare';
  co.innerHTML = `<div class="chart-title">Vì sao giá xút tăng nhưng sản lượng chưa chắc tăng tương ứng?</div>
    <div class="xc-co-grid"><div class="xc-co-ratio"><div class="xc-co-k">Một lần điện phân sinh đồng thời</div>
      <div class="xc-co-tiles"><div style="--c:${C.naoh}"><b>NaOH</b><span>1.128 kg</span><small>xút, quy 100%</small></div><div style="--c:${C.cl2}"><b>Cl₂</b><span>1.000 kg</span><small>clo</small></div><div style="--c:${C.h2}"><b>H₂</b><span>28,4 kg</span><small>hydro</small></div></div>
      <p class="xc-co-n">Tỷ lệ lý thuyết theo 2NaCl + 2H₂O → 2NaOH + Cl₂ + H₂ (khối lượng mol NaOH 39,997; Cl₂ 70,906; H₂ 2,016 g/mol). Không phải sản lượng thực tế; NaOH quy 100%, không so trực tiếp với khối lượng dung dịch 32% hay 50%.</p>
      <details class="xc-co-sim"><summary>Quy đổi nhanh (mô phỏng kỹ thuật)</summary><div class="xc-co-in"><label>Nhập <select><option value="cl2">tấn Cl₂</option><option value="naoh">tấn NaOH 100%</option></select></label><input type="number" min="0" step="1000" value="50000"></div><div class="xc-co-out"></div></details></div>
      <div class="xc-co-lim"><div class="xc-co-k">Sản lượng thương mại bị giới hạn bởi mắt xích hẹp nhất</div>
        <div class="xc-co-flow"><span class="a">Nhu cầu xút</span><span class="b">Đầu ra cho clo<small>clo khó lưu trữ, phải bán hoặc chuyển thành HCl, PAC, Javen…</small></span><i>↘ ↙</i><span class="c">Công suất điện phân</span><i>↓</i><span class="d">Sản lượng thương mại khả thi</span></div>
        <ul><li>Công suất thiết kế điện phân</li><li>Nhu cầu NaOH</li><li>Khả năng tiêu thụ Cl₂ và công suất chế biến sâu</li><li>Lưu trữ, vận chuyển, yêu cầu an toàn</li></ul></div></div>
    <div class="pw-src">Nguồn: tự tính từ cân bằng hóa học; nhận định về nhu cầu clo trong nước: FPTS – báo cáo DGC 10/05/2024, tr. 22</div>`;
  host.append(co);
  const sel = co.querySelector('select'), inp = co.querySelector('input'), out = co.querySelector('.xc-co-out');
  const sim = () => { const v = +inp.value || 0, cl = sel.value === 'cl2' ? v : v / R_NAOH;
    out.innerHTML = `<span>NaOH 100% <b>${nf(cl * R_NAOH)}</b> t</span><span>Cl₂ <b>${nf(cl)}</b> t</span><span>H₂ <b>${nf(cl * R_H2, 1)}</b> t</span>`; };
  sel.onchange = sim; inp.oninput = sim; sim();

  // ── Biến số kinh tế + truyền dẫn trên cùng sơ đồ
  const dr = el('div', 'card xc-dr'); dr.dataset.blockId = 'xc-05'; dr.dataset.updateKind = 'static'; dr.dataset.cadence = 'event';
  const facts = [
    ['P4', [p4last && ['Giá P4 Trung Quốc', `${nf(p4last.value)} CNY/tấn`, dL(p4last.date)], tariff && ['Giá điện bình quân', `${nf(tariff.avg_price, 0)} đ/kWh`, 'từ ' + dL(tariff.effective)], ['Tự chủ quặng DGC', '~80%', 'FPTS 05/2024'], ['Công suất P4 DGC', '69,8 nghìn tấn', 'FPTS 05/2024'], ['P4 dùng cho TPA', '~27 nghìn tấn', '38,7% công suất · FPTS']]],
    ['Xút – Clo', [naoh && ['Đơn giá nhập khẩu xút rắn', `${nf(naoh.v)} USD/tấn`, naoh.y + ' · Comtrade'], tariff && ['Giá điện bình quân', `${nf(tariff.avg_price, 0)} đ/kWh`, 'từ ' + dL(tariff.effective)], quota && ['Hạn ngạch muối', `${nf(quota.quota_tonnes)} tấn`, quota.year + ' · toàn HS 2501'], ['Điện trong giá thành xút', '~50%', 'ước tính FPTS 2024']]]];
  dr.innerHTML = `<div class="chart-title">Biến số quyết định giá thành, công suất và lợi nhuận</div>
    <div class="xc-dr-facts">${facts.map(([g, rows]) => `<div class="xc-dr-g"><span class="xc-dr-gh">${g}</span>${rows.filter(Boolean).map(([l, v, s]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b><em>${esc(s)}</em></div>`).join('')}</div>`).join('')}</div>
    <div class="xc-dr-bar"><span class="xc-co-k">Chọn biến số để tô các công đoạn chịu tác động trên sơ đồ</span><div class="fb-gm-seg xc-dr-seg">${DRIVERS.map(d => `<button type="button" data-v="${d.id}" aria-pressed="false">${d.label}</button>`).join('')}</div></div>
    <div class="pw-src">Nguồn: FPTS – báo cáo DGC 10/05/2024; Bộ Công Thương (giá điện); Sunsirs qua WiData (giá P4); UN Comtrade (xút); Thông tư BCT (hạn ngạch muối). Định tính, không phải hệ số độ nhạy.</div>`;
  host.append(dr);
  const dseg = dr.querySelector('.xc-dr-seg');
  dseg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; setPressed(dseg, on ? b : null); setPressed(tks, null); detail.hidden = true;
    if (!on) { api.clear(); return; }
    const d = DRIVERS.find(x => x.id === b.dataset.v), need = Object.keys(d.nodes).map(nodeById);
    const m = need.some(n => n.modes && !n.modes.includes('all')) ? (need.every(n => !n.modes || n.modes.includes('p4')) ? 'p4' : need.every(n => !n.modes || n.modes.includes('ca')) ? 'ca' : 'all') : 'all';
    setPressed(seg, seg.querySelector(`[data-v="${m}"]`)); api.setMode(m);
    setTimeout(() => api.highlight(Object.keys(d.nodes), d.nodes), 0);
    // Cơ chế hiện ngay dưới sơ đồ (khung chi tiết) để thấy cùng lúc node được tô màu.
    detail.innerHTML = `<button type="button" class="xc-cf-x" aria-label="Đóng">×</button><h4>${esc(d.label)} tăng</h4><p class="xc-dr-path">${esc(d.path)}</p><dl><dt>Doanh nghiệp liên quan</dt><dd>${esc(d.co)}</dd><dt>Chỉ tiêu theo dõi</dt><dd>${esc(d.kpi)}</dd>${d.facts.filter(Boolean).length ? `<dt>Số hiện có</dt><dd>${d.facts.filter(Boolean).map(esc).join(' · ')}</dd>` : ''}</dl>
      <p class="xc-cf-sub"><i class="sq" style="background:${DR_COL.g}"></i> thuận lợi có điều kiện · <i class="sq" style="background:${DR_COL.r}"></i> bất lợi có điều kiện · <i class="sq" style="background:${DR_COL.a}"></i> tùy cơ cấu sản phẩm, khả năng chuyển giá</p>`;
    detail.hidden = false; detail.querySelector('.xc-cf-x').onclick = () => { api.clear(); setPressed(dseg, null); detail.hidden = true; };
    card.scrollIntoView({behavior: 'smooth', block: 'start'});
  });
}
window.XcChain = {build, CFG, DRIVERS, R_NAOH, R_H2};
})();
