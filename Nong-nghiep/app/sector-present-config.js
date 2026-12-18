/* Nông nghiệp · cấu hình lớp trình bày chung (sector-present.js), 14/12/2026.
   Chỉ chứa selector, nhãn và câu hỏi trung tính. KHÔNG chứa số liệu: ô số chép chữ đang hiển thị từ node có sẵn trên trang;
   link đi tới chart/bảng có sẵn bằng route cũ (?sub=…#mtN, ?ov=…#mt1). */
(function () {
  'use strict';
  var A = '#nn-pp-all .pp-kpis > .kpi:nth-child(';
  function v(base, n) { return base + n + ') .value'; }
  function d(base, n) { return base + n + ') .delta'; }
  /* Dải ô số Tổng quan (#nn-kpis) chọn theo href, chỉ có ở phạm vi Trồng trọt; hết node thì ô số tự ẩn, không đổi nhãn. */
  var K = '#nn-kpis a.nn-kpi[href="',
      KP1 = K + '?sub=prod#mt2"]:nth-of-type(1)', KP2 = K + '?sub=prod#mt2"]:nth-of-type(2)',
      KR = K + '?sub=trade#mt2"]', KG = K + '?sub=trade&crop=rice#mt2"]', KP = K + '?sub=price#mt2"]';
  var back = {href: '?ov=map#mt1', text: 'Bản đồ ngành'};
  var BT = 'Xem ở Bức tranh ngành › ';

  window.SP_CONFIG = {
    heads: [
      {pane: '#nn-ov-map', k: '00 · Bản đồ ngành', q: 'Mỗi nông sản kiếm tiền ở khâu nào, và biến số nào chi phối kết quả?'},
      {pane: '#nn-ov-outlook', k: '01 · Triển vọng', q: 'Cần theo dõi biến nào, và dữ liệu nào sắp được công bố?'},
      {pane: '#nn-pp-all', k: '01 · Toàn ngành', q: 'Xuất khẩu, sản lượng và chi phí đầu vào của ngành đang thay đổi ra sao?', back: back},
      {pane: '#nn-pp-prod', k: '02 · Sản xuất & vùng', q: 'Sản lượng thay đổi vì diện tích, năng suất hay mùa vụ, và tập trung ở đâu?', back: back},
      {pane: '#nn-pp-price', k: '03 · Giá & đầu vào', q: 'Giá đầu vào và giá nông sản đang ở đâu so với các năm trước?', back: back},
      {pane: '#nn-pp-trade', k: '04 · Xuất nhập khẩu', q: 'Kim ngạch thay đổi do lượng, đơn giá hay thị trường?', back: back},
      {pane: '#nn-pp-balance', k: '05 · Cung cầu & mùa vụ', q: 'Nguồn cung gạo và cà phê được dùng vào đâu theo niên vụ?', back: back},
      {pane: '#nn-pp-broad', k: '06 · Chăn nuôi · lâm nghiệp', q: 'Chăn nuôi và lâm nghiệp thay đổi ra sao so với năm trước?', back: back},
      {pane: '#nn-pp-policy', k: '07 · Chính sách', q: 'Chính sách nào đang tác động tới đất, vốn, xuất khẩu gạo và rào cản thị trường?', back: back}
    ],

    sections: [
      /* Tổng quan · Bản đồ ngành: 0.1–0.3 là khối gốc của trang; 0.4–0.5 thêm lối vào số thực tế ở Bức tranh ngành */
      {id: 'sp-nn-04', after: '#nn-ov-map > .ov-sec:nth-of-type(3)', num: '0.4', role: 'Cơ cấu & kết quả sản xuất',
       q: 'Diện tích, sản lượng và cơ cấu xuất khẩu đang ở mức nào?',
       links: [
         {href: '?sub=prod#mt2', target: '#nn-20', text: BT + '02 Sản xuất & vùng · Sản lượng lúa 2025 theo bản công bố'},
         {href: '?sub=prod#mt2', target: '#nn-21', text: BT + '02 Sản xuất & vùng · Phân rã thay đổi sản lượng lúa'},
         {href: '?sub=prod#mt2', target: '#nn-22', text: BT + '02 Sản xuất & vùng · Diện tích và sản lượng cây hàng năm'},
         {href: '?sub=all#mt2', target: '#nn-11', text: BT + '01 Toàn ngành · Xuất khẩu theo nhóm của Bộ NN&MT'},
         {href: '?sub=all#mt2', target: '#nn-14', text: BT + '01 Toàn ngành · Sản lượng cây trồng 2025'},
         {href: '?sub=trade#mt2', target: '#nn-44', text: BT + '04 Xuất nhập khẩu · Cơ cấu thị trường rau quả'},
         {href: '?sub=balance#mt2', target: '#nn-52', text: BT + '05 Cung cầu & mùa vụ · Cục Thống kê và USDA'}
       ]},
      {id: 'sp-nn-05', after: '#sp-nn-04', num: '0.5', role: 'Vùng & doanh nghiệp theo cây',
       q: 'Sản lượng tập trung ở vùng nào, và doanh nghiệp niêm yết tham gia khâu nào?',
       links: [
         {href: '?sub=prod#mt2', target: '#nn-25', text: BT + '02 Sản xuất & vùng · Tỉnh trọng điểm'},
         {href: '#nn-chain', text: 'Mã niêm yết theo từng nông sản ở 0.1 (chế độ Theo doanh nghiệp)'},
         {href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'}
       ]},
      /* Tổng quan · Triển vọng */
      {id: 'sp-nn-11', after: '#sectorAssessment', num: '1.1', role: 'Các biến cần theo dõi',
       q: 'Cần theo dõi biến nào để kiểm các giả thuyết về cà phê, gạo và rau quả?',
       links: [
         {href: '?sub=trade#mt2', target: '#nn-41', text: BT + '04 Xuất nhập khẩu · Cầu nối lượng – giá cà phê'},
         {href: '?sub=trade#mt2', target: '#nn-43', text: BT + '04 Xuất nhập khẩu · Đơn giá xuất khẩu so với giá thế giới'},
         {href: '?sub=price#mt2', target: '#nn-34', text: BT + '03 Giá & đầu vào · Chênh gạo Việt Nam − Thái Lan'},
         {href: '?sub=balance#mt2', target: '#nn-51', text: BT + '05 Cung cầu & mùa vụ · Tồn cuối gạo'}
       ]},
      {id: 'sp-nn-12', after: '#sp-nn-11', num: '1.2', role: 'Những thay đổi phía trước',
       q: 'Số dự báo và mốc nào đã được công bố cho niên vụ tới?',
       links: [
         {href: '?sub=balance#mt2', target: '#nn-50', text: BT + '05 Cung cầu & mùa vụ · Cân đối gạo, có niên vụ 2026/27 dự báo'},
         {href: '?sub=balance#mt2', target: '#nn-53', text: BT + '05 Cung cầu & mùa vụ · Cà phê theo niên vụ (USDA PSD)'},
         {href: '?sub=prod#mt2', target: '#nn-21', text: BT + '02 Sản xuất & vùng · Phân rã sản lượng lúa, có niên vụ dự báo'},
         {href: '?sub=policy&policy=market#mt2', target: '#ap-m-3-1', text: BT + '07 Chính sách · Mốc áp dụng EUDR'}
       ]}
    ],

    kpis: [
      {id: 'sp-nn-04k', into: '#sp-nn-04 .sp-body', items: [
        {k: 'Sản lượng lúa 2025', from: KP1 + ' .nn-kpi-v', perFrom: KP1 + ' .nn-kpi-s', href: '?sub=prod#mt2', target: '#nn-20'},
        {k: 'Sản lượng cà phê 2025', from: KP2 + ' .nn-kpi-v', perFrom: KP2 + ' .nn-kpi-s', href: '?sub=all#mt2', target: '#nn-14'},
        {k: 'Xuất khẩu NLTS 11T/2026', from: v(A, 1), perFrom: d(A, 1), href: '?sub=all#mt2', target: '#nn-11'},
        {k: 'Thặng dư 11T/2026', from: v(A, 3), perFrom: d(A, 3), href: '?sub=all#mt2', target: '#nn-11'},
        {k: 'GTTT NLTS 2025', from: v(A, 4), perFrom: d(A, 4), href: '?ov=map#mt1', target: '#nn-03'}
      ]},
      {id: 'sp-nn-11k', into: '#sp-nn-11 .sp-body', items: [
        {k: 'Xuất khẩu rau quả 11T/2026', from: KR + ' .nn-kpi-v', perFrom: KR + ' .nn-kpi-s', href: '?sub=trade#mt2', target: '#nn-44'},
        {k: 'Xuất khẩu gạo 11T/2026', from: KG + ' .nn-kpi-v', perFrom: KG + ' .nn-kpi-s', href: '?sub=trade&crop=rice#mt2', target: '#nn-40'},
        {k: 'Giá NNVL sản phẩm NLTS 9T/2026', from: KP + ' .nn-kpi-v', perFrom: KP + ' .nn-kpi-s', href: '?sub=all#mt2', target: '#nn-15'}
      ]}
    ],

    links: [
      /* 0.1 → các pane Bức tranh theo khâu (khai báo ngược thứ tự vì mỗi link chèn ngay sau thẻ chuỗi giá trị) */
      {id: 'sp-nn-l01e', after: '#nn-chain', href: '?sub=listed#mt14', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết'},
      {id: 'sp-nn-l01d', after: '#nn-chain', href: '?sub=balance#mt2', target: '#nn-50', text: BT + '05 Cung cầu & mùa vụ'},
      {id: 'sp-nn-l01c', after: '#nn-chain', href: '?sub=trade#mt2', target: '#nn-40', text: BT + '04 Xuất nhập khẩu'},
      {id: 'sp-nn-l01b', after: '#nn-chain', href: '?sub=price#mt2', target: '#nn-30', text: BT + '03 Giá & đầu vào'},
      {id: 'sp-nn-l01a', after: '#nn-chain', href: '?sub=prod#mt2', target: '#nn-20', text: BT + '02 Sản xuất & vùng'},
      /* 0.2 */
      {id: 'sp-nn-l02', after: '#nn-03', href: '?sub=all#mt2', text: BT + '01 Toàn ngành'},
      /* Bức tranh · 01 → tab đã có sẵn (chỉ link, không tạo điểm hay phase mới) */
      {id: 'sp-nn-lfin', before: '#mt2-pp-all-grp', href: '?sub=sector#mt14', text: 'Xem ở Tài chính ngành'},
      {id: 'sp-nn-lcy', before: '#mt2-pp-all-grp', href: '?cy=all#mt15', text: 'Xem ở Chu kỳ ngành'}
    ],

    /* Nhận định do AI dựng (30/11/2026), đang hiển thị ở Triển vọng: giữ nguyên chữ, tách khỏi dữ liệu hiện hành */
    archives: [
      {wrap: ['#nn-ov-hyp .card'], date: '30/11/2026', source: 'AI · khung theo dõi dựng từ số liệu ngày 30/11/2026, chưa phải quan điểm analyst', open: true}
    ]
  };
})();
