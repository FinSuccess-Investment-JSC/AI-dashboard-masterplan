/* Hóa chất · cấu hình lớp trình bày chung (sector-present.js). Chỉ selector, nhãn và câu hỏi; không chứa số liệu.
   Mọi giá trị số/chữ dữ kiện được chép từ node có sẵn của trang lúc chạy. */
(function () {
  'use strict';
  const B = id => '[data-block-id="' + id + '"]';          // thẻ chart theo data-block-id có sẵn
  const P = '#xc-pp-';                                      // pane sub-tab Bức tranh ngành
  const kp = (pane, n, k, withDelta) => Object.assign({k, from: P + pane + ' .pp-kpis > .kpi:nth-child(' + n + ') .value', href: '?sub=' + pane + '#mt2'}, withDelta ? {perFrom: P + pane + ' .pp-kpis > .kpi:nth-child(' + n + ') .delta'} : {});
  const tw = (id, sub, where) => ({twin: id + '-host', where: 'Bức tranh ngành › ' + where, href: '?sub=' + sub + '#mt2', target: B(id)});
  const lk = (id, sub, text) => ({href: '?sub=' + sub + '#mt2', target: B(id), text: 'Xem ở Bức tranh ngành › ' + text});
  const OL = i => '#mt1-ov-outlook .ov-ol:nth-child(' + i + ')';

  window.SP_CONFIG = {
    heads: [
      {pane: '#xc-ov-map', k: '00 · Toàn cảnh ngành', q: 'Ngành hóa chất đi từ nguyên liệu đến ứng dụng qua những chặng nào?'},
      {pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Những biến và mốc nào cần theo dõi ở các quý tới?'},
      {pane: '#xc-pp-all', k: '01 · Toàn ngành', q: 'Mỗi dòng sản phẩm có những chart chính nào, và nằm ở sub-tab nào?'},
      {pane: '#xc-pp-p4', k: '02 · Phospho vàng', q: 'Chi phí, công suất và giá P4 hiện ở đâu, và P4 được bán đi đâu?', back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#xc-pp-xut', k: '03 · Xút (NaOH)', q: 'Nguồn xút trong nước, giá xút và hàng nhập khẩu hiện ra sao?', back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#xc-pp-clo', k: '04 · Clo và sản phẩm gốc clo', q: 'Công suất và sản lượng sản phẩm gốc clo hiện ra sao?', back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#xc-pp-policy', k: '05 · Chính sách', q: 'Chính sách về điện, muối, quặng, thuế và luật tác động vào khâu nào của chuỗi?', back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}}
    ],

    sections: [
      {id: 'sp-xc-02', after: '#xc-ov-map .ov-sec', num: '0.2', role: 'Chuỗi giá trị theo dòng sản phẩm', q: 'Mỗi dòng sản phẩm đi qua những chặng nào, và số liệu nằm ở đâu?'},
      {id: 'sp-xc-03', after: '#sp-xc-02', num: '0.3', role: 'Năng lực và kết quả thực tế', q: 'Công suất thiết kế đã thành bao nhiêu sản lượng và bán ra?'},
      {id: 'sp-xc-04', after: '#sp-xc-03', num: '0.4', role: 'Doanh nghiệp niêm yết theo chặng', q: 'Doanh nghiệp niêm yết nào có mặt ở chặng nào của chuỗi?'},
      {id: 'sp-xc-12', after: '#mt1-ov-outlook .ov-ol-wrap', num: '1.2', role: 'Thay đổi phía trước', q: 'Dự án Nghi Sơn đang ở giai đoạn nào?'},
      {id: 'sp-xc-13', after: '#sp-xc-12', num: '1.3', role: 'Mốc chính sách', q: 'Những mốc chính sách nào đã có hiệu lực hoặc sắp có hiệu lực?',
       links: [
         {href: '?sub=policy#mt2', target: '#vp-m-1-1', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Giá điện sản xuất: các mốc điều chỉnh, lần 01/11/2026'},
         {href: '?sub=policy#mt2', target: '#vp-m-1-2', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Khung giờ giá điện'},
         {href: '?sub=policy#mt2', target: '#vp-m-1-3', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Hạn ngạch thuế quan muối nhập khẩu'},
         {href: '?sub=policy#mt2', target: '#vp-m-2-2', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Thuế xuất khẩu phốt pho vàng (P4)'},
         {href: '?sub=policy#mt2', target: '#vp-m-2-3', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Luật Hóa chất 2025'}]}
    ],

    selectors: [
      {id: 'sp-xc-sel', into: '#sp-xc-02 .sp-body', label: 'Dòng sản phẩm', segments: [
        {key: 'p4', label: 'P4 – Phospho', name: 'P4 – Phospho', tickers: [{t: 'DGC'}], stages: [
          {key: 'in', role: '01 · Đầu vào', label: 'Điện, quặng apatit', q: 'Chi phí sản xuất P4 nằm ở đâu?',
           kpis: [kp('p4', 1, 'Điện trong chi phí sản xuất P4', true)],
           slots: [lk('xc-56', 'p4', '02 P4 – Phospho › Cơ cấu chi phí sản xuất phốt pho vàng'), lk('xc-57', 'p4', '02 P4 – Phospho › Giá điện và thuế xuất khẩu P4: Việt Nam so với Trung Quốc')]},
          {key: 'make', role: '02 · Sản xuất', label: 'Lò điện, công suất', q: 'Công suất P4 của Việt Nam so với thế giới ra sao?',
           kpis: [kp('p4', 2, 'Công suất P4 trong nước', true)],
           slots: [tw('xc-59', 'p4', '02 P4 – Phospho'), lk('xc-62', 'p4', '02 P4 – Phospho › Công suất thiết kế hóa chất gốc phospho – Nghi Sơn')]},
          {key: 'out', role: '03 · Đầu ra', label: 'Giá P4, xuất khẩu', q: 'Giá P4 Trung Quốc và xuất khẩu P4 của Việt Nam hiện ra sao?',
           slots: [lk('xc-52', 'p4', '02 P4 – Phospho › Giá P4 giao ngay Trung Quốc theo tuần'), lk('xc-51', 'p4', '02 P4 – Phospho › Giá P4 giao ngay Trung Quốc, cuối mỗi quý'), lk('xc-53', 'p4', '02 P4 – Phospho › Xuất khẩu P4 (HS 280470) của Việt Nam theo thị trường')]}
        ]},
        {key: 'xut', label: 'Xút (NaOH)', name: 'Xút (NaOH)', tickers: [{t: 'CSV'}, {t: 'HVT'}, {t: 'DGC'}], stages: [
          {key: 'in', role: '01 · Đầu vào', label: 'Điện, muối', q: 'Giá điện và hạn ngạch muối nhập khẩu hiện ra sao?',
           kpis: [kp('xut', 1, 'Giá điện bán lẻ bình quân', true)],
           slots: [tw('xc-43', 'xut', '03 Xút (NaOH)'), lk('xc-44', 'xut', '03 Xút (NaOH) › Hạn ngạch nhập khẩu muối (toàn nhóm HS 2501)'), lk('xc-41', 'xut', '03 Xút (NaOH) › Giá điện sản xuất theo khung giờ qua các lần điều chỉnh')]},
          {key: 'make', role: '02 · Sản xuất', label: 'Nhà máy, sản lượng', q: 'Công suất xút đã thành bao nhiêu sản lượng, bao nhiêu bán ra?',
           kpis: [kp('xut', 2, 'Công suất xút đang vận hành', true)],
           slots: [lk('xc-21', 'xut', '03 Xút (NaOH) › Công suất thiết kế xút theo nhà máy'), lk('xc-22', 'xut', '03 Xút (NaOH) › HVT: sản lượng xút sản xuất và phần thương phẩm'), lk('xc-32', 'xut', '03 Xút (NaOH) › Nghi Sơn: XDCB dở dang và giải ngân lũy kế')]},
          {key: 'out', role: '03 · Đầu ra', label: 'Giá xút, nhập khẩu', q: 'Giá xút Trung Quốc và lượng xút nhập khẩu hiện ra sao?',
           kpis: [kp('xut', 3, 'Nhu cầu xút (ước tính FPTS)', true)],
           slots: [lk('xc-15', 'xut', '03 Xút (NaOH) › Giá xút giao ngay Trung Quốc, cuối mỗi quý'), lk('xc-11', 'xut', '03 Xút (NaOH) › Lượng nhập khẩu theo thị trường cung ứng'), lk('xc-12', 'xut', '03 Xút (NaOH) › Đơn giá nhập khẩu bình quân'), lk('xc-13', 'xut', '03 Xút (NaOH) › Lượng nhập khẩu: Việt Nam báo cáo và số liệu đối tác')]}
        ]},
        {key: 'clo', label: 'Clo & gốc clo', name: 'Clo & sản phẩm gốc clo', tickers: [{t: 'CSV'}, {t: 'HVT'}, {t: 'DGC'}], stages: [
          {key: 'make', role: '01 · Sản xuất', label: 'Sản phẩm gốc clo', q: 'Công suất thiết kế sản phẩm gốc clo của Nghi Sơn gồm những gì?',
           kpis: [kp('clo', 1, 'Nghi Sơn: tổng công suất thiết kế', true), kp('clo', 2, 'Mốc vận hành theo công bố gần nhất', true)],
           slots: [lk('xc-33', 'clo', '04 Clo & sản phẩm gốc clo › Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn')]},
          {key: 'out', role: '02 · Đầu ra', label: 'Sản lượng sản xuất', q: 'Sản lượng sản xuất thực tế theo sản phẩm gốc clo của HVT ra sao?',
           slots: [lk('xc-34', 'clo', '04 Clo & sản phẩm gốc clo › Sản lượng sản xuất thực tế theo sản phẩm')]}
        ]}
      ]},
      {id: 'sp-xc-03s', into: '#sp-xc-03 .sp-body', label: 'Năng lực và kết quả', segments: [
        {key: 'all', label: 'Năng lực và kết quả', stages: [
          {key: 'all', label: 'Năng lực và kết quả', slots: [
            tw('xc-58', 'p4', '02 P4 – Phospho'), tw('xc-60', 'p4', '02 P4 – Phospho'),
            lk('xc-22', 'xut', '03 Xút (NaOH) › HVT: sản lượng xút sản xuất và phần thương phẩm'), lk('xc-32', 'xut', '03 Xút (NaOH) › Nghi Sơn: XDCB dở dang và giải ngân lũy kế'),
            lk('xc-62', 'p4', '02 P4 – Phospho › Công suất thiết kế hóa chất gốc phospho – Nghi Sơn'), lk('xc-34', 'clo', '04 Clo & sản phẩm gốc clo › Sản lượng sản xuất thực tế theo sản phẩm')]}
        ]}
      ]},
      {id: 'sp-xc-12s', into: '#sp-xc-12 .sp-body', label: 'Nghi Sơn', segments: [
        {key: 'all', label: 'Nghi Sơn', stages: [
          {key: 'all', label: 'Nghi Sơn', slots: [
            lk('xc-32', 'xut', '03 Xút (NaOH) › Nghi Sơn: XDCB dở dang và giải ngân lũy kế'),
            lk('xc-62', 'p4', '02 P4 – Phospho › Công suất thiết kế hóa chất gốc phospho – Nghi Sơn'),
            lk('xc-33', 'clo', '04 Clo & sản phẩm gốc clo › Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn')]}
        ]}
      ]}
    ],

    links: [
      {id: 'sp-xc-l01', after: '#xc-ov-map .xc-cf', href: '?sub=p4#mt2', target: '#xc-pp-p4', text: 'Xem ở Bức tranh ngành › 02 P4 – Phospho'},
      {id: 'sp-xc-l02', after: '#sp-xc-l01', href: '?sub=xut#mt2', target: '#xc-pp-xut', text: 'Xem ở Bức tranh ngành › 03 Xút (NaOH)'},
      {id: 'sp-xc-l03', after: '#sp-xc-l02', href: '?sub=clo#mt2', target: '#xc-pp-clo', text: 'Xem ở Bức tranh ngành › 04 Clo & sản phẩm gốc clo'},
      Object.assign({id: 'sp-xc-o1', into: OL(1)}, lk('xc-11', 'xut', '03 Xút (NaOH) › Lượng nhập khẩu theo thị trường cung ứng')),
      Object.assign({id: 'sp-xc-o1b', into: OL(1)}, lk('xc-12', 'xut', '03 Xút (NaOH) › Đơn giá nhập khẩu bình quân')),
      Object.assign({id: 'sp-xc-o2', into: OL(2)}, lk('xc-32', 'xut', '03 Xút (NaOH) › Nghi Sơn: XDCB dở dang và giải ngân lũy kế')),
      Object.assign({id: 'sp-xc-o3', into: OL(3)}, lk('xc-51', 'p4', '02 P4 – Phospho › Giá P4 giao ngay Trung Quốc')),
      Object.assign({id: 'sp-xc-o3b', into: OL(3)}, lk('xc-41', 'xut', '03 Xút (NaOH) › Giá điện sản xuất theo khung giờ'))
    ],

    // "Hàm ý" của ba thẻ Triển vọng là nhận định viết sẵn trong outlook-config.js (commit đầu 30/11/2026): để nguyên văn, tách khỏi số liệu hiện hành.
    archives: [1, 2, 3].map(i => ({wrap: [OL(i) + ' p:not([class])'], date: '30/11/2026', source: 'outlook-config.js', open: true}))
  };
})();
