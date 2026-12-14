/* Sữa · cấu hình lớp trình bày dùng chung (sector-present.js), 14/12/2026.
   THUẦN TRÌNH BÀY: chỉ chứa selector CSS, nhãn, câu hỏi trung tính. Không chứa số liệu; ô số chép chữ từ node có sẵn trên trang;
   chart "Cùng số với …" vẽ lại đúng model của ChartTypes (chart gốc vẫn nằm nguyên ở Bức tranh ngành).
   Tài liệu: sector-presentation-audit/SHARED_LAYER.md; manifest: sector-presentation-audit/sectors/Sua.manifest.json. */
(() => {
const BT = 'Bức tranh ngành';
const KP = (pane, n, sel) => `#rf-mt2-${pane} .pp-kpis > .kpi:nth-child(${n}) ${sel}`;
const kpi = (k, pane, n, sub, href, target) => ({k, from: KP(pane, n, '.value'), perFrom: KP(pane, n, '.sub'), href, target});
const twin = (id, where, href, target) => ({twin: id, where, href, target});
const ALL = BT + ' › 01 Toàn ngành', SUP = BT + ' › 02 Nguồn sữa nguyên liệu', INP = BT + ' › 03 Giá đầu vào → biên', MKT = BT + ' › 04 Thị trường & tiêu dùng';
const OLINE = '#mt1-ov-outlook .ov-merge';
window.SP_CONFIG = {
  heads: [
    {pane: '#rf-mt1-map', k: '00 · Toàn cảnh ngành', q: 'Sữa đi từ nguồn nguyên liệu tới người tiêu dùng qua những khâu nào?'},
    {pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Những biến và mốc nào cần theo dõi trong các quý tới?'},
    {pane: '#rf-mt2-all', k: '01 · Toàn ngành', q: 'Ngành đang sản xuất nhiều hơn hay ít hơn, và sức mua đi cùng ra sao?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#rf-mt2-supply', k: '02 · Nguồn cung', q: 'Đàn bò và sữa tươi trong nước đáp ứng được bao nhiêu, phần thiếu nhập từ đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#rf-mt2-input', k: '03 · Giá đầu vào → biên', q: 'Giá sữa bột, đường, thức ăn chăn nuôi tác động thế nào lên biên gộp?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#rf-mt2-market', k: '04 · Nhu cầu', q: 'Ai mua sữa, mua bao nhiêu và thị trường đang tăng hay giảm?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#rf-mt2-policy', k: '05 · Chính sách', q: 'Cơ chế chính sách nào áp lên ngành sữa, phạm vi và lộ trình ra sao?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}}
  ],
  groups: [
    {before: '#rf-q-output', label: 'Sản xuất'},
    {before: '#rf-q-demand', label: 'Nhu cầu'}
  ],
  sections: [
    // ----- Tổng quan › 00 Bản đồ ngành -----
    {id: 'sp-sua-ln', after: '#rf-q-map', role: 'Đọc tiếp từ sơ đồ', q: 'Số của từng khâu trong sơ đồ nằm ở chart nào?', links: [
      {href: '?sub=supply#mt2', target: '#rf-q-ds-milk', text: 'Sữa tươi nội địa › ' + SUP + ' › 2.2'},
      {href: '?sub=supply#mt2', target: '#rf-q-ds-import', text: 'Sữa bột & sản phẩm sữa nhập khẩu › ' + SUP + ' › 2.3'},
      {href: '?sub=supply#mt2', target: '#rf-q-ds-self', text: 'Mục tiêu tự chủ 2030 › ' + SUP + ' › 2.5'},
      {href: '?sub=input#mt2', target: '#rf-q-input', text: 'Giá sữa thế giới, đường, thức ăn chăn nuôi › ' + INP + ' › 3.1'},
      {href: '?sub=all#mt2', target: '#rf-q-output', text: 'Sản lượng nhà máy toàn ngành › ' + ALL + ' › 1.1'},
      {href: '?sub=input#mt2', target: '#rf-q-gm', text: 'Biên gộp VNM, MCM › ' + INP + ' › 3.2'},
      {href: '?sub=market#mt2', target: '#rf-q-mpc', text: 'Người tiêu dùng › ' + MKT + ' › 4.2'},
      {href: '?sub=market#mt2', target: '#rf-q-mgeo', text: 'Thị trường nước ngoài › ' + MKT + ' › 4.5'}]},
    {id: 'sp-sua-02', after: '#sp-sua-ln', num: '0.2', role: 'Chuỗi giá trị theo tuyến', q: 'Từng tuyến nguyên liệu và sản phẩm đi qua những chặng nào?'},
    {id: 'sp-sua-03', after: '#sp-sua-02', num: '0.3', role: 'Nguồn lực và kết quả', q: 'Nguyên liệu trong nước, nhập khẩu và sản lượng chế biến nằm ở đâu so với nhau?'},
    {id: 'sp-sua-04', after: '#sp-sua-03', num: '0.4', role: 'Doanh nghiệp và nguồn nguyên liệu', q: 'Trang trại và doanh nghiệp đầu ngành nắm phần nào của chuỗi?'},
    // ----- Tổng quan › 01 Triển vọng (1.1 do sector-overview.js dựng từ outlook-config.js; giữ nguyên) -----
    {id: 'sp-sua-11l', after: OLINE, role: 'Chart nguồn của ba biến', q: 'Số của ba biến lấy từ chart nào?', links: [
      {href: '?sub=all#mt2', target: '#rf-q-output', text: 'Sữa tươi sản xuất › ' + ALL + ' › 1.1'},
      {href: '?sub=all#mt2', target: '#rf-q-powder', text: 'Sữa bột sản xuất › ' + ALL + ' › 1.2'},
      {href: '?sub=input#mt2', target: '#rf-q-input', text: 'Giá sữa bột WMP, SMP › ' + INP + ' › 3.1'},
      {href: '?sub=input#mt2', target: '#rf-q-gm', text: 'Biên gộp VNM, MCM › ' + INP + ' › 3.2'}]},
    {id: 'sp-sua-12', after: '#sp-sua-11l', num: '1.2', role: 'Những thay đổi phía trước', q: 'Những mục tiêu và kế hoạch nào đã có số trên trang?', links: [
      {href: '?sub=supply#mt2', target: '#rf-q-ds-self', text: 'Mục tiêu tự chủ sữa tươi 2030 · 2045 › ' + SUP + ' › 2.5'},
      {href: '?sub=listed#mt14', target: '#chDairyPlan', text: 'Kế hoạch 2026 và kết quả gần nhất › Tài chính ngành › 02 Doanh nghiệp niêm yết'}]},
    {id: 'sp-sua-13', after: '#sp-sua-12', num: '1.3', role: 'Lịch văn bản', q: 'Văn bản nào đã ban hành, đang hiệu lực hoặc sắp tới?', links: [
      {href: '?sub=policy#mt2', target: '#pm-road', text: 'Lộ trình hiệu lực › ' + BT + ' › 05 Chính sách & thuế › 5.4'},
      {href: '?sub=policy#mt2', target: '#pm-change', text: 'Thay đổi cơ chế › ' + BT + ' › 05 Chính sách & thuế › 5.2'},
      {href: '?sub=policy#mt2', target: '#pm-docs', text: 'Văn bản pháp luật › ' + BT + ' › 05 Chính sách & thuế › 5.6'}]}
  ],
  selectors: [
    // ----- 0.2: tuyến (cấp 1) → chặng (cấp 2). Mỗi chặng chỉ dùng chart/ô số đã có ở Bức tranh ngành -----
    {id: 'sp-sua-sel', into: '#sp-sua-02 .sp-body', label: 'Tuyến', segments: [
      {key: 'fresh', label: 'Sữa tươi trong nước', name: 'Sữa tươi trong nước', note: 'Bò sữa → sữa tươi nguyên liệu → chế biến', stages: [
        {key: 'herd', role: '01 · Đầu vào', label: 'Đàn bò sữa', q: 'Đàn bò sữa cả nước đang tăng hay chững lại?', slots: [twin('chDSHerd', SUP, '?sub=supply#mt2', '#rf-q-ds-herd')]},
        {key: 'milk', role: '02 · Sản xuất', label: 'Sữa tươi nguyên liệu', q: 'Sữa tươi nguyên liệu trong nước tăng nhờ đâu?', slots: [twin('chDSMilk', SUP, '?sub=supply#mt2', '#rf-q-ds-milk'), twin('chDSYield', SUP, '?sub=supply#mt2', '#rf-q-ds-milk')]},
        {key: 'farm', role: '03 · Trang trại', label: 'Trang trại tập trung', q: 'Doanh nghiệp nắm bao nhiêu bò trong trang trại tập trung?', slots: [twin('chDSVnmFarm', SUP, '?sub=supply#mt2', '#rf-q-ds-farm'), {href: '?sub=supply#mt2', target: '#rf-q-ds-self', text: 'Xem ở ' + SUP + ' › 2.5 Mức tự chủ sữa tươi so với mục tiêu'}]}]},
      {key: 'import', label: 'Nguyên liệu nhập khẩu', name: 'Nguyên liệu nhập khẩu', note: 'Sữa bột & sản phẩm sữa nhập khẩu, đường, thức ăn chăn nuôi', stages: [
        {key: 'price', role: '01 · Giá', label: 'Giá sữa bột, đường, thức ăn', q: 'Giá sữa bột, đường và thức ăn chăn nuôi đang đi hướng nào?', kpis: [
          kpi('Giá sữa bột WMP', 'input', 1, '', '?sub=input#mt2', '#rf-q-input'), kpi('Giá sữa bột gầy SMP', 'input', 2, '', '?sub=input#mt2', '#rf-q-input')],
          slots: [twin('chDairyInput', INP, '?sub=input#mt2', '#rf-q-input')]},
        {key: 'vol', role: '02 · Nhập khẩu', label: 'Nhập khẩu sữa', q: 'Ngành phải nhập bao nhiêu sữa mỗi năm?', slots: [twin('chDSImpYear', SUP, '?sub=supply#mt2', '#rf-q-ds-import'), twin('chDSImpMonth', SUP, '?sub=supply#mt2', '#rf-q-ds-import')]},
        {key: 'origin', role: '03 · Thị trường', label: 'Nước cung cấp', q: 'Sữa nhập khẩu đến từ đâu?', slots: [twin('chDSImpMkt', SUP, '?sub=supply#mt2', '#rf-q-ds-market'), {href: '?sub=supply#mt2', target: '#rf-q-ds-market', text: 'Xem ở ' + SUP + ' › 2.4 Nhập khẩu sữa theo nước 10T/2026'}]}]},
      {key: 'process', label: 'Chế biến & sản phẩm', name: 'Chế biến & sản phẩm', note: 'Sữa nước, sữa bột, sữa chua · sữa đặc', stages: [
        {key: 'out', role: '01 · Sản lượng', label: 'Sản lượng chế biến', q: 'Sản lượng sữa tươi và sữa bột đang tăng hay giảm?', kpis: [
          kpi('Sữa tươi sản xuất', 'all', 1, '', '?sub=all#mt2', '#rf-q-output'), kpi('Sữa bột sản xuất', 'all', 2, '', '?sub=all#mt2', '#rf-q-powder')],
          slots: [twin('chMilk', ALL, '?sub=all#mt2', '#rf-q-output'), twin('chMilkPowder', ALL, '?sub=all#mt2', '#rf-q-powder')]},
        {key: 'margin', role: '02 · Biên', label: 'Biên gộp doanh nghiệp', q: 'Biên gộp doanh nghiệp đang mở rộng hay thu hẹp?', kpis: [
          kpi('Biên gộp VNM', 'input', 3, '', '?sub=input#mt2', '#rf-q-gm'), kpi('Biên gộp MCM', 'input', 4, '', '?sub=input#mt2', '#rf-q-gm')],
          slots: [twin('chDairyGM', INP, '?sub=input#mt2', '#rf-q-gm'), {href: '?sub=input#mt2', target: '#rf-q-lag', text: 'Xem ở ' + INP + ' › 3.3 Giá nguyên liệu 2 quý trước (giả định phân tích)'}]}]},
      {key: 'consume', label: 'Phân phối & tiêu dùng', name: 'Phân phối & tiêu dùng', note: 'Người tiêu dùng → thị trường → doanh nghiệp đầu ngành', stages: [
        {key: 'dem', role: '01 · Nhân khẩu', label: 'Trẻ sinh, mức sinh', q: 'Số trẻ sinh ra, khách hàng của sữa bột trẻ em, đang giảm bao nhiêu?', slots: [twin('chDMBirth', MKT, '?sub=market#mt2', '#rf-q-mbirth'), twin('chDMTfr', MKT, '?sub=market#mt2', '#rf-q-mbirth')]},
        {key: 'cons', role: '02 · Tiêu dùng', label: 'Sữa tươi bình quân', q: 'Mỗi người Việt dùng bao nhiêu sữa tươi một năm?', slots: [twin('chDMPc', MKT, '?sub=market#mt2', '#rf-q-mpc'), twin('chDMIdx', MKT, '?sub=market#mt2', '#rf-q-mpc')]},
        {key: 'mkt', role: '03 · Thị trường', label: 'Giá trị thị trường', q: 'Giá trị thị trường sữa đang tăng hay giảm?', slots: [twin('chDMMkt', MKT, '?sub=market#mt2', '#rf-q-mmkt')]}]}
    ]},
    // ----- 0.3: một nhóm, mỗi chặng một phạm vi dữ liệu (không ghép hai phạm vi vào một chart) -----
    {id: 'sp-sua-sel3', into: '#sp-sua-03 .sp-body', label: 'Nhóm', segments: [
      {key: 'cap', label: 'Nguồn lực và kết quả', stages: [
        {key: 'dom', role: '01 · Nguồn lực', label: 'Sữa tươi nguyên liệu trong nước', q: 'Sữa tươi nguyên liệu trong nước tăng nhờ đâu?', slots: [twin('chDSMilk', SUP, '?sub=supply#mt2', '#rf-q-ds-milk'), twin('chDSYield', SUP, '?sub=supply#mt2', '#rf-q-ds-milk'), {href: '?sub=supply#mt2', target: '#rf-q-ds-self', text: 'Xem ở ' + SUP + ' › 2.5 Mức tự chủ sữa tươi so với mục tiêu'}]},
        {key: 'res', role: '02 · Kết quả', label: 'Sản lượng chế biến', q: 'Sản lượng sữa tươi và sữa bột sản xuất đang đi hướng nào?', slots: [twin('chMilk', ALL, '?sub=all#mt2', '#rf-q-output'), twin('chMilkPowder', ALL, '?sub=all#mt2', '#rf-q-powder')]},
        {key: 'imp', role: '03 · Cơ cấu', label: 'Nhập khẩu theo thị trường', q: 'Sữa nhập khẩu đến từ đâu?', slots: [twin('chDSImpMkt', SUP, '?sub=supply#mt2', '#rf-q-ds-market')]},
        {key: 'geo', role: '04 · Cơ cấu', label: 'Doanh thu VNM theo thị trường', q: 'Doanh nghiệp đầu ngành tăng trưởng nhờ trong nước hay nước ngoài?', slots: [twin('chDMGeo', MKT, '?sub=market#mt2', '#rf-q-mgeo'), twin('chDMOvs', MKT, '?sub=market#mt2', '#rf-q-mgeo')]}]}
    ]},
    // ----- 0.4: không có bản đồ/tọa độ → trang trại + đường dẫn tới danh mục doanh nghiệp -----
    {id: 'sp-sua-sel4', into: '#sp-sua-04 .sp-body', label: 'Nhóm', segments: [
      {key: 'firm', label: 'Doanh nghiệp', stages: [
        {key: 'farm', role: '01 · Trang trại', label: 'Đàn bò trang trại doanh nghiệp', q: 'Doanh nghiệp nắm bao nhiêu bò trong trang trại tập trung?', slots: [twin('chDSVnmFarm', SUP, '?sub=supply#mt2', '#rf-q-ds-farm'), {href: '?sub=supply#mt2', target: '#rf-q-ds-farm', text: 'Xem ở ' + SUP + ' › 2.6 Đàn bò tại trang trại tập trung cuối 2025'}]},
        {key: 'list', role: '02 · Doanh nghiệp niêm yết', label: 'Doanh thu, lợi nhuận từng mã', q: 'Doanh thu và lợi nhuận từng mã niêm yết ra sao?', slots: [{href: '?sub=listed#mt14', target: '#rf-q-rev', text: 'Xem ở Tài chính ngành › 02 Doanh nghiệp niêm yết'}, {href: '?sub=sector#mt14', text: 'Xem ở Tài chính ngành › 01 Tài chính ngành'}]}]}
    ]}
  ],
  links: [
    {id: 'sp-sua-l-fin', after: '#rf-q-heat', href: '?sub=listed#mt14', text: 'Doanh nghiệp: Tài chính ngành › 02 Doanh nghiệp niêm yết'},
    {id: 'sp-sua-l-cyc', after: '#sp-sua-l-fin', href: '?view=cycle#mt15', text: 'Chu kỳ ngành'},
    {id: 'sp-sua-l-fin3', after: '#rf-q-lag', href: '?sub=sector#mt14', text: 'Doanh nghiệp: Tài chính ngành › 01 Tài chính ngành'}
  ],
  // Nhận định lưu trữ: "Hàm ý" ở ba biến Triển vọng (outlook-config.js, người dùng chốt 30/11/2026), giữ nguyên văn, vẫn hiển thị.
  archives: [1, 2, 3].map(i => ({wrap: [`#mt1-ov-outlook .ov-ol:nth-child(${i}) p:not(.ov-ol-num):not(.ov-ol-next)`], date: '30/11/2026', source: 'Hàm ý · outlook-config.js', open: true}))
};
})();
