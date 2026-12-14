/* Cấu hình trình bày Tổng quan ngành + Bức tranh ngành của ngành Đường (14/12/2026).
   Dùng lớp chung app/sector-present.js (SHARED_LAYER.md). THUẦN TRÌNH BÀY: chỉ selector CSS, nhãn, câu hỏi trung tính, link.
   Không chứa số liệu: ô số chép chữ từ node có sẵn; "Cùng số với …" vẽ lại chính model của chart gốc; không đổi route cũ. */
(() => {
  // ô số của Bức tranh ngành (chép chữ đang hiển thị: giá trị, kỳ lấy từ nhãn gốc)
  const kp = (pane, n) => `#sg-mt2-${pane} .pp-kpis > .kpi:nth-child(${n})`;
  const kpi = (k, pane, n, href, target) => ({k, from: kp(pane, n) + ' .v', perFrom: kp(pane, n) + ' .l', href, target, goText: 'Xem chart'});
  const ALL = '?sub=all#mt2', WORLD = '?sub=world#mt2', VN = '?sub=vn#mt2', POL = '?sub=policy#mt2';

  window.SP_CONFIG = {
    // 1 · Đầu pane: "NN · vai trò" + câu hỏi trung tính. Header cũ (.pp-head / .ov-head) giữ nguyên, vẫn ẩn theo quyết định cũ.
    heads: [
      {pane: '#sg-mt1-map', k: '00 · Toàn cảnh ngành', q: 'Đường đến thị trường qua những tuyến nào, và doanh nghiệp niêm yết đứng ở mắt xích nào?'},
      {pane: '#mt1-ov-outlook', k: '01 · Biến cần theo dõi', q: 'Những biến nào cần theo dõi và những mốc nào đang ở phía trước?'},
      {pane: '#sg-mt2-all', k: '01 · Toàn ngành', q: 'Giá đường và cân đối cung – cầu, thế giới và Việt Nam, đang ở đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#sg-mt2-world', k: '02 · Thị trường thế giới', q: 'Thời tiết, tồn kho và các trung tâm cung – cầu thế giới đang chuyển động ra sao?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#sg-mt2-vn', k: '03 · Việt Nam', q: 'Từ vùng mía đến giá bán, đường nội địa cạnh tranh với nguồn nào?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#sg-mt2-policy', k: '04 · Chính sách', q: 'Phòng vệ thương mại, hạn ngạch – thuế và thuế tiêu thụ đặc biệt tác động qua kênh nào?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}}
    ],

    // 3 · Mục đánh số. Dời node có sẵn (không clone). 0.1 → 0.4 và 1.2 → 1.3 (1.1 do engine Triển vọng dựng sẵn).
    sections: [
      {id: 'sp-sg-01', num: '0.1', role: 'Bản đồ hệ thống', q: 'Đường đi qua những tuyến nào từ nguyên liệu đến thị trường?',
       move: ['[data-block-id="sugar-vc"]'],
       links: [
         {href: '?sub=map#mt1', target: '#sp-sel-sg-02 .sp-seg[data-sp-seg="cane"] .sp-stage[data-sp-stage="in"]', text: 'Mở chặng ở 0.2 › Tuyến 1 · Đường từ mía trong nước'},
         {href: '?sub=map#mt1', target: '#sp-sel-sg-02 .sp-seg[data-sp-seg="refine"] .sp-stage[data-sp-stage="in"]', text: 'Mở chặng ở 0.2 › Tuyến 2 · Tinh luyện đường thô'},
         {href: '?sub=map#mt1', target: '#sp-sel-sg-02 .sp-seg[data-sp-seg="import"] .sp-stage[data-sp-stage="in"]', text: 'Mở chặng ở 0.2 › Tuyến 3 · Đường nhập khẩu'},
         {href: '?sub=map#mt1', target: '#sp-sel-sg-02 .sp-seg[data-sp-seg="hfcs"] .sp-stage[data-sp-stage="sell"]', text: 'Mở chặng ở 0.2 › Tuyến 4 · HFCS'},
         {href: ALL, text: 'Xem ở Bức tranh ngành › 01 Toàn ngành'},
         {href: WORLD, text: 'Xem ở Bức tranh ngành › 02 Thị trường thế giới'},
         {href: VN, text: 'Xem ở Bức tranh ngành › 03 Việt Nam'},
         {href: POL, text: 'Xem ở Bức tranh ngành › 04 Chính sách'}
       ]},
      {id: 'sp-sg-02', after: '#sp-sg-01', num: '0.2', role: 'Chuỗi giá trị theo tuyến', q: 'Mỗi tuyến tạo giá trị ở chặng nào, và có chart nào ở Bức tranh ngành?'},
      {id: 'sp-sg-03', after: '#sp-sg-02', num: '0.3', role: 'Cơ cấu & cân đối', q: 'Nguồn cung và tiêu thụ đường đang cân đối ra sao?'},
      {id: 'sp-sg-04', after: '#sp-sg-03', num: '0.4', role: 'Doanh nghiệp × mắt xích', q: 'Doanh nghiệp niêm yết tham gia ở những mắt xích nào?',
       move: ['[data-block-id="sugar-vc-co"]'],
       links: [
         {href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'},
         {href: VN, target: '#sg-q-finmargin', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.6 Biên lợi nhuận doanh nghiệp'}
       ]},
      {id: 'sp-sg-12', after: '#mt1-ov-outlook .ov-ol-wrap', num: '1.2', role: 'Phía trước: cung – cầu', q: 'Dự báo niên vụ tới đã công bố cho thấy gì về cung – cầu?'},
      {id: 'sp-sg-13', after: '#sp-sg-12', num: '1.3', role: 'Lịch văn bản', q: 'Chính sách nào đã ban hành và mốc nào còn hiệu lực phía trước?',
       links: [
         {href: POL, target: '#sp-pane-trade > :first-child', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 1. Phòng vệ thương mại'},
         {href: POL, target: '#sp-pane-tariff > :first-child', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 2. Thuế nhập khẩu & hạn ngạch'},
         {href: POL, target: '#sp-pane-demand > :first-child', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 3. Cầu & chất tạo ngọt thay thế'}
       ]}
    ],

    // 5 · Selector 2 cấp (0.2) và các khối "Cùng số với …". Mỗi slot twin vẽ lại chính model của chart gốc; luôn kèm link.
    selectors: [
      {id: 'sp-sel-sg-02', into: '#sp-sg-02 .sp-body', label: 'Tuyến', segments: [
        {key: 'cane', label: 'Mía trong nước', name: 'Tuyến 1 · Đường từ mía trong nước',
         tickers: ['SBT', 'QNS', 'LSS', 'SLS', 'KTS'].map(t => ({t, href: '?sub=listed#mt14'})),
         stages: [
           {key: 'in', role: '01 · Đầu vào', label: 'Vùng mía, giá mía', q: 'Vùng mía và giá mía nguyên liệu đang đi thế nào?',
            kpis: [kpi('Giá mía', 'vn', 3, VN, '#sg-q-caneprice')],
            slots: [
              {twin: 'chCaneArea', where: 'Bức tranh ngành › 03 Việt Nam › 3.1', href: VN, target: '#sg-q-area', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.1'},
              {twin: 'chCanePrice', where: 'Bức tranh ngành › 03 Việt Nam › 3.2', href: VN, target: '#sg-q-caneprice', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.2'}]},
           {key: 'make', role: '02 · Sản xuất', label: 'Mía ép, sản lượng đường', q: 'Nhà máy ép được bao nhiêu mía và làm ra bao nhiêu đường?',
            kpis: [kpi('Sản lượng đường', 'vn', 1, ALL, '#sg-q-vnbal')],
            slots: [
              {twin: 'chCaneCrush', where: 'Bức tranh ngành › 03 Việt Nam › 3.3', href: VN, target: '#sg-q-crush', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.3'},
              {href: ALL, target: '#sg-q-vnbal', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.4 Sản lượng đường, tiêu thụ nội địa và tồn kho'}]},
           {key: 'sell', role: '03 · Đầu ra', label: 'Giá bán, biên doanh nghiệp', q: 'Giá bán đường nội địa và biên của doanh nghiệp niêm yết đang đi thế nào?',
            slots: [
              {twin: 'chSgFinMargin', where: 'Bức tranh ngành › 03 Việt Nam › 3.6', href: VN, target: '#sg-q-finmargin', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.6'},
              {href: ALL, target: '#sg-q-vnprice', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.2 Giá đường trong nước'}]}
         ]},
        {key: 'refine', label: 'Tinh luyện đường thô', name: 'Tuyến 2 · Tinh luyện đường thô',
         tickers: ['SBT', 'QNS', 'LSS'].map(t => ({t, href: '?sub=listed#mt14'})),
         stages: [
           {key: 'in', role: '01 · Đầu vào', label: 'Giá đường thô thế giới', q: 'Giá đường thô thế giới đang ở đâu so với thời tiết và tồn kho?',
            kpis: [kpi('Giá đường thế giới', 'world', 1, WORLD, '#sg-q-cycle')],
            slots: [
              {twin: 'chFastPrice', where: 'Bức tranh ngành › 01 Toàn ngành › 1.1', href: ALL, target: '#sg-q-price', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.1'},
              {twin: 'ch-sugar-cycle-price', where: 'Bức tranh ngành › 02 Thị trường thế giới › 2.1', href: WORLD, target: '#sg-q-cycle', text: 'Xem ở Bức tranh ngành › 02 Thị trường thế giới › 2.1'}]},
           {key: 'sell', role: '03 · Đầu ra', label: 'Giá đường RE trong nước', q: 'Giá đường tinh luyện trong nước đang ở đâu?',
            slots: [
              {href: ALL, target: '#sg-q-vnprice', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.2 Giá đường trong nước (RS, RE)'}]}
         ]},
        {key: 'import', label: 'Nhập khẩu', name: 'Tuyến 3 · Đường nhập khẩu đi thẳng vào thị trường',
         stages: [
           {key: 'in', role: '01 · Tiếp cận thị trường', label: 'Hạn ngạch, thuế', q: 'Hạn ngạch và thuế nhập khẩu đang áp dụng thế nào?',
            slots: [
              {href: POL, target: '#sp-pane-tariff > :first-child', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 2. Thuế nhập khẩu & hạn ngạch'},
              {href: POL, target: '#sp-pane-trade > :first-child', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 1. Phòng vệ thương mại'}]},
           {key: 'sell', role: '03 · Đầu ra', label: 'Nhập khẩu, đường lậu (ước tính)', q: 'Nhập khẩu chính ngạch và đường lậu (ước tính) đang ở mức nào?',
            kpis: [kpi('Nhập khẩu đường', 'vn', 2, VN, '#sg-q-imp')],
            slots: [
              {twin: 'chImports', where: 'Bức tranh ngành › 03 Việt Nam › 3.4', href: VN, target: '#sg-q-imp', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.4'},
              {twin: 'chSmuggled', where: 'Bức tranh ngành › 03 Việt Nam › 3.5', href: VN, target: '#sg-q-smuggle', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.5'}]}
         ]},
        {key: 'hfcs', label: 'HFCS', name: 'Tuyến 4 · Sản phẩm thay thế (HFCS)',
         stages: [
           {key: 'sell', role: '03 · Đầu ra', label: 'Nhập khẩu HFCS', q: 'Siro HFCS nhập khẩu đang ở mức nào, và thuế tiêu thụ đặc biệt đi theo lộ trình nào?',
            slots: [
              {twin: 'chHfcs', where: 'Bức tranh ngành › 03 Việt Nam › 3.5', href: VN, target: '#sg-q-smuggle', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.5'},
              {href: POL, target: '#sp-pane-demand > :first-child', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 3. Cầu & chất tạo ngọt thay thế'}]}
         ]}
      ]},

      {id: 'sp-sel-sg-03', into: '#sp-sg-03 .sp-body', label: 'Nhóm câu hỏi', segments: [
        {key: 'bal', label: 'Cân đối', stages: [
          {key: 'vn', role: '01 · Việt Nam', label: 'Cung – cầu, tồn kho', q: 'Sản lượng đường so với tiêu thụ nội địa và tồn kho cuối niên vụ đang ở mức nào?',
           slots: [
             {twin: 'chSupplyDemand', where: 'Bức tranh ngành › 01 Toàn ngành › 1.4', href: ALL, target: '#sg-q-vnbal', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.4'},
             {twin: 'chStocks', where: 'Bức tranh ngành › 01 Toàn ngành › 1.4', href: ALL, target: '#sg-q-vnbal', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.4'}]},
          {key: 'price', role: '02 · Giá', label: 'Giá so với khu vực', q: 'Giá đường Việt Nam so với các nước trong khu vực ra sao?',
           slots: [
             {twin: 'chRegional', where: 'Bức tranh ngành › 01 Toàn ngành › 1.2', href: ALL, target: '#sg-q-vnprice', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.2'}]},
          {key: 'world', role: '03 · Thế giới', label: 'Cơ cấu cung – cầu thế giới', q: 'Cơ cấu sản xuất và tiêu dùng đường thế giới theo nước ra sao?',
           slots: [
             {twin: 'ch-sugar-world-share-prod', where: 'Bức tranh ngành › 02 Thị trường thế giới › 2.2', href: WORLD, target: '#sg-q-prod', text: 'Xem ở Bức tranh ngành › 02 Thị trường thế giới › 2.2'},
             {twin: 'ch-sugar-world-share-cons', where: 'Bức tranh ngành › 02 Thị trường thế giới › 2.4', href: WORLD, target: '#sg-q-demand', text: 'Xem ở Bức tranh ngành › 02 Thị trường thế giới › 2.4'}]}
        ]}
      ]},

      {id: 'sp-sel-sg-12', into: '#sp-sg-12 .sp-body', label: 'Dự báo', segments: [
        {key: 'fc', label: 'Dự báo niên vụ', stages: [
          {key: 'a', role: 'Dự báo', label: 'Dự báo niên vụ', q: '',
           slots: [
             {twin: 'ch-sugar-11-sd', where: 'Bức tranh ngành › 01 Toàn ngành › 1.3', href: ALL, target: '#sg-q-wbal', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.3'},
             {twin: 'ch-sugar-country-yoy', where: 'Bức tranh ngành › 02 Thị trường thế giới › 2.3', href: WORLD, target: '#sg-q-yoy', text: 'Xem ở Bức tranh ngành › 02 Thị trường thế giới › 2.3'}]}
        ]}
      ]}
    ],

    // Triển vọng 1.1: mỗi biến trỏ tới chart thật (ô số do engine Triển vọng dựng, giữ nguyên)
    links: [
      {id: 'sp-sg-l11a', into: '#mt1-ov-outlook .ov-ol-grid > .ov-ol:nth-child(1)', href: ALL, target: '#sg-q-price', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.1 Giá đường thế giới'},
      {id: 'sp-sg-l11b', into: '#mt1-ov-outlook .ov-ol-grid > .ov-ol:nth-child(2)', href: ALL, target: '#sg-q-wbal', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.3 Cung – cầu thế giới'},
      {id: 'sp-sg-l11c', into: '#mt1-ov-outlook .ov-ol-grid > .ov-ol:nth-child(3)', href: ALL, target: '#sg-q-vnbal', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành › 1.4 Cân đối trong nước'},
      {id: 'sp-sg-l11d', into: '#mt1-ov-outlook .ov-ol-grid > .ov-ol:nth-child(3)', href: VN, target: '#sg-q-imp', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.4 Nhập khẩu'},
      {id: 'sp-sg-l11e', into: '#mt1-ov-outlook .ov-ol-grid > .ov-ol:nth-child(3)', href: VN, target: '#sg-q-caneprice', text: 'Xem ở Bức tranh ngành › 03 Việt Nam › 3.2 Giá mía'},
      // Bức tranh ngành: nối sang tab Chu kỳ ngành và Tài chính ngành (chỉ link, đọc sẵn nội dung ở các tab đó)
      {id: 'sp-sg-lcy', into: '#sg-mt2-all .sp-head', href: '#mt15', text: 'Xem ở Chu kỳ ngành ›'},
      {id: 'sp-sg-lfin', into: '#sg-mt2-vn .sp-head', href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'}
    ]
  };
})();
