/* Cấu hình lớp trình bày Dược & y tế (14/12/2026). Chỉ chứa selector, nhãn và câu hỏi trung tính; KHÔNG chứa số liệu.
   Số ở ô tham chiếu được chép lúc chạy từ ô số có sẵn ở Bức tranh ngành (01 Toàn ngành, 03 Kênh bệnh viện & đấu thầu).
   Trang Dược không có ChartTypes.model nên không dùng slot "twin": chart đại diện được tham chiếu bằng link tới chart gốc. */
(function () {
  var B = {href: '?sub=map#mt1', text: 'Bản đồ ngành'};
  var ALL = '#of-mt2-all .pp-kpis > .kpi:nth-child(', ETC = '#of-mt2-etc .pp-kpis > .kpi:nth-child(';
  var V = function (base, n) { return base + n + ') .value'; };
  var S = function (base, n) { return base + n + ') .sub'; };

  window.SP_CONFIG = {
    heads: [
      {pane: '#of-mt1-map', k: '00 · Toàn cảnh ngành', q: 'Thuốc và tiền thanh toán đi qua những mắt xích nào của ngành dược và y tế?'},
      {pane: '#of-mt1-outlook', k: '01 · Triển vọng', q: 'Những biến nào và mốc nào cần theo dõi trong các quý tới?'},
      {pane: '#of-mt2-all', k: '01 · Toàn ngành', q: 'Quy mô, nền cầu và nguồn cung thuốc của Việt Nam đang ở đâu?', back: B},
      {pane: '#of-mt2-mfg', k: '02 · Sản xuất dược', q: 'Nguyên liệu đầu vào, sản lượng và kết quả kinh doanh của nhà sản xuất dược đang ở đâu?', back: B},
      {pane: '#of-mt2-etc', k: '03 · Kênh bệnh viện & đấu thầu', q: 'Giá trị trúng thầu chảy tới nhóm thuốc, doanh nghiệp và cơ sở mua nào?', back: B},
      {pane: '#of-mt2-care', k: '04 · Nhà thuốc & dịch vụ y tế', q: 'Nhà thuốc, tiêm chủng và bệnh viện đang mở rộng quy mô và hoạt động ra sao?', back: B},
      {pane: '#of-mt2-social', k: '05 · An sinh xã hội', q: 'Quỹ BHYT chi trả bao nhiêu, cho lượt khám và nhóm chi phí nào?', back: B},
      {pane: '#of-mt2-policy', k: '06 · Chính sách', q: 'Khung pháp lý đi vào ngành qua những kênh nào: sản xuất và lưu hành, đấu thầu, BHYT?', back: B}
    ],

    /* Tổng quan · 00 Bản đồ ngành: 0.1 sơ đồ hệ sinh thái, 0.2 chọn phân khúc → chặng, 0.3 ô số tham chiếu, 0.4 điều kiện tiếp cận */
    sections: [
      {id: 'sp-dc-01', num: '0.1', role: 'Bản đồ hệ thống', q: 'Thuốc và tiền thanh toán đi qua những mắt xích nào?',
       move: ['[data-block-id="duoc-01"]'],
       links: [
         {href: '?sub=mfg#mt2', target: '#pr-s1', text: 'Xem ở Bức tranh ngành › 02 Sản xuất dược'},
         {href: '?sub=etc#mt2', target: '#pt-duoc-t-311', text: 'Xem ở Bức tranh ngành › 03 Kênh bệnh viện & đấu thầu'},
         {href: '?sub=care#mt2', target: '#pc-s2', text: 'Xem ở Bức tranh ngành › 04 Nhà thuốc & dịch vụ y tế'},
         {href: '?sub=social#mt2', target: '#duoc-ps-1', text: 'Xem ở Bức tranh ngành › 05 An sinh xã hội (BHYT)'},
         {href: '?sub=policy#mt2', target: '#sp-pane-mfg', text: 'Xem ở Bức tranh ngành › 06 Chính sách'}
       ]},
      {id: 'sp-dc-02', after: '#sp-dc-01', num: '0.2', role: 'Chuỗi giá trị theo phân khúc', q: 'Mỗi phân khúc có những chặng nào, và chart tương ứng nằm ở đâu?'},
      {id: 'sp-dc-03', after: '#sp-dc-02', num: '0.3', role: 'Cơ cấu và kết quả thực tế', q: 'Sản lượng, cơ cấu thầu và độ phủ BHYT hiện ở mức nào?'},
      {id: 'sp-dc-04', after: '#sp-dc-03', num: '0.4', role: 'Điều kiện tiếp cận thị trường', q: 'Nhà máy đạt chuẩn nào và đủ điều kiện dự thầu nhóm nào?',
       move: ['[data-block-id="duoc-gmp"]'],
       links: [
         {href: '?sub=etc#mt2', target: '#pt-duoc-t-312', text: 'Xem ở Bức tranh ngành › 03 Kênh bệnh viện & đấu thầu · cơ cấu nhóm thầu'},
         {href: '?sub=etc#mt2', target: '#pt-duoc-t-321', text: 'Xem ở Bức tranh ngành › 03 Company Tender Explorer'},
         {href: '?sub=policy#mt2', target: '#sp-pane-tender', text: 'Xem ở Bức tranh ngành › 06 Chính sách · Thông tư 40/2025 và 5 nhóm kỹ thuật'}
       ]},

      /* Tổng quan · 01 Triển vọng: 1.1 ô số tham chiếu, 1.2 liên kết tới mốc phía trước, 1.3 lịch 12 tháng */
      {id: 'sp-dc-11', after: '#sectorAssessment', num: '1.1', role: 'Các biến cần theo dõi', q: 'Những biến nào quyết định nền cầu và nguồn cung, và chart gốc nằm ở đâu?'},
      {id: 'sp-dc-12', after: '#sp-dc-11', num: '1.2', role: 'Những thay đổi phía trước', q: 'Mốc pháp lý và gói thầu nào đang chờ kết quả hoặc chờ hiệu lực?',
       links: [
         {href: '?sub=policy#mt2', target: '#sp-pane-mfg', text: 'Xem ở Bức tranh ngành › 06 Chính sách · mốc pháp lý ngành dược 11/2024 – 12/2026'},
         {href: '?sub=policy#mt2', target: '#sp-pane-tender', text: 'Xem ở Bức tranh ngành › 06 Chính sách · giá trị các gói thầu tập trung đang chờ kết quả'},
         {href: '?sub=policy#mt2', target: '#sp-pane-bhyt', text: 'Xem ở Bức tranh ngành › 06 Chính sách · BHYT ngoại trú từ 01/07/2026'}
       ]},
      {id: 'sp-dc-13', after: '#sp-dc-12', num: '1.3', role: 'Lịch văn bản và sự kiện', q: 'Những mốc nào đã tới và mốc nào sắp tới trong 12 tháng?',
       move: ['#of-mt1-outlook .card.of-wide']}
    ],

    groups: [
      {before: '#pharma-market > .pp-stage:has(+ .pm-row #pm-duoc-m-111)', label: 'Nhu cầu'},
      {before: '#pharma-market > .pp-stage:has(+ .pm-row #pm-duoc-m-131)', label: 'Nguồn cung'},
      {before: '#pharma-tender > .pp-stage:has(+ .pm-row #pt-duoc-t-311)', label: 'Tiếp cận thị trường'},
      {before: '#pharma-tender > .pp-stage:has(+ .pm-row #pt-duoc-t-321)', label: 'Cạnh tranh'},
      {before: '#pharma-tender > .pp-stage:has(+ .pm-row #pt-duoc-t-351)', label: 'Định giá'},
      {before: '#pr-s1', label: 'Đầu vào'},
      {before: '#pr-s2', label: 'Sản xuất'},
      {before: '#pr-s3', label: 'Hiệu quả'},
      {before: '#of-mt1-outlook .compact-chart-card', label: 'Nền cầu dài hạn'}
    ],

    kpis: [
      /* 0.3: chép chữ từ ô số của Bức tranh ngành, bấm tới chart nguồn */
      {id: 'sp-dc-03k', into: '#sp-dc-03 .sp-body', items: [
        {k: 'Tăng trưởng IIP sản xuất dược', from: V(ALL, 3), perFrom: S(ALL, 3), href: '?sub=all#mt2', target: '#pm-duoc-m-131'},
        {k: 'Nhập khẩu dược phẩm', from: V(ALL, 4), perFrom: S(ALL, 4), href: '?sub=all#mt2', target: '#pm-duoc-m-141'},
        {k: 'Tỷ trọng thuốc trong nước', from: V(ETC, 3), perFrom: S(ETC, 3), href: '?sub=etc#mt2', target: '#pt-duoc-t-312'},
        {k: 'Tỷ trọng nhóm generic 1 và 2', from: V(ETC, 4), perFrom: S(ETC, 4), href: '?sub=etc#mt2', target: '#pt-duoc-t-312'},
        {k: 'Tỷ lệ bao phủ BHYT', from: V(ALL, 6), perFrom: S(ALL, 6), href: '?sub=social#mt2', target: '#duoc-ps-1'}
      ]},
      /* 1.1: các biến cần theo dõi, trỏ về chart nguồn */
      {id: 'sp-dc-11k', into: '#sp-dc-11 .sp-body', items: [
        {k: 'Quy mô thị trường dược', from: V(ALL, 1), perFrom: S(ALL, 1), href: '?sub=all#mt2', target: '#pm-duoc-m-112'},
        {k: 'Chi tiêu thuốc bình quân', from: V(ALL, 2), perFrom: S(ALL, 2), href: '?sub=all#mt2', target: '#pm-duoc-m-122'},
        {k: 'Tăng trưởng IIP sản xuất dược', from: V(ALL, 3), perFrom: S(ALL, 3), href: '?sub=all#mt2', target: '#pm-duoc-m-131'},
        {k: 'Nhập khẩu nguyên phụ liệu dược', from: V(ALL, 5), perFrom: S(ALL, 5), href: '?sub=all#mt2', target: '#pm-duoc-m-142'},
        {k: 'Tỷ lệ bao phủ BHYT', from: V(ALL, 6), perFrom: S(ALL, 6), href: '?sub=social#mt2', target: '#duoc-ps-1'},
        {k: 'Giá trị trúng thầu thuốc', from: V(ETC, 1), perFrom: S(ETC, 1), href: '?sub=etc#mt2', target: '#pt-duoc-t-311'}
      ]}
    ],

    /* 0.2: phân khúc → chặng. Chặng chỉ có ô số/link tới chart có sẵn; phân khúc không có ô số đọc được khi tải trang chỉ dùng link. */
    selectors: [
      {id: 'sp-dc-sel', into: '#sp-dc-02 .sp-body', label: 'Phân khúc', param: null, segments: [
        {key: 'mfg', label: 'Sản xuất dược', name: 'Sản xuất dược', note: 'Nguyên liệu → sản xuất trong nước → đăng ký lưu hành',
         tickers: [{t: 'DHG'}, {t: 'IMP'}, {t: 'DBD'}, {t: 'DMC'}, {t: 'DVN'}, {t: 'TRA'}],
         stages: [
           {key: 'in', role: '01 · Đầu vào', label: 'Nguyên liệu nhập khẩu', q: 'Nhà sản xuất nhập bao nhiêu nguyên phụ liệu dược?',
            kpis: [{k: 'Nhập khẩu nguyên phụ liệu dược', from: V(ALL, 5), perFrom: S(ALL, 5), href: '?sub=all#mt2', target: '#pm-duoc-m-142'}],
            slots: [{href: '?sub=mfg#mt2', target: '#pr-s1', text: 'Xem ở Bức tranh ngành › 02 Sản xuất dược · 2.1 Nguyên liệu đầu vào'},
                    {href: '?sub=all#mt2', target: '#pm-duoc-m-142', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành · 1.4 Nhập khẩu'}]},
           {key: 'make', role: '02 · Sản xuất', label: 'Sản xuất trong nước', q: 'Sản xuất thuốc trong nước tăng hay giảm so với cùng kỳ?',
            kpis: [{k: 'Tăng trưởng IIP sản xuất dược', from: V(ALL, 3), perFrom: S(ALL, 3), href: '?sub=all#mt2', target: '#pm-duoc-m-131'}],
            slots: [{href: '?sub=mfg#mt2', target: '#pr-s2', text: 'Xem ở Bức tranh ngành › 02 Sản xuất dược · 2.2 Sản xuất trong nước và thuốc nhập khẩu'},
                    {href: '?sub=all#mt2', target: '#pm-duoc-m-131', text: 'Xem ở Bức tranh ngành › 01 Toàn ngành · 1.3 Sản xuất trong nước'}]},
           {key: 'out', role: '03 · Kết quả doanh nghiệp', label: 'Kết quả kinh doanh', q: 'Doanh thu, biên và vốn lưu động của nhà sản xuất niêm yết ra sao?',
            slots: [{href: '?sub=mfg#mt2', target: '#pr-s3', text: 'Xem ở Bức tranh ngành › 02 Sản xuất dược · 2.3 Kết quả kinh doanh và hiệu quả sử dụng vốn'},
                    {href: '?sub=companies#mt14', text: 'Xem ở Tài chính ngành › doanh nghiệp niêm yết'}]}
         ]},
        {key: 'etc', label: 'Kênh bệnh viện – đấu thầu', name: 'Kênh bệnh viện – đấu thầu', note: 'Kênh bệnh viện – ETC: bệnh viện công/tư, đấu thầu và mua sắm',
         tickers: [{t: 'DBD'}, {t: 'DHG'}, {t: 'DMC'}, {t: 'DVN'}, {t: 'IMP'}, {t: 'TRA'}],
         stages: [
           {key: 'size', role: '01 · Quy mô', label: 'Giá trị trúng thầu', q: 'Giá trị trúng thầu thuốc theo kỳ là bao nhiêu?',
            kpis: [{k: 'Giá trị trúng thầu thuốc', from: V(ETC, 1), perFrom: S(ETC, 1), href: '?sub=etc#mt2', target: '#pt-duoc-t-311'},
                   {k: 'Giá trị thuốc sản xuất trong nước', from: V(ETC, 2), perFrom: S(ETC, 2), href: '?sub=etc#mt2', target: '#pt-duoc-t-312'}],
            slots: [{href: '?sub=etc#mt2', target: '#pt-duoc-t-311', text: 'Xem ở Bức tranh ngành › 03 Kênh bệnh viện · 3.1 Quy mô và cơ cấu trúng thầu'}]},
           {key: 'mix', role: '02 · Cơ cấu', label: 'Nhóm kỹ thuật, trong nước và nhập khẩu', q: 'Tiền trúng thầu đổ vào nhóm kỹ thuật nào, thuốc nội giành được bao nhiêu?',
            kpis: [{k: 'Tỷ trọng thuốc trong nước', from: V(ETC, 3), perFrom: S(ETC, 3), href: '?sub=etc#mt2', target: '#pt-duoc-t-312'},
                   {k: 'Tỷ trọng nhóm generic 1 và 2', from: V(ETC, 4), perFrom: S(ETC, 4), href: '?sub=etc#mt2', target: '#pt-duoc-t-312'}],
            slots: [{href: '?sub=policy#mt2', target: '#sp-pane-tender', text: 'Xem ở Bức tranh ngành › 06 Chính sách · Thông tư 40/2025 chia 5 nhóm'}]},
           {key: 'buyer', role: '03 · Cơ sở mua', label: 'Cơ sở mua sắm và mặt hàng', q: 'Những cơ sở mua sắm và mặt hàng nào có dữ liệu trúng thầu?',
            kpis: [{k: 'Cơ sở mua sắm có dữ liệu', from: V(ETC, 5), perFrom: S(ETC, 5), href: '?sub=etc#mt2', target: '#pt-duoc-t-361'},
                   {k: 'Mặt hàng trúng thầu', from: V(ETC, 6), perFrom: S(ETC, 6), href: '?sub=etc#mt2', target: '#pt-duoc-t-341'}],
            slots: [{href: '?sub=etc#mt2', target: '#pt-duoc-t-361', text: 'Xem ở Bức tranh ngành › 03 Kênh bệnh viện · 3.6 Cơ sở mua sắm'}]},
           {key: 'comp', role: '04 · Cạnh tranh', label: 'Doanh nghiệp và giá', q: 'Doanh nghiệp niêm yết chiếm bao nhiêu trong mẫu, và giá trúng thầu theo hoạt chất ra sao?',
            slots: [{href: '?sub=etc#mt2', target: '#pt-duoc-t-321', text: 'Xem ở Bức tranh ngành › 03 Company Tender Explorer'},
                    {href: '?sub=etc#mt2', target: '#pt-duoc-t-332', text: 'Xem ở Bức tranh ngành › 03 Ma trận cạnh tranh'},
                    {href: '?sub=etc#mt2', target: '#pt-duoc-t-351', text: 'Xem ở Bức tranh ngành › 03 Drug Price Explorer'}]}
         ]},
        {key: 'otc', label: 'Nhà thuốc', name: 'Nhà thuốc', note: 'Kênh nhà thuốc – OTC: chuỗi hiện đại, nhà thuốc độc lập',
         tickers: [{t: 'FRT – Long Châu'}, {t: 'MWG – An Khang'}, {t: 'Pharmacity'}],
         stages: [
           {key: 'store', role: '01 · Mạng lưới', label: 'Bán lẻ dược', q: 'Các chuỗi nhà thuốc có bao nhiêu điểm bán, doanh thu mỗi điểm ra sao?',
            slots: [{href: '?sub=care#mt2', target: '#pc-s2', text: 'Xem ở Bức tranh ngành › 04 Nhà thuốc & dịch vụ y tế · 4.2 Bán lẻ dược'}]}
         ]},
        {key: 'vac', label: 'Tiêm chủng', name: 'Tiêm chủng', note: '',
         tickers: [{t: 'FRT – Long Châu'}],
         stages: [
           {key: 'vac', role: '01 · Trung tâm', label: 'Trung tâm tiêm chủng', q: 'Số trung tâm tiêm chủng và giá vaccine công khai hiện ra sao?',
            slots: [{href: '?sub=care#mt2', target: '#pc-s3', text: 'Xem ở Bức tranh ngành › 04 Nhà thuốc & dịch vụ y tế · 4.3 Tiêm chủng'}]}
         ]},
        {key: 'hos', label: 'Bệnh viện', name: 'Bệnh viện', note: '',
         tickers: [{t: 'TNH'}],
         stages: [
           {key: 'hos', role: '01 · Cơ sở khám chữa bệnh', label: 'Bệnh viện', q: 'Công suất giường, doanh thu và lợi nhuận của bệnh viện niêm yết ra sao?',
            slots: [{href: '?sub=care#mt2', target: '#pc-s4', text: 'Xem ở Bức tranh ngành › 04 Nhà thuốc & dịch vụ y tế · 4.4 Bệnh viện'}]}
         ]}
      ]}
    ],

    links: [
      {id: 'sp-dc-l02pay', after: '#sp-dc-sel', href: '?sub=social#mt2', target: '#duoc-ps-1', text: 'Lớp người trả tiền xuyên suốt: Xem ở Bức tranh ngành › 05 An sinh xã hội'},
      {id: 'sp-dc-lcycle', after: '#of-mt2-all .pp-kpis', href: '?cy=all#mt15', text: 'Xem ở Chu kỳ ngành ›'},
      /* cùng chỉ tiêu xuất hiện ở nhiều pane: link qua lại, không nhân bản chart */
      {id: 'sp-dc-lx1', after: '#pm-duoc-m-131', href: '?sub=mfg#mt2', target: '#pr-s2', text: 'Xem cùng chỉ tiêu ở 02 Sản xuất dược · 2.2'},
      {id: 'sp-dc-lx2', after: '#pm-duoc-m-142', href: '?sub=mfg#mt2', target: '#pr-s1', text: 'Xem cùng chỉ tiêu ở 02 Sản xuất dược · 2.1'},
      {id: 'sp-dc-lx3', after: '#pm-duoc-m-121', href: '?sub=care#mt2', target: '#pc-s1', text: 'Xem cùng chỉ tiêu ở 04 Nhà thuốc & dịch vụ y tế · 4.1'},
      {id: 'sp-dc-lx4', after: '#pm-duoc-m-122', href: '?sub=care#mt2', target: '#pc-s1', text: 'Xem cùng chỉ tiêu ở 04 Nhà thuốc & dịch vụ y tế · 4.1'}
    ],

    archives: [
      {wrap: ['#of-mt1-outlook .compact-chart-card .research-caption', '#of-mt1-outlook .compact-chart-card .cycle-cards'], date: '12/10/2026', source: 'Phân tích AI · bản chụp', open: true}
    ]
  };
})();
