/* Dệt may · cấu hình lớp trình bày dùng chung (app/sector-present.js). 14/12/2026.
   CHỈ chứa selector CSS, nhãn và câu hỏi trung tính. Không có số liệu: ô số chép chữ từ node đang hiển thị; link giữ route cũ (?sub=…#mtN).
   Id/anchor cũ (tov-01…04, tx-q-*, dm-*) không đổi. Số thứ tự UI mới độc lập với id lưu trữ. */
(() => {
'use strict';
const B = '?sub=yarn#mt2', G = '?sub=garment#mt2', M = '?sub=market#mt2', A = '?sub=all#mt2';
const X = 'Xem ở Bức tranh ngành › ';
const lk = (href, target, text) => ({href, target, text: X + text});
const back = {href: '?sub=map#mt1', text: 'Bản đồ ngành'};
const kp = (n, k, href, target) => ({k, from: `#of-mt2-all .pp-kpis > .kpi:nth-child(${n}) .value`, perFrom: `#of-mt2-all .pp-kpis > .kpi:nth-child(${n}) .delta`, href, target, goText: 'Xem chart'});

window.SP_CONFIG = {
  heads: [
    {pane: '#of-mt1-map', k: '00 · Toàn cảnh ngành', q: 'Chuỗi dệt may Việt Nam vận hành thế nào và doanh nghiệp niêm yết đứng ở đâu?'},
    {pane: '#of-mt1-outlook', k: '01 · Triển vọng', q: 'Những biến nào cần theo dõi và mốc chính sách nào đang ở phía trước?'},
    {pane: '#of-mt2-all', k: '01 · Toàn ngành', q: 'Xuất khẩu dệt may đang ở quy mô nào và đến từ khối nào?', back},
    {pane: '#of-mt2-yarn', k: '02 · Sợi & xơ', q: 'Xuất khẩu xơ, sợi và giá nguyên liệu đang diễn biến thế nào?', back},
    {pane: '#of-mt2-garment', k: '03 · Dệt nhuộm – May', q: 'Sản lượng, nguyên liệu và chi phí sản xuất đang thay đổi thế nào?', back},
    {pane: '#of-mt2-market', k: '04 · Thị trường & nhãn hàng', q: 'Cầu tiêu dùng, tồn kho và thị phần ở các thị trường lớn đang thay đổi thế nào?', back},
    {pane: '#of-mt2-policy', k: '05 · Chính sách', q: 'Chính sách thương mại và chi phí nào đang liên quan tới chuỗi dệt may?', back}
  ],

  // Tổng quan 0.2: phân khúc → chặng. Chart gốc nằm ở Bức tranh ngành (link); bảng mô hình kinh doanh (tov-04) được dời nguyên khối vào chặng "Mô hình" của khâu May.
  selectors: [{
    id: 'sp-dm-sel', into: '#tov-sel .ov-merge-b', label: 'Phân khúc',
    segments: [
      {key: 'fiber', label: 'Sợi & xơ', name: 'Sợi & xơ', note: 'Nguyên liệu · Kéo sợi', stages: [
        {key: 'out', role: '01 · Đầu ra', label: 'Xuất khẩu xơ, sợi', sub: 'Lượng và giá', q: 'Xuất khẩu xơ, sợi tăng nhờ lượng hay nhờ giá?',
          slots: [lk(B, '#tx-q-yarnexp', '02 Sợi & xơ · Xuất khẩu xơ, sợi tăng nhờ lượng hay nhờ giá?')]},
        {key: 'in', role: '02 · Đầu vào', label: 'Nguyên liệu', sub: 'Giá bông, xơ, PTA/MEG; nhập khẩu', q: 'Giá nguyên liệu và lượng nhập bông, xơ sợi đang diễn biến ra sao?',
          slots: [lk(B, '#tx-q-cotton', '02 Sợi & xơ · Giá bông thế giới đang lên hay xuống?'),
                  lk(B, '#tx-q-cottonimp', '02 Sợi & xơ · Việt Nam nhập bao nhiêu bông, xơ sợi và với giá nào?'),
                  lk(B, '#tx-q-poly', '02 Sợi & xơ · Xơ polyester và nguyên liệu PTA, MEG')]},
        {key: 'prod', role: '03 · Sản xuất', label: 'Chênh lệch giá', sub: 'Giá đầu ra − nguyên liệu', q: 'Chênh lệch giá đầu ra với nguyên liệu của khâu sợi nới hay hẹp lại?',
          slots: [lk(B, '#tx-q-spread', '02 Sợi & xơ · Chênh lệch giá xơ PSF với PTA, MEG'),
                  lk(B, '#tx-q-yarnspread', '02 Sợi & xơ · Chênh lệch giá sợi cotton với bông xơ')]}
      ]},
      {key: 'weave', label: 'Dệt nhuộm', name: 'Dệt, nhuộm & hoàn tất', note: 'Dệt vải · Nhuộm · Hoàn tất', stages: [
        {key: 'prod', role: '01 · Sản xuất', label: 'Sản lượng vải', sub: 'Vải dệt', q: 'Nhà dệt trong nước có sản xuất thêm vải?',
          slots: [lk(G, '#tx-q-fabric', '03 Dệt nhuộm – May · Nhà dệt trong nước có sản xuất thêm vải?')]},
        {key: 'in', role: '02 · Đầu vào', label: 'Nguyên liệu và chi phí', sub: 'Nhập khẩu; lương, điện', q: 'Nhập khẩu nguyên liệu và chi phí sản xuất thay đổi ra sao?',
          slots: [lk(G, '#tx-q-import', '03 Dệt nhuộm – May · Diễn biến nhập khẩu nguyên liệu dệt may'),
                  lk(G, '#tx-q-labor', '03 Dệt nhuộm – May · Áp lực chi phí sản xuất ngành dệt may')]}
      ]},
      {key: 'sew', label: 'May', name: 'May mặc', note: 'Mẫu · Cắt · May · Hoàn thiện', stages: [
        {key: 'prod', role: '01 · Sản xuất', label: 'Sản lượng quần áo', sub: 'Quần áo mặc thường', q: 'Sản lượng quần áo đang tăng hay giảm?',
          slots: [lk(G, '#tx-q-garment', '03 Dệt nhuộm – May · Sản lượng quần áo đang tăng hay giảm?')]},
        {key: 'in', role: '02 · Đầu vào', label: 'Nguyên liệu và chi phí', sub: 'Nhập khẩu; lương, điện', q: 'Nhập khẩu nguyên liệu và chi phí sản xuất thay đổi ra sao?',
          slots: [lk(G, '#tx-q-import', '03 Dệt nhuộm – May · Diễn biến nhập khẩu nguyên liệu dệt may'),
                  lk(G, '#tx-q-labor', '03 Dệt nhuộm – May · Áp lực chi phí sản xuất ngành dệt may')]},
        {key: 'out', role: '03 · Đầu ra', label: 'Mặt hàng xuất khẩu', sub: 'Mỹ nhập theo mã HS', q: 'Mỹ đang nhập nhiều hơn mặt hàng may nào từ Việt Nam?',
          slots: [lk(G, '#tx-q-hs', '03 Dệt nhuộm – May · Mỹ đang nhập nhiều hơn mặt hàng may nào từ Việt Nam?'),
                  lk(M, '#tx-q-mkt', '04 Thị trường & nhãn hàng · Xuất khẩu dệt may đang dựa vào thị trường nào?')]},
        {key: 'models', role: '04 · Mô hình', label: 'Mô hình kinh doanh', sub: 'CMT · FOB · ODM · OBM', q: 'Bốn mô hình kinh doanh may mặc khác nhau ở chức năng nào?',
          slots: [{move: '#tov-04'}, {href: '#tov-03', target: '#tov-03', text: 'Xem ma trận doanh nghiệp × khâu › 0.4 Vị trí doanh nghiệp niêm yết trong chuỗi giá trị'}]}
      ]},
      {key: 'market', label: 'Thị trường & nhãn hàng', name: 'Phân phối & tiêu dùng', note: 'Xuất khẩu · Nội địa', stages: [
        {key: 'demand', role: '01 · Nhu cầu', label: 'Nhu cầu tiêu dùng', sub: 'Bán lẻ quần áo', q: 'Người Mỹ đang mua thêm hay bớt quần áo?',
          slots: [lk(M, '#tx-q-usretail', '04 Thị trường & nhãn hàng · Người Mỹ đang mua thêm hay bớt quần áo?')]},
        {key: 'stock', role: '02 · Tồn kho', label: 'Tồn kho', sub: 'Cửa hàng và nhãn hàng lớn', q: 'Kho bán lẻ và nhãn hàng lớn đang thừa hay thiếu hàng?',
          slots: [lk(M, '#tx-q-usis', '04 Thị trường & nhãn hàng · Kho bán lẻ quần áo Mỹ đang thừa hay thiếu hàng?'),
                  lk(M, '#tx-q-brands', '04 Thị trường & nhãn hàng · Nhãn hàng lớn đang xả kho hay tích kho?')]},
        {key: 'import', role: '03 · Nhập khẩu', label: 'Nhu cầu nhập khẩu', sub: 'EU', q: 'EU đang nhập thêm hay bớt quần áo?',
          slots: [lk(M, '#tx-q-eudemand', '04 Thị trường & nhãn hàng · EU đang nhập thêm hay bớt quần áo?')]},
        {key: 'vn', role: '04 · Vị thế', label: 'Vị thế Việt Nam', sub: 'Thị trường, thị phần, khách hàng', q: 'Xuất khẩu của Việt Nam dựa vào thị trường nào và thị phần thay đổi thế nào?',
          slots: [lk(M, '#tx-q-mkt', '04 Thị trường & nhãn hàng · Xuất khẩu dệt may đang dựa vào thị trường nào?'),
                  lk(M, '#tx-q-usshare', '04 Thị trường & nhãn hàng · Thị phần ở Mỹ'),
                  lk(M, '#tx-q-eushare', '04 Thị trường & nhãn hàng · Thị phần ở EU'),
                  lk(M, '#tx-q-other', '04 Thị trường & nhãn hàng · Thị phần ở EU, Nhật, Hàn'),
                  lk(M, '#tx-q-link', '04 Thị trường & nhãn hàng · Doanh nghiệp dệt may có khách hàng là ai?')]}
      ]}
    ]
  }],

  // Tổng quan 1.1 · 1.3 (1.2 chưa có dữ liệu phía trước ngoài thẻ phân tích AI cũ: ghi backlog, không tạo khung rỗng)
  sections: [
    {id: 'sp-dm-11', after: '#sectorAssessment', num: '1.1', role: 'Các biến cần theo dõi', q: 'Những biến nào cần theo dõi cho các kỳ tới?'},
    {id: 'sp-dm-13', after: '#sp-dm-11', num: '1.3', role: 'Lịch văn bản / sự kiện', q: 'Những mốc chính sách nào đã ban hành hoặc sắp tới?'}
  ],
  kpis: [{id: 'sp-dm-11k', into: '#sp-dm-11 .sp-body', items: [
    kp(1, 'Kim ngạch xuất khẩu · 2025', A, '#tx-q-export'),
    kp(5, 'Tỷ trọng FDI · 2025', A, '#tx-q-fdi')
  ]}],

  // links: mỗi link chèn ngay sau node mốc → khai ngược thứ tự muốn hiển thị khi cùng một mốc.
  links: [
    // 0.1 → Bức tranh ngành, theo khâu của sơ đồ
    {id: 'sp-dm-l01d', after: '#tov-01 .ov-merge-b > .card', ...lk(M, '#tx-q-usretail', '04 Thị trường & nhãn hàng (khâu 05 Phân phối & tiêu dùng)')},
    {id: 'sp-dm-l01c', after: '#tov-01 .ov-merge-b > .card', ...lk(G, '#tx-q-fabric', '03 Dệt nhuộm – May (khâu 03 Dệt, nhuộm & hoàn tất; khâu 04 May mặc)')},
    {id: 'sp-dm-l01b', after: '#tov-01 .ov-merge-b > .card', ...lk(B, '#tx-q-cotton', '02 Sợi & xơ (khâu 01 Nguyên liệu; khâu 02 Kéo sợi)')},
    {id: 'sp-dm-l01a', after: '#tov-01 .ov-merge-b > .card', ...lk(A, '#tx-q-export', '01 Toàn ngành (kim ngạch xuất khẩu)')},
    // 0.3 cấu trúc xuất nhập khẩu
    {id: 'sp-dm-l03d', after: '#tov-02 .ov-merge-b > .card', ...lk(G, '#tx-q-import', '03 Dệt nhuộm – May · Diễn biến nhập khẩu nguyên liệu dệt may')},
    {id: 'sp-dm-l03c', after: '#tov-02 .ov-merge-b > .card', ...lk(B, '#tx-q-cottonimp', '02 Sợi & xơ · Việt Nam nhập bao nhiêu bông, xơ sợi')},
    {id: 'sp-dm-l03b', after: '#tov-02 .ov-merge-b > .card', ...lk(M, '#tx-q-mkt', '04 Thị trường & nhãn hàng · Xuất khẩu dệt may theo thị trường')},
    {id: 'sp-dm-l03a', after: '#tov-02 .ov-merge-b > .card', ...lk(A, '#tx-q-export', '01 Toàn ngành · Kim ngạch xuất khẩu dệt may')},
    // 0.4 doanh nghiệp
    {id: 'sp-dm-l04b', after: '#tov-03 .ov-merge-b > .card', href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'},
    {id: 'sp-dm-l04a', after: '#tov-03 .ov-merge-b > .card', ...lk(M, '#tx-q-link', '04 Thị trường & nhãn hàng · Doanh nghiệp dệt may có khách hàng là ai?')},
    // 1.1 biến cần theo dõi (giá nguyên liệu, cầu Mỹ/EU, sản lượng/xuất khẩu)
    {id: 'sp-dm-l11d', after: '#sp-dm-11k', ...lk(G, '#tx-q-garment', '03 Dệt nhuộm – May · Sản lượng quần áo')},
    {id: 'sp-dm-l11c', after: '#sp-dm-11k', ...lk(M, '#tx-q-eudemand', '04 Thị trường & nhãn hàng · Cầu nhập khẩu EU')},
    {id: 'sp-dm-l11b', after: '#sp-dm-11k', ...lk(M, '#tx-q-usretail', '04 Thị trường & nhãn hàng · Bán lẻ quần áo Mỹ')},
    {id: 'sp-dm-l11a', after: '#sp-dm-11k', ...lk(B, '#tx-q-cotton', '02 Sợi & xơ · Giá bông, xơ polyester')},
    // 1.3 lịch văn bản: về Chính sách (mốc sắp tới, thuế Mỹ), Chu kỳ ngành
    {id: 'sp-dm-l13c', into: '#sp-dm-13 .sp-body', href: '?#mt15', text: 'Xem ở Chu kỳ ngành'},
    {id: 'sp-dm-l13b', into: '#sp-dm-13 .sp-body', href: '?sub=policy&policy=us#mt2', target: '#textile-policy [data-mod="1.1"]', text: X + '05 Chính sách · Thuế bổ sung của Mỹ qua từng giai đoạn'},
    {id: 'sp-dm-l13a', into: '#sp-dm-13 .sp-body', href: '?sub=policy&policy=cost#mt2', target: '#textile-policy [data-mod="3.2"]', text: X + '05 Chính sách · Mốc chính sách sắp tới'},
    // Bức tranh 01 → Chu kỳ ngành (đọc, không tạo phase mới); 04 → Tài chính ngành
    {id: 'sp-dm-lcy', after: '#of-mt2-all > .pp-kpis', href: '?#mt15', text: 'Xem ở Chu kỳ ngành'},
    {id: 'sp-dm-lfin', after: '#tx-q-link', href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'}
  ],

  // Thẻ phân tích AI (08/10/2026) là nhận định lịch sử: giữ nguyên chữ, đưa vào mục lưu trữ.
  archives: [{wrap: ['#of-mt1-outlook [data-block-id="dm-02"]'], date: '08/10/2026', source: 'Phân tích AI · bản chụp', open: true}]
};
})();
