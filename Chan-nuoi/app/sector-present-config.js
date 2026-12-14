/* Lớp trình bày dùng chung (assets/sector-present.*), cấu hình riêng cho Chăn nuôi: Tổng quan ngành + Bức tranh ngành.
   Chỉ chứa selector, nhãn, câu hỏi và link tới chart gốc ở Bức tranh ngành. Không chứa số liệu, không vẽ lại chart (không twin);
   chart gốc không bị dời, không bị sửa. */
(function () {
  const FEED = '?sub=feed#mt2', HOG = '?sub=heo#mt2', POL = '?sub=policy&policy=', POLT = '#mt2';
    /* Tổng quan chỉ trỏ tới chart gốc (không vẽ lại): bản vẽ lại kéo theo thanh Số kỳ dùng chung, làm đổi trạng thái Số kỳ của Bức tranh ngành. */
  const T = {chGrain: ['02 · 2.1', 'Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới'], chFeedImp: ['02 · 2.2', 'Nhập khẩu ngô, đậu tương, lúa mì'], chFeedPx: ['02 · 2.3', 'Đơn giá nhập khẩu ngô, đậu tương, lúa mì'], chFeedGap: ['02 · 2.3', 'Giá thế giới và đơn giá nhập về Việt Nam'], chPsd: ['02 · 2.4', 'Cân đối cung cầu thế giới và các nước chính'], chFeed: ['02 · 2.5', 'Sản lượng thức ăn gia súc'], chHerdF: ['02 · 2.6', 'Sản lượng thức ăn và tổng đàn heo so cùng kỳ'], chHerd: ['03 · 3.1', 'Tổng đàn heo cuối kỳ so cùng kỳ'], chPigOut: ['03 · 3.2', 'Sản lượng thịt heo hơi xuất chuồng'], chAsf: ['03 · 3.3', 'Đợt dịch tả heo châu Phi 2025 đi vào tổng đàn và giá heo'], chHog3: ['03 · 3.4', 'Giá heo hơi ba miền đang hồi hay giảm?'], chHog: ['03 · 3.7', 'Giá heo hơi toàn quốc nhiều năm và mùa vụ'], chHogFeed: ['03 · 3.8', 'Giá heo hơi so với giá nguyên liệu thức ăn nhập khẩu'], chImp: ['03 · 3.9', 'Thịt heo nhập khẩu (HS 0203) lũy kế từ đầu năm'], chImpPx: ['03 · 3.9', 'Đơn giá thịt heo nhập khẩu hàm ý'], chPoultry: ['03 · 3.10', 'Sản lượng thịt gia cầm hơi xuất chuồng']};
  const feedSlot = (id, target) => ({href: FEED, target, text: 'Xem ở Bức tranh ngành › ' + T[id][0] + ' ' + T[id][1]});
  const hogSlot = (id, target) => ({href: HOG, target, text: 'Xem ở Bức tranh ngành › ' + T[id][0] + ' ' + T[id][1]});
  const al = (href, target, where, id) => ({href, target, text: 'Xem ở ' + where + ' › ' + T[id][0] + ' ' + T[id][1]});
  const lk = (href, target, text) => ({href, target, text: 'Xem ở Bức tranh ngành › ' + text});

  window.SP_CONFIG = {
    heads: [
      {pane: '#rf-mt1-map', k: '00 · Bản đồ ngành', q: 'Chuỗi thức ăn, chăn nuôi và tiêu thụ gắn với những doanh nghiệp nào?'},
      {pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Những biến nào cần theo dõi trong các quý tới?'},
      {pane: '#rf-mt2-all', k: '01 · Toàn ngành', q: 'Kết quả của chuỗi đang ở đâu, nguyên nhân nào đứng sau, và truyền dẫn qua những khâu nào?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#rf-mt2-feed', k: '02 · Thức ăn chăn nuôi', q: 'Giá nguyên liệu, nhập khẩu và sản lượng thức ăn đang ở đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#rf-mt2-heo', k: '03 · Chăn nuôi heo', q: 'Tổng đàn, xuất chuồng và giá heo hơi đang ở đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#rf-mt2-policy', k: '04 · Chính sách', q: 'Văn bản nào liên quan tới thức ăn, trang trại và thịt?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}}
    ],

    /* Nhãn nhóm theo business driver trong khâu Đầu ra của pane Chăn nuôi heo (thứ tự chart không đổi) */
    groups: [
      {before: '#rf-q-hog', label: 'Định giá'},
      {before: '#rf-q-import', label: 'Cạnh tranh'}
    ],

    sections: [
      /* Bức tranh › 01 Toàn ngành: chỉ link tới chart gốc (không dời, không vẽ lại), đọc theo Kết quả → Nguyên nhân → Truyền dẫn.
         Thứ tự card trong pane Thức ăn / Chăn nuôi heo giữ theo chuỗi Đầu vào → Sản xuất → Đầu ra (đổi sẽ tách ASF khỏi tổng đàn và giá khỏi nguyên liệu). */
      {id: 'sp-cn-all1', into: '#sp-cn-all', num: '1', role: 'Kết quả',
       q: 'Giá heo hơi, xuất chuồng và sản lượng thức ăn đang ở đâu?',
       links: [
         al(HOG, '#rf-q-hog', 'Chăn nuôi heo', 'chHog3'), al(HOG, '#rf-q-long', 'Chăn nuôi heo', 'chHog'),
         al(HOG, '#rf-q-out', 'Chăn nuôi heo', 'chPigOut'), al(FEED, '#rf-q-feed', 'Thức ăn chăn nuôi', 'chFeed')
       ]},
      {id: 'sp-cn-all2', after: '#sp-cn-all1', num: '2', role: 'Nguyên nhân',
       q: 'Tổng đàn, dịch bệnh và giá nguyên liệu đang tác động ra sao?',
       links: [
         al(HOG, '#rf-q-herd', 'Chăn nuôi heo', 'chHerd'), al(HOG, '#rf-q-asf-2025', 'Chăn nuôi heo', 'chAsf'),
         al(FEED, '#rf-q-input', 'Thức ăn chăn nuôi', 'chGrain'), al(FEED, '#rf-q-feedimp', 'Thức ăn chăn nuôi', 'chFeedImp'),
         al(FEED, '#rf-q-psd', 'Thức ăn chăn nuôi', 'chPsd')
       ]},
      {id: 'sp-cn-all3', after: '#sp-cn-all2', num: '3', role: 'Truyền dẫn',
       q: 'Giá nguyên liệu, thịt nhập khẩu và protein thay thế truyền sang giá heo và cầu thức ăn thế nào?',
       links: [
         al(HOG, '#rf-q-hog-feed', 'Chăn nuôi heo', 'chHogFeed'), al(FEED, '#rf-q-feed-herd', 'Thức ăn chăn nuôi', 'chHerdF'),
         al(HOG, '#rf-q-import', 'Chăn nuôi heo', 'chImp'), al(HOG, '#rf-q-poultry', 'Chăn nuôi heo', 'chPoultry'),
         {href: '?sub=policy#mt2', text: 'Xem ở Chính sách › Văn bản và sự kiện liên quan tới thức ăn, trang trại và thịt'}
       ]},
      {id: 'sp-cn-02', after: '#rf-q-map', num: '0.2', role: 'Chuỗi giá trị theo phân khúc',
       q: 'Mỗi phân khúc của chuỗi được đọc bằng những chỉ tiêu nào?',
       links: [
         {href: '?sub=dn#mt14', text: 'Tài chính ngành › Doanh nghiệp niêm yết'},
         {href: '?cy=all#mt15', text: 'Chu kỳ ngành'}
       ]},
      {id: 'sp-cn-12', after: '#mt1-ov-outlook .ov-ol-wrap', num: '1.2', role: 'Những thay đổi phía trước',
       q: 'Những mốc nào phía trước đã có trên trang?',
       links: [
         lk(POL + 'meat' + POLT, '#sp-pane-meat .sp-layout', 'Chính sách › Thịt & thương mại › Thuế nhập khẩu thịt heo đông lạnh theo năm'),
         lk(POL + 'meat' + POLT, '#sp-pane-meat .sp-layout', 'Chính sách › Thịt & thương mại › TP.HCM gom lò giết mổ: thịt heo dồn về đâu?'),
         lk(FEED, '#rf-q-psd', '02 · 2.4 Cân đối cung cầu thế giới và các nước chính (chuyển “Gồm dự báo USDA” để xem niên vụ dự báo)')
       ]},
      {id: 'sp-cn-13', after: '#sp-cn-12', num: '1.3', role: 'Lịch văn bản và sự kiện',
       q: 'Văn bản nào đã ban hành, văn bản nào đang kiến nghị sửa?',
       links: [
         lk(POL + 'input' + POLT, '#sp-pane-input .sp-layout', 'Chính sách › Thức ăn & đầu vào › Thuế GTGT ở khâu thức ăn chăn nuôi qua ba giai đoạn luật'),
         lk(POL + 'input' + POLT, '#sp-pane-input .sp-layout', 'Chính sách › Thức ăn & đầu vào › Thuế nhập khẩu MFN trước và sau NĐ 73/2025'),
         lk(POL + 'farm' + POLT, '#sp-pane-farm .sp-layout', 'Chính sách › Trang trại & dịch bệnh › Mức hỗ trợ heo buộc tiêu hủy do dịch qua các văn bản'),
         lk(POL + 'meat' + POLT, '#sp-pane-meat .sp-layout', 'Chính sách › Thịt & thương mại › Cơ cấu lượng thịt heo nhập khẩu theo xuất xứ')
       ]}
    ],

    /* Triển vọng 1.1 (khối của engine): link từ từng biến tới chart nguồn của chính số đang hiển thị */
    links: [
      {id: 'sp-cn-l-src', after: '#mt1-ov-outlook .ov-ol-card', href: HOG, target: '#rf-q-long', text: 'Xem ở Bức tranh ngành › 03 · 3.7 Giá heo hơi toàn quốc nhiều năm và mùa vụ'},
      {id: 'sp-cn-l-src2', after: '#sp-cn-l-src', href: HOG, target: '#rf-q-out', text: 'Xem ở Bức tranh ngành › 03 · 3.2 Sản lượng heo hơi xuất chuồng'},
      {id: 'sp-cn-l-src3', after: '#sp-cn-l-src2', href: FEED, target: '#rf-q-input', text: 'Xem ở Bức tranh ngành › 02 · 2.1 Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới'},
      {id: 'sp-cn-l-src4', after: '#sp-cn-l-src3', href: FEED, target: '#rf-q-feed', text: 'Xem ở Bức tranh ngành › 02 · 2.5 Sản lượng thức ăn chăn nuôi'},
      {id: 'sp-cn-l-src5', after: '#sp-cn-l-src4', href: HOG, target: '#rf-q-herd', text: 'Xem ở Bức tranh ngành › 03 · 3.1 Tổng đàn heo cuối kỳ so cùng kỳ'},
      /* Sơ đồ 0.1: từng khâu trỏ tới chart cùng chủ đề */
      {id: 'sp-cn-l-n1', after: '#rf-q-map .pp-main', href: FEED, target: '#rf-q-input', text: 'Xem ở Bức tranh ngành › Khâu Đầu vào (ngô, khô đậu tương) › 02 · 2.1 Giá nguyên liệu thế giới'},
      {id: 'sp-cn-l-n2', after: '#sp-cn-l-n1', href: FEED, target: '#rf-q-feed', text: 'Xem ở Bức tranh ngành › Nhà máy thức ăn chăn nuôi › 02 · 2.5 Sản lượng thức ăn'},
      {id: 'sp-cn-l-n3', after: '#sp-cn-l-n2', href: HOG, target: '#rf-q-herd', text: 'Xem ở Bức tranh ngành › Chăn nuôi › 03 · 3.1 Tổng đàn'},
      {id: 'sp-cn-l-n4', after: '#sp-cn-l-n3', href: HOG, target: '#rf-q-hog', text: 'Xem ở Bức tranh ngành › Heo hơi xuất chuồng › 03 · 3.4 Giá heo hơi ba miền'},
      {id: 'sp-cn-l-n5', after: '#sp-cn-l-n4', href: HOG, target: '#rf-q-import', text: 'Xem ở Bức tranh ngành › Thịt heo nhập khẩu › 03 · 3.9 Thịt heo nhập khẩu (HS 0203)'}
    ],

    selectors: [{id: 'sp-cn-sel', into: '#sp-cn-02 .sp-body', label: 'Phân khúc', param: null, segments: [
      {key: 'feed', label: 'Thức ăn chăn nuôi', name: 'Thức ăn chăn nuôi',
       note: 'Ngô, khô đậu nhập khẩu → nhà máy thức ăn → cám cho đàn heo, gia cầm',
       tickers: [{t: 'DBC'}, {t: 'BAF'}, {t: 'HPA'}, {t: 'MML'}],
       stages: [
         {key: 'price', role: '01 · Đầu vào', label: 'Giá nguyên liệu thế giới', q: 'Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới đang đi thế nào?', slots: [feedSlot('chGrain', '#rf-q-input')]},
         {key: 'imp', role: '02 · Đầu vào', label: 'Nhập khẩu nguyên liệu', q: 'Nhập khẩu nguyên liệu thức ăn tăng về lượng hay về tiền?', slots: [feedSlot('chFeedImp', '#rf-q-feedimp')]},
         {key: 'px', role: '03 · Đầu vào', label: 'Giá nhập so với giá thế giới', q: 'Nguyên liệu nhập về Việt Nam giá bao nhiêu, so với giá thế giới?', slots: [feedSlot('chFeedPx', '#rf-q-feedpx'), feedSlot('chFeedGap', '#rf-q-feedpx')]},
         {key: 'psd', role: '04 · Nguồn cung', label: 'Cung cầu thế giới', q: 'Cung cầu ngô, lúa mì, đậu tương thế giới đang dư hay thiếu?', slots: [feedSlot('chPsd', '#rf-q-psd')]},
         {key: 'make', role: '05 · Sản xuất', label: 'Sản lượng thức ăn', q: 'Sản lượng thức ăn chăn nuôi đang tăng hay giảm?', slots: [feedSlot('chFeed', '#rf-q-feed')]},
         {key: 'herd', role: '06 · Đầu ra', label: 'Thức ăn so với tổng đàn heo', q: 'Cầu thức ăn đi theo tổng đàn heo thế nào?', slots: [feedSlot('chHerdF', '#rf-q-feed-herd')]}
       ]},
      {key: 'hog', label: 'Chăn nuôi heo', name: 'Chăn nuôi heo',
       note: 'Thức ăn, con giống, dịch bệnh → tổng đàn, xuất chuồng → giá heo hơi',
       tickers: [{t: 'DBC'}, {t: 'BAF'}, {t: 'HPA'}, {t: 'HAG'}, {t: 'MML'}],
       stages: [
         {key: 'herd', role: '01 · Nguồn cung', label: 'Tổng đàn', q: 'Tổng đàn heo cuối kỳ tăng bao nhiêu so với cùng kỳ?', slots: [hogSlot('chHerd', '#rf-q-herd')]},
         {key: 'out', role: '02 · Sản xuất', label: 'Xuất chuồng', q: 'Sản lượng heo hơi xuất chuồng tăng hay giảm?', slots: [hogSlot('chPigOut', '#rf-q-out')]},
         {key: 'asf', role: '03 · Nguồn cung', label: 'Dịch tả heo châu Phi 2025', q: 'Đợt dịch tả heo châu Phi 2025 đã đi vào tổng đàn và giá heo ra sao?', slots: [hogSlot('chAsf', '#rf-q-asf-2025')]},
         {key: 'hog3', role: '04 · Định giá', label: 'Giá heo hơi ba miền', q: 'Giá heo hơi ba miền đang ở đâu?', slots: [hogSlot('chHog3', '#rf-q-hog'),
           {href: HOG, target: '#rf-q-spread', text: 'Xem ở Bức tranh ngành › 03 · 3.5 Chênh lệch giá heo hơi giữa các miền'},
           {href: HOG, target: '#rf-q-breadth', text: 'Xem ở Bức tranh ngành › 03 · 3.6 Độ rộng theo tỉnh'}]},
         {key: 'long', role: '05 · Định giá', label: 'Giá nhiều năm và mùa vụ', q: 'Giá hiện tại đứng đâu trong nhiều năm và so với mùa vụ?', slots: [hogSlot('chHog', '#rf-q-long')]},
         {key: 'feedpx', role: '06 · Đầu vào → định giá', label: 'Giá heo so với nguyên liệu', q: 'Giá heo đi cùng hay ngược giá nguyên liệu thức ăn?', slots: [hogSlot('chHogFeed', '#rf-q-hog-feed')]}
       ]},
      {key: 'meat', label: 'Chế biến & tiêu thụ', name: 'Chế biến và tiêu thụ',
       note: 'Chuỗi thịt truyền thống, chuỗi thịt công nghiệp, kênh phân phối; thịt heo nhập khẩu',
       tickers: [{t: 'DBC'}, {t: 'BAF'}, {t: 'HAG'}, {t: 'MML'}],
       stages: [
         {key: 'imp', role: '01 · Cạnh tranh', label: 'Thịt heo nhập khẩu', q: 'Thịt heo nhập khẩu cạnh tranh bao nhiêu, giá bao nhiêu, từ đâu?', slots: [hogSlot('chImp', '#rf-q-import'), hogSlot('chImpPx', '#rf-q-import'),
           {href: HOG, target: '#rf-q-import', text: 'Xem ở Bức tranh ngành › 03 · 3.9 Thịt heo nhập khẩu theo xuất xứ'}]},
         {key: 'poultry', role: '02 · Cạnh tranh', label: 'Gia cầm', q: 'Cung protein thay thế (gia cầm) đi thế nào?', slots: [hogSlot('chPoultry', '#rf-q-poultry')]},
         {key: 'policy', role: '03 · Chính sách', label: 'Chính sách thịt & thương mại', q: 'Thuế và quy hoạch giết mổ liên quan tới thịt heo ra sao?', slots: [
           {href: POL + 'meat' + POLT, target: '#sp-pane-meat .sp-layout', text: 'Xem ở Bức tranh ngành › 04 Chính sách › 3. Thịt & thương mại'}]}
       ]}
    ]}],

    /* Hàm ý viết tay trong cấu hình Triển vọng (outlook-config.js, 30/11/2026): giữ nguyên chữ, tách khỏi số liệu hiện hành */
    archives: [1, 2, 3].map(n => ({wrap: ['#mt1-ov-outlook .ov-ol-grid > .ov-ol:nth-child(' + n + ') p:not(.ov-ol-num):not(.ov-ol-next)'], date: '30/11/2026', source: 'Cấu hình Triển vọng · Hàm ý', open: true}))
  };
})();
