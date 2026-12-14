/* Cấu hình trình bày lớp sector-present cho Bia (Phase C, 14/12/2026).
   Chỉ chứa selector, nhãn, câu hỏi trung tính và link; KHÔNG chứa số liệu. Giá trị ô số được chép từ node gốc lúc chạy. */
(function () {
  var K = function (pane, n, sel) { return '#rf-mt2-' + pane + ' .pp-kpis > .kpi:nth-child(' + n + ') ' + sel; };
  var item = function (label, pane, n, sub, target) {
    return {k: label, from: K(pane, n, '.value'), perFrom: K(pane, n, '.sub'), href: '?sub=' + sub + '#mt2', target: target};
  };
  var back = {href: '?sub=map#mt1', text: 'Bản đồ ngành'};
  window.SP_CONFIG = {
    heads: [
      {pane: '#rf-mt1-map', k: '00 · Bản đồ ngành', q: 'Bia đi qua những khâu nào, và mỗi khâu được đo bằng chart nào?'},
      {pane: '#rf-mt1-thesis', k: '01 · Triển vọng', q: 'Biến nào cần theo dõi, và mốc nào đã có lịch phía trước?'},
      {pane: '#rf-mt2-all', k: '01 · Toàn ngành', q: 'Sản lượng, giá đồ uống và lượng khách đang ở đâu so với cùng kỳ?', back: back},
      {pane: '#rf-mt2-input', k: '02 · Đầu vào', q: 'Malt, nhôm, tỷ giá và thuế tiêu thụ đặc biệt đi vào chi phí và giá như thế nào?', back: back},
      {pane: '#rf-mt2-channel', k: '03 · Kênh tiêu thụ', q: 'Sản xuất theo chủng loại và tiêu thụ theo kênh đang dịch chuyển ra sao?', back: back},
      {pane: '#rf-mt2-market', k: '04 · Thị trường', q: 'Quy mô tiêu thụ, sản lượng và thương mại bia của Việt Nam nằm ở đâu so với thế giới?', back: back},
      {pane: '#rf-mt2-share', k: '05 · Thị phần', q: 'Hãng, kênh và thương hiệu nào đang đổi thị phần?', back: back},
      {pane: '#rf-mt2-firm', k: '06 · Doanh nghiệp', q: 'Biên gộp và biên ròng từng doanh nghiệp đang thay đổi thế nào?', back: back},
      {pane: '#rf-mt2-policy', k: '07 · Chính sách', q: 'Mỗi chính sách thay đổi cơ chế nào, áp dụng cho ai và từ khi nào?', back: back}
    ],
    groups: [
      {before: '#rf-q-output', label: 'Sản xuất'},
      {before: '#rf-q-demand', label: 'Định giá'},
      {before: '#rf-q-tourist', label: 'Nhu cầu'}
    ],
    sections: [
      /* Tổng quan · Bản đồ ngành */
      {id: 'sp-bia-02', after: '#rf-q-map', num: '0.2', role: 'Chuỗi giá trị theo khâu',
       q: 'Mỗi khâu của chuỗi (đầu vào, sản xuất, thương hiệu, kênh, thuế) được đo bằng chart nào?',
       links: [
         {href: '?sub=input#mt2', target: '#rf-q-in-raw', text: 'Xem ở Bức tranh ngành › 02 Đầu vào · Giá nguyên liệu, malt, nhôm, tỷ giá'},
         {href: '?sub=channel#mt2', target: '#rf-q-pack', text: 'Xem ở Bức tranh ngành › 03 Kênh tiêu thụ · Sản xuất theo chủng loại'},
         {href: '?sub=share#mt2', target: '#rf-q-brand', text: 'Xem ở Bức tranh ngành › 05 Thị phần · Hãng và thương hiệu'},
         {href: '?sub=channel#mt2', target: '#rf-q-channel', text: 'Xem ở Bức tranh ngành › 03 Kênh tiêu thụ · Mang về và tại chỗ'},
         {href: '?sub=input#mt2', target: '#rf-q-in-price', text: 'Xem ở Bức tranh ngành › 02 Đầu vào · Thuế trong giá theo lộ trình'}]},
      {id: 'sp-bia-03', after: '#ov-merge-model', num: '0.3', role: 'Cơ cấu thực tế',
       q: 'Cơ cấu kênh và thị phần hiện có cho thấy gì về kết quả, tách khỏi năng lực?'},
      {id: 'sp-bia-04', after: '#sp-bia-03', num: '0.4', role: 'Hãng và thương hiệu',
       q: 'Thương hiệu nào thuộc hãng nào trong dữ liệu thị phần hiện có?',
       links: [{href: '?sub=share#mt2', target: '#rf-q-brand', text: 'Xem ở Bức tranh ngành › 05 Thị phần · Thị phần theo hãng và thương hiệu'},
               {href: '?sub=firm#mt2', target: '#rf-q-gm', text: 'Xem ở Bức tranh ngành › 06 Doanh nghiệp · Biên gộp và biên ròng'}]},
      /* Tổng quan · Triển vọng */
      {id: 'sp-bia-11', after: '#sectorAssessment', num: '1.1', role: 'Các biến cần theo dõi',
       q: 'Các biến cần theo dõi hiện đang ở đâu?'},
      {id: 'sp-bia-12', after: '#sp-bia-11', num: '1.2', role: 'Thay đổi phía trước',
       q: 'Dữ liệu hiện có nêu thay đổi nào phía trước?',
       links: [
         {href: '?sub=input#mt2', target: '#rf-q-in-price', text: 'Xem ở Bức tranh ngành › 02 Đầu vào · Cơ cấu giá bán gồm thuế 2026–2031 (minh họa)'},
         {href: '?sub=policy#mt2', target: '#pm-v-excise', text: 'Xem ở Bức tranh ngành › 07 Chính sách · Thuế TTĐB bia theo năm 2016–2031'}]},
      {id: 'sp-bia-13', after: '#sp-bia-12', num: '1.3', role: 'Lịch văn bản',
       q: 'Văn bản nào đã ban hành, đang hiệu lực hoặc còn là dự thảo?',
       links: [
         {href: '?sub=policy#mt2', target: '#pm-road', text: 'Xem ở Bức tranh ngành › 07 Chính sách · Lộ trình hiệu lực'},
         {href: '?sub=policy#mt2', target: '#pm-docs', text: 'Xem ở Bức tranh ngành › 07 Chính sách · Danh mục văn bản pháp luật'}]}
    ],
    kpis: [
      {id: 'sp-bia-03k', into: '#sp-bia-03 .sp-body', items: [
        item('Tỷ trọng mua mang về', 'channel', 1, 'channel', '#rf-q-channel'),
        item('Thị phần 2 hãng lớn nhất', 'share', 1, 'share', '#rf-q-share'),
        item('Thị phần 4 hãng lớn nhất', 'share', 2, 'share', '#rf-q-share')]},
      {id: 'sp-bia-11k', into: '#sp-bia-11 .sp-body', items: [
        item('Sản lượng bia', 'all', 1, 'all', '#rf-q-output'),
        item('IIP đồ uống', 'all', 2, 'all', '#rf-q-output'),
        item('CPI đồ uống & thuốc lá', 'all', 3, 'all', '#rf-q-demand'),
        item('Tỷ trọng mua mang về', 'channel', 1, 'channel', '#rf-q-channel'),
        item('Sabeco ở kênh mang về', 'share', 4, 'share', '#rf-q-offshare'),
        item('Biên gộp SAB', 'firm', 1, 'firm', '#rf-q-gm'),
        item('Biên gộp BHN', 'firm', 2, 'firm', '#rf-q-gm')]}
    ],
    links: [
      {id: 'sp-bia-cy', before: '#rf-mt2-all .pp-panel', href: '?cy=all#mt15', text: 'Xem ở Chu kỳ ngành ›'},
      {id: 'sp-bia-fin', before: '#rf-mt2-firm .pp-panel', href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'}
    ],
    archives: [
      {wrap: ['#rf-q-thesis'], date: '27/11/2026', source: 'Luận điểm đầu tư ngành bia (nội dung cũ của trang)', open: true}
    ]
  };
})();
