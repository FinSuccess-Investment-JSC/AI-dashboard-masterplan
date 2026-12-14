/* Cảng & kho bãi · cấu hình trình bày cho lớp sector-present (14/12/2026).
   CHỈ chứa selector CSS, nhãn và câu hỏi trung tính. Không chứa số liệu: mọi giá trị/kỳ của ô số được chép chữ từ node gốc khi chạy. */
(function () {
  var V = '#of-mt2-volume .pp-kpis > .kpi:nth-child(';
  var T = '#of-mt2-tariff .pp-kpis > .kpi:nth-child(';
  var F = '#of-mt2-freight .pp-kpis > .kpi:nth-child(';
  var L = '#of-mt2-logistics .pp-kpis > .kpi:nth-child(';
  var P = '#of-mt2-projects .pp-kpis > .kpi:nth-child(';
  function kpi(k, base, n, href, target) {
    return {k: k, from: base + n + ') .value', perFrom: base + n + ') .sub', href: href, target: target};
  }
  var BT = 'Bức tranh ngành › ';
  window.SP_CONFIG = {
    /* 1 · đầu pane: "NN · vai trò" + câu hỏi trung tính */
    heads: [
      {pane: '#of-mt1-map', k: '00 · Toàn cảnh ngành', q: 'Hàng hóa, tàu và dòng phí đi qua những mắt xích nào của ngành cảng?'},
      {pane: '#of-mt1-outlook', k: '01 · Triển vọng', q: 'Chu kỳ, công suất mới và lịch văn bản phía trước đang ở đâu?'},
      {pane: '#of-mt2-volume', k: '01 · Toàn ngành', q: 'Cầu hàng, lượt tàu và hàng qua cảng đang đi theo hướng nào so với cùng kỳ?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#of-mt2-tariff', k: '02 · Giá bốc xếp & cạnh tranh', q: 'Giá bốc xếp thực tế ở đâu so với khung giá sàn, và thị phần tàu mẹ chia ra sao?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#of-mt2-freight', k: '03 · Cước & vận tải biển', q: 'Cước container, hàng vận chuyển đường biển và đội tàu HAH đang ở đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#of-mt2-logistics', k: '04 · Kho bãi & hàng không', q: 'Hàng hàng không, thủy nội địa và giá kho bãi đang ở đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#of-mt2-projects', k: '05 · Dự án cảng mới', q: 'Vốn, công suất mới và mức sử dụng từng bến đang ở đâu?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
      {pane: '#of-mt2-policy', k: '06 · Chính sách', q: 'Quy hoạch, khung giá và phí cảng thay đổi theo văn bản nào, hiệu lực từ khi nào?', back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}}
    ],

    /* 3 · mục đánh số */
    sections: [
      /* Tổng quan · 00 Bản đồ ngành */
      {id: 'sp-cg-01', after: '#of-mt1-map > .of-body', role: 'Từ sơ đồ 0.1 tới chart',
       q: 'Mỗi mắt xích của sơ đồ có chart tương ứng nào ở Bức tranh ngành?',
       links: [
         {href: '?sub=volume#mt2', target: '#cg-q-trade', text: 'Xem ở ' + BT + '01 Toàn ngành · xuất nhập khẩu'},
         {href: '?sub=volume#mt2', target: '#cg-q-box', text: 'Xem ở ' + BT + '01 Toàn ngành · hàng qua cảng'},
         {href: '?sub=tariff#mt2', target: '#cg-q-floor', text: 'Xem ở ' + BT + '02 Giá bốc xếp & cạnh tranh · giá sàn'},
         {href: '?sub=freight#mt2', target: '#cg-q-wci', text: 'Xem ở ' + BT + '03 Cước & vận tải biển · cước container'},
         {href: '?sub=logistics#mt2', target: '#cg-q-inland', text: 'Xem ở ' + BT + '04 Kho bãi & hàng không'},
         {href: '?sub=policy#mt2', target: '#cgp-m-2-1', text: 'Xem ở ' + BT + '06 Chính sách · khung giá và phí cảng'}
       ]},
      {id: 'sp-cg-02', after: '#sp-cg-01', num: '0.2', role: 'Chuỗi giá trị theo phân khúc',
       q: 'Mỗi nhóm doanh nghiệp kiếm tiền ở chặng nào?'},
      {id: 'sp-cg-03', after: '#sp-cg-02', num: '0.3', role: 'Năng lực và kết quả khai thác',
       q: 'Công suất của từng cảng so với sản lượng thực tế ra sao?',
       links: [
         {href: '?sub=map#mt1', target: '#cg-ov-share', text: 'Công suất thiết kế và sản lượng container theo cảng (Bản đồ ngành › 0.4)'},
         {href: '?sub=map#mt1', target: '#cg-ov-expo', text: 'Công suất và sản lượng quy theo tỷ lệ sở hữu kinh tế (Bản đồ ngành › 0.4)'},
         {href: '?sub=projects#mt2', target: '#cg-q-util', text: 'Xem ở ' + BT + '05 Dự án cảng mới · công suất sử dụng từng bến'},
         {href: '?sub=tariff#mt2', target: '#cg-q-caimep', text: 'Xem ở ' + BT + '02 Giá bốc xếp & cạnh tranh · thị phần tàu mẹ'}
       ]},
      {id: 'sp-cg-04', after: '#sp-cg-03', num: '0.4', role: 'Bản đồ cụm cảng và tài sản',
       q: 'Cảng nằm ở đâu trên luồng, ai sở hữu, cạnh tranh với ai?',
       move: ['#ov-merge-cluster']},

      /* Tổng quan · 01 Triển vọng */
      {id: 'sp-cg-11', after: '#sectorAssessment', num: '1.1', role: 'Biến cần theo dõi',
       q: 'Các biến nào cần theo dõi và đang ở mức nào?'},
      {id: 'sp-cg-12', after: '#sp-cg-11', num: '1.2', role: 'Những thay đổi phía trước',
       q: 'Công suất mới nào sắp vào, so với nhu cầu thế nào?',
       move: ['#cg-ov-sd'],
       links: [
         {href: '?sub=map#mt1', target: '#cg-ov-supply', text: 'Công suất container mới theo năm vận hành và đường giả định nhu cầu (Bản đồ ngành › 0.4)'},
         {href: '?sub=projects#mt2', target: '#cg-q-newcap', text: 'Xem ở ' + BT + '05 Dự án cảng mới · công suất mới theo năm'},
         {href: '?sub=projects#mt2', target: '#cg-q-capex', text: 'Xem ở ' + BT + '05 Dự án cảng mới · vốn đầu tư'}
       ]},
      {id: 'sp-cg-13', after: '#sp-cg-12', num: '1.3', role: 'Lịch văn bản',
       q: 'Văn bản quy hoạch, khung giá và phí cảng nào đã ban hành hoặc đang chờ?',
       links: [
         {href: '?sub=policy#mt2', target: '#cgp-m-1-1', text: 'Quy hoạch 2030 cần sản lượng container tăng bao nhiêu mỗi năm?'},
         {href: '?sub=policy#mt2', target: '#cgp-m-1-2', text: 'Cảng trung chuyển Cần Giờ thêm bao nhiêu công suất, ai góp vốn?'},
         {href: '?sub=policy#mt2', target: '#cgp-m-1-3', text: 'Bộ luật Hàng hải và Đường thủy sửa đổi gọn đi bao nhiêu, khi nào thông qua?'},
         {href: '?sub=policy#mt2', target: '#cgp-m-2-1', text: 'Khung giá bốc dỡ container mới nâng sàn cảng nước sâu bao nhiêu?'},
         {href: '?sub=policy#mt2', target: '#cgp-m-2-2', text: 'TP.HCM miễn phí hạ tầng cảng biển 3 năm: chủ hàng bớt bao nhiêu?'}
       ]}
    ],

    /* 4 · ô số tham chiếu (chép chữ từ Bức tranh ngành) */
    kpis: [
      {id: 'sp-cg-11k', into: '#sp-cg-11 .sp-body', items: [
        kpi('Xuất nhập khẩu hàng hóa', V, 1, '?sub=volume#mt2', '#cg-q-trade'),
        kpi('Tàu container cập Hải Phòng + Cái Mép', V, 2, '?sub=volume#mt2', '#cg-q-calls'),
        kpi('Giá dịch vụ bốc xếp', T, 1, '?sub=tariff#mt2', '#cg-q-ppi'),
        kpi('Cước container Drewry WCI', F, 1, '?sub=freight#mt2', '#cg-q-wci'),
        kpi('Công suất container mới 2025–2030', P, 1, '?sub=projects#mt2', '#cg-q-newcap'),
        kpi('Chưa khai thác (từ 2027)', P, 2, '?sub=projects#mt2', '#cg-q-newcap')
      ]}
    ],

    /* 5 · selector 2 cấp (0.2): phân khúc → chặng */
    selectors: [
      {id: 'sp-cg-sel', into: '#sp-cg-02 .sp-body', label: 'Phân khúc', segments: [
        {key: 'deep', label: 'Cảng container nước sâu', name: 'Cảng container nước sâu', note: 'Doanh thu = sản lượng × giá bốc xếp; giá bám khung sàn Nhà nước.',
         tickers: [{t: 'GMD'}, {t: 'PHP'}, {t: 'SGP'}],
         stages: [
           {key: 'in', role: '01 · Nhu cầu', label: 'Xuất nhập khẩu', q: 'Xuất nhập khẩu, cầu của cảng container, tăng hay chững?',
            kpis: [kpi('Xuất nhập khẩu hàng hóa', V, 1, '?sub=volume#mt2', '#cg-q-trade')],
            slots: [{twin: 'chTrade', where: BT + '01 Toàn ngành', href: '?sub=volume#mt2', target: '#cg-q-trade'}]},
           {key: 'make', role: '02 · Khai thác', label: 'Lượt tàu cập cảng', q: 'Tàu container cập cảng nhiều hơn hay ít hơn cùng kỳ?',
            kpis: [kpi('Tàu container cập Hải Phòng + Cái Mép', V, 2, '?sub=volume#mt2', '#cg-q-calls')],
            slots: [{twin: 'chPortCalls', where: BT + '01 Toàn ngành', href: '?sub=volume#mt2', target: '#cg-q-calls'}]},
           {key: 'out', role: '03 · Đầu ra', label: 'Hàng qua cảng', q: 'Hàng container qua cảng Việt Nam tăng bao nhiêu?',
            slots: [
              {twin: 'chPwMonthly', where: BT + '01 Toàn ngành', href: '?sub=volume#mt2', target: '#cg-q-box'},
              {twin: 'chThroughput', where: BT + '01 Toàn ngành', href: '?sub=volume#mt2', target: '#cg-q-box'}]},
           {key: 'price', role: '04 · Định giá', label: 'Giá bốc xếp', q: 'Giá sàn bốc dỡ tàu mẹ được nâng bao nhiêu, giá thực tế có theo kịp?',
            kpis: [kpi('Giá dịch vụ bốc xếp', T, 1, '?sub=tariff#mt2', '#cg-q-ppi')],
            slots: [
              {twin: 'chTariff', where: BT + '02 Giá bốc xếp & cạnh tranh', href: '?sub=tariff#mt2', target: '#cg-q-floor'},
              {twin: 'chTariffIdx', where: BT + '02 Giá bốc xếp & cạnh tranh', href: '?sub=tariff#mt2', target: '#cg-q-floorgap'}]},
           {key: 'comp', role: '05 · Cạnh tranh', label: 'Thị phần tàu mẹ', q: 'Ai đang giành thị phần tàu mẹ ở Cái Mép – Thị Vải?',
            slots: [{href: '?sub=tariff#mt2', target: '#cg-q-caimep', text: 'Xem ở ' + BT + '02 Giá bốc xếp & cạnh tranh · Cái Mép – Thị Vải'}]}
         ]},
        {key: 'down', label: 'Cảng hạ lưu, địa phương', name: 'Cảng hạ lưu, địa phương', note: 'Tàu feeder và hàng tổng hợp.',
         tickers: [{t: 'VSC'}, {t: 'DVP'}, {t: 'CDN'}, {t: 'PDN'}],
         stages: [
           {key: 'out', role: '01 · Đầu ra', label: 'Số liệu cảng vụ', q: 'Từng cảng vụ hàng hải có số liệu tháng ra sao?',
            slots: [{href: '?sub=volume#mt2', target: '#cg-q-authority', text: 'Xem ở ' + BT + '01 Toàn ngành · số liệu cảng vụ'}]},
           {key: 'price', role: '02 · Định giá', label: 'Giá dịch vụ', q: 'Giá dịch vụ bốc xếp, kho bãi tăng bao nhiêu so với cùng kỳ?',
            slots: [{twin: 'chPpi', where: BT + '02 Giá bốc xếp & cạnh tranh', href: '?sub=tariff#mt2', target: '#cg-q-ppi'}]}
         ]},
        {key: 'ship', label: 'Vận tải biển container', name: 'Vận tải biển container', note: 'Cước biển không phải giá bốc xếp.',
         tickers: [{t: 'HAH'}],
         stages: [
           {key: 'in', role: '01 · Nhu cầu', label: 'Hàng vận chuyển đường biển', q: 'Hàng vận chuyển bằng đường biển tăng hay giảm?',
            slots: [{twin: 'chSea', where: BT + '03 Cước & vận tải biển', href: '?sub=freight#mt2', target: '#cg-q-sea'}]},
           {key: 'price', role: '02 · Định giá', label: 'Cước container', q: 'Cước container giao ngay đang tăng hay giảm?',
            kpis: [kpi('Cước container Drewry WCI', F, 1, '?sub=freight#mt2', '#cg-q-wci')],
            slots: [{twin: 'chWciWeeks', where: BT + '03 Cước & vận tải biển', href: '?sub=freight#mt2', target: '#cg-q-wci'}]},
           {key: 'fleet', role: '03 · Nguồn cung', label: 'Đội tàu, giá thuê (HAH)', q: 'HAH mở rộng đội tàu ra sao, giá thuê tàu thế nào?',
            slots: [{href: '?sub=freight#mt2', target: '#cg-q-hah', text: 'Xem ở ' + BT + '03 Cước & vận tải biển · đội tàu HAH'}]}
         ]},
        {key: 'air', label: 'Dịch vụ hàng không', name: 'Dịch vụ hàng không', note: 'SCS khai thác nhà ga hàng hóa Tân Sơn Nhất, SGN phục vụ mặt đất.',
         tickers: [{t: 'SCS'}, {t: 'SGN'}],
         stages: [
           {key: 'in', role: '01 · Nhu cầu', label: 'Hàng hàng không', q: 'Hàng hàng không của hãng Việt Nam tăng bao nhiêu?',
            kpis: [kpi('Vận chuyển hàng không của hãng VN', L, 1, '?sub=logistics#mt2', '#cg-q-air')],
            slots: [{twin: 'chAir', where: BT + '04 Kho bãi & hàng không', href: '?sub=logistics#mt2', target: '#cg-q-air'}]}
         ]},
        {key: 'wh', label: 'Kho bãi & logistics', name: 'Kho bãi & logistics', note: 'Kho, ICD, depot, vận tải nội địa sau cảng.',
         tickers: [{t: 'TCL'}, {t: 'STG'}],
         stages: [
           {key: 'in', role: '01 · Nhu cầu', label: 'Thủy nội địa', q: 'Hàng thủy nội địa, dòng gom hàng cho cảng, đi hướng nào?',
            kpis: [kpi('Vận chuyển đường thủy nội địa', L, 2, '?sub=logistics#mt2', '#cg-q-inland')],
            slots: [{twin: 'chInland', where: BT + '04 Kho bãi & hàng không', href: '?sub=logistics#mt2', target: '#cg-q-inland'}]},
           {key: 'price', role: '02 · Định giá', label: 'Giá kho bãi', q: 'Giá kho bãi, hỗ trợ vận tải thay đổi bao nhiêu so với cùng kỳ?',
            kpis: [kpi('Giá kho bãi, hỗ trợ vận tải', L, 3, '?sub=logistics#mt2', '#cg-st-logistics-out')],
            slots: [{twin: 'chPpi-lt1', where: BT + '04 Kho bãi & hàng không', href: '?sub=logistics#mt2', target: '#cg-st-logistics-out'}]}
         ]}
      ]}
    ],

    /* 7 · nhận định cũ → "Nhận định lưu trữ · ngày gốc" (nguyên văn, giữ nguyên số liệu trong thẻ) */
    archives: [
      {wrap: ['#cg-ov-cycle'], date: '09/10/2026', source: 'Phân tích AI · bản chụp', open: true}
    ]
  };
  /* Ngoại lệ trình bày (báo lead): sector-assessment.js chèn #sectorAssessment ngay sau .pp-head SAU khi lớp dựng .sp-head,
     nên đầu pane Triển vọng bị đẩy xuống dưới các mục. Chỉ đưa .sp-head về ngay sau .pp-head; không đụng nội dung. */
  function fixHeads() {
    document.querySelectorAll('.sp-head[data-sp="head"]').forEach(function (h) {
      var ph = h.parentElement && h.parentElement.querySelector(':scope > .pp-head, :scope > .ov-head, :scope > .of-head');
      if (ph && ph.nextElementSibling !== h) ph.after(h);
    });
  }
  function watch() {
    var p = document.getElementById('of-mt1-outlook');
    if (!p) { setTimeout(watch, 800); return; }
    new MutationObserver(fixHeads).observe(p, {childList: true});
    fixHeads();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
