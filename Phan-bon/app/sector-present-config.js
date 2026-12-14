/* Cấu hình lớp trình bày dùng chung (assets/sector-present.js) cho Phân bón, 14/12/2026.
   CHỈ trình bày: selector CSS, nhãn, câu hỏi, link. KHÔNG chứa số liệu; ô số chỉ chép chữ từ node có sẵn trên trang.
   Route cũ giữ nguyên: ?sub=<all|urea|gas|phos|npk>#mt2, ?ov=<map|outlook>#mt1. */
(function () {
  var BB = 'Xem ở Bức tranh ngành › ';
  var Q = function (id) { return '[data-block-id="' + id + '"]'; };
  // Chuỗi link liên tiếp sau một node mốc (mỗi link đặt ngay sau link trước, giữ đúng thứ tự khai báo).
  function chain(prefix, anchor, items) {
    return items.map(function (it, i) {
      return { id: prefix + (i + 1), after: i ? '#' + prefix + i : anchor, href: it[0], target: it[1], text: BB + it[2] };
    });
  }
  // Ô số: chép chữ của ô tóm tắt (tab-recap) sẵn có ở đầu pane Bức tranh; tile = nth-child trong .tr-recap của pane.
  function tile(pane, n, k, block, sub) {
    return {
      k: k,
      from: '#fb-pp-' + pane + ' .tr-recap > .tr-tile:nth-child(' + n + ') .tr-v',
      perFrom: '#fb-pp-' + pane + ' .tr-recap > .tr-tile:nth-child(' + n + ') .tr-s',
      href: '?sub=' + sub + '#mt2', target: Q(block)
    };
  }
  function lk(sub, block, text) { return { href: '?sub=' + sub + '#mt2', target: Q(block), text: BB + text }; }
  function st(sub, id, text) { return { href: '?sub=' + sub + '#mt2', target: '#' + id, text: BB + text }; }

  var back = { href: '?ov=map#mt1', text: 'Bản đồ ngành' };

  window.SP_CONFIG = {
    heads: [
      { pane: '#fb-ov-map', k: '00 · Toàn cảnh ngành', q: 'Phân bón đi từ nguyên liệu nào, qua nhà máy nào, tới ai, và năng lực sản xuất nằm ở đâu?' },
      { pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Những biến nào cần theo dõi cho các quý tới?' },
      { pane: '#fb-pp-all', k: '01 · Toàn ngành', q: 'Nguồn cung, nhu cầu nông nghiệp và giá phân bón thế giới đang ở đâu?', back: back },
      { pane: '#fb-pp-urea', k: '02 · Phân đạm (urê)', q: 'Sản lượng, công suất, giá và biên gộp của urê đang ở đâu?', back: back },
      { pane: '#fb-pp-gas', k: '03 · Nguồn khí', q: 'Giá khí, giá dầu và hệ thống cấp khí tới nhà máy đạm đang ở đâu?', back: back },
      { pane: '#fb-pp-phos', k: '04 · Phân lân & DAP', q: 'Giá quặng, giá DAP, công suất và biên gộp của phân lân đang ở đâu?', back: back },
      { pane: '#fb-pp-npk', k: '05 · NPK & kali', q: 'Giá kali, sản lượng, công suất và biên gộp của NPK đang ở đâu?', back: back }
    ],

    // 0.3 · Chuỗi giá trị theo loại phân (selector 2 cấp: loại phân → chặng). Mọi chart gốc vẫn ở Bức tranh ngành; ở đây chỉ link + chép ô số.
    selectors: [{
      id: 'sp-pb-sel', into: '#sp-pb-03 .sp-body', label: 'Loại phân', param: null, segments: [
        { key: 'ure-khi', label: 'Urê từ khí', name: 'Urê từ khí', tickers: [{ t: 'DPM' }, { t: 'DCM' }], stages: [
          { key: 'in', role: '01 · Đầu vào', label: 'Khí & dầu', q: 'Giá khí và giá dầu, nguyên liệu của urê, đang ở đâu?',
            kpis: [tile('urea', 1, 'Giá khí tự nhiên theo khu vực · Châu Âu', 'pb-c-intl-gas', 'gas'), tile('urea', 2, 'Giá khí tự nhiên theo khu vực · LNG Nhật Bản', 'pb-c-intl-gas', 'gas'), tile('urea', 3, 'Dầu Brent, bình quân tháng', 'pb-u-brent', 'gas')],
            slots: [lk('urea', 'pb-u-chain', '02 Phân đạm (urê) · Chuỗi giá trị sản xuất urê'), st('urea', 'mt2-pp-urea-in', '02 Phân đạm (urê) · Khí & than'), lk('gas', 'pb-c-gas-map', '03 Nguồn khí · Bản đồ hệ thống cung cấp khí')] },
          { key: 'make', role: '02 · Sản xuất', label: 'Sản lượng & công suất', q: 'Sản lượng phân urê năm nay cao hay thấp hơn các năm trước?',
            kpis: [tile('urea', 5, 'Sản lượng phân urê', 'pb-30', 'urea')],
            slots: [lk('urea', 'pb-30', '02 Phân đạm (urê) · Sản lượng phân urê'), lk('urea', 'pb-u-cap', '02 Phân đạm (urê) · Công suất thiết kế urê theo nhà máy')] },
          { key: 'out', role: '03 · Đầu ra', label: 'Giá bán & biên gộp', q: 'Giá urê thế giới có truyền vào biên gộp DPM, DCM không?',
            kpis: [tile('urea', 6, 'Giá urê thế giới', 'pb-10', 'urea')],
            slots: [lk('urea', 'pb-10', '02 Phân đạm (urê) · Giá urê thế giới'), lk('urea', 'pb-c-gas-gm', '02 Phân đạm (urê) · Biên gộp DPM, DCM theo quý')] }
        ] },
        { key: 'ure-than', label: 'Urê từ than', name: 'Urê từ than', tickers: [{ t: 'DHB' }], stages: [
          { key: 'in', role: '01 · Đầu vào', label: 'Than', q: 'Giá than có đi cùng chiều giá urê không?',
            kpis: [tile('urea', 4, 'Giá than Newcastle và giá urê · Urê', 'pb-c-coal-px', 'urea')],
            slots: [lk('urea', 'pb-c-coal-px', '02 Phân đạm (urê) · Giá than Newcastle và giá urê'), lk('urea', 'pb-u-chain', '02 Phân đạm (urê) · Chuỗi giá trị sản xuất urê')] },
          { key: 'make', role: '02 · Sản xuất', label: 'Sản lượng & công suất', q: 'Công suất urê tập trung ở nhà máy nào?',
            kpis: [tile('urea', 5, 'Sản lượng phân urê', 'pb-30', 'urea')],
            slots: [lk('urea', 'pb-u-cap', '02 Phân đạm (urê) · Công suất thiết kế urê theo nhà máy'), lk('urea', 'pb-30', '02 Phân đạm (urê) · Sản lượng phân urê')] },
          { key: 'out', role: '03 · Đầu ra', label: 'Biên gộp', q: 'Urê từ than có biên gộp khác urê từ khí không?',
            kpis: [tile('urea', 6, 'Giá urê thế giới', 'pb-10', 'urea')],
            slots: [lk('urea', 'pb-c-coal-gm', '02 Phân đạm (urê) · Biên gộp urê từ than so với urê từ khí'), lk('urea', 'pb-10', '02 Phân đạm (urê) · Giá urê thế giới')] }
        ] },
        { key: 'dap', label: 'DAP & lân', name: 'DAP & lân', tickers: [{ t: 'DDV' }, { t: 'LAS' }, { t: 'VAF' }, { t: 'NFC' }], stages: [
          { key: 'in', role: '01 · Đầu vào', label: 'Quặng phosphate', q: 'Giá quặng phosphate đang tăng hay giảm so với giá DAP, TSP?',
            kpis: [tile('phos', 1, 'Giá DAP, TSP và quặng phosphate · DAP', 'pb-c-phos-px', 'phos')],
            slots: [lk('phos', 'pb-c-phos-px', '04 Phân lân & DAP · Giá DAP, TSP và quặng phosphate'), lk('phos', 'pb-p-chain', '04 Phân lân & DAP · Chuỗi giá trị sản xuất DAP')] },
          { key: 'make', role: '02 · Sản xuất', label: 'Công suất DAP & lân', q: 'Năng lực sản xuất DAP, MAP và phân lân tại Việt Nam nằm ở đâu?',
            slots: [lk('phos', 'pb-p-cap', '04 Phân lân & DAP · Công suất thiết kế phân bón gốc phosphate theo nhà máy')] },
          { key: 'out', role: '03 · Đầu ra', label: 'Giá DAP & biên gộp', q: 'Giá DAP có truyền vào biên gộp nhà sản xuất lân không?',
            kpis: [tile('phos', 2, 'Giá DAP, bình quân quý', 'pb-c-phos-dapq', 'phos')],
            slots: [lk('phos', 'pb-15', '04 Phân lân & DAP · Giá DAP thế giới so cùng tháng'), lk('phos', 'pb-c-phos-gm', '04 Phân lân & DAP · Biên gộp DDV, LAS, VAF, NFC theo quý')] }
        ] },
        { key: 'npk', label: 'NPK & kali', name: 'NPK & kali', tickers: [{ t: 'BFC' }, { t: 'SFG' }], stages: [
          { key: 'in', role: '01 · Đầu vào', label: 'Kali, urê, DAP', q: 'Giá kali thế giới năm nay cao hay thấp hơn các năm trước?',
            kpis: [tile('npk', 1, 'Giá kali clorua thế giới', 'pb-17', 'npk')],
            slots: [lk('npk', 'pb-17', '05 NPK & kali · Giá kali clorua thế giới so cùng tháng'), lk('npk', 'pb-n-chain', '05 NPK & kali · Chuỗi giá trị sản xuất NPK')] },
          { key: 'make', role: '02 · Sản xuất', label: 'Sản lượng & công suất', q: 'Sản lượng phân NPK năm nay cao hay thấp hơn các năm trước?',
            kpis: [tile('npk', 2, 'Sản lượng phân NPK', 'pb-33', 'npk')],
            slots: [lk('npk', 'pb-33', '05 NPK & kali · Sản lượng phân NPK so cùng tháng'), lk('npk', 'pb-n-cap', '05 NPK & kali · Công suất sản xuất NPK theo doanh nghiệp và nhà máy')] },
          { key: 'out', role: '03 · Đầu ra', label: 'Biên gộp & tồn kho', q: 'Giá nguyên liệu vào biên gộp NPK trễ bao lâu?',
            slots: [lk('npk', 'pb-c-npk-gm', '05 NPK & kali · Biên gộp BFC, SFG theo quý'), lk('npk', 'pb-c-npk-dio', '05 NPK & kali · Số ngày tồn kho BFC, SFG')] }
        ] }
      ]
    }],

    sections: [
      { id: 'sp-pb-03', before: '#ov-merge-cap', num: '0.3', role: 'Chuỗi giá trị theo loại phân',
        q: 'Mỗi loại phân đi qua những chặng nào, và chart tương ứng nằm ở đâu?' }
    ],

    // Triển vọng 1.1: ô số trỏ tới chart nguồn ở Bức tranh ngành (chép chữ từ ô tóm tắt của pane Bức tranh).
    kpis: [{
      id: 'sp-pb-11k', before: '#mt1-ov-outlook .ov-ol-card', items: [
        tile('urea', 6, 'Giá urê thế giới', 'pb-10', 'urea'),
        tile('gas', 1, 'Giá khí tự nhiên theo khu vực · Châu Âu', 'pb-c-intl-gas', 'gas'),
        tile('gas', 3, 'Dầu Brent, bình quân tháng', 'pb-u-brent', 'gas'),
        tile('phos', 1, 'Giá DAP, TSP và quặng phosphate · DAP', 'pb-c-phos-px', 'phos'),
        tile('npk', 1, 'Giá kali clorua thế giới', 'pb-17', 'npk'),
        tile('npk', 2, 'Sản lượng phân NPK', 'pb-33', 'npk')
      ]
    }],

    links: [].concat(
      // 0.1: khâu của sơ đồ → chart ở Bức tranh ngành
      chain('sp-pb-l01-', '#fb-ov-map [data-block-id="pb-01"]', [
        ['?sub=all#mt2', Q('pb-all-21'), '01 Toàn ngành · Cân đối cung cầu'],
        ['?sub=urea#mt2', Q('pb-u-chain'), '02 Phân đạm (urê) · Chuỗi giá trị sản xuất urê'],
        ['?sub=gas#mt2', Q('pb-c-gas-map'), '03 Nguồn khí · Bản đồ hệ thống cung cấp khí'],
        ['?sub=phos#mt2', Q('pb-p-chain'), '04 Phân lân & DAP · Chuỗi giá trị sản xuất DAP'],
        ['?sub=npk#mt2', Q('pb-n-chain'), '05 NPK & kali · Chuỗi giá trị sản xuất NPK']
      ]),
      // 0.2: bản đồ nhà máy ↔ bản đồ khí
      chain('sp-pb-l02-', '#fb-ov-map [data-block-id="pb-05"]', [
        ['?sub=gas#mt2', Q('pb-c-gas-map'), '03 Nguồn khí · Bản đồ hệ thống cung cấp khí']
      ]),
      // 1.1 Năng lực: công suất theo sản phẩm ↔ chart công suất ở Bức tranh ngành
      chain('sp-pb-l11-', '#fb-ov-map [data-block-id="pb-08"]', [
        ['?sub=urea#mt2', Q('pb-u-cap'), '02 Phân đạm (urê) · Công suất thiết kế urê theo nhà máy'],
        ['?sub=phos#mt2', Q('pb-p-cap'), '04 Phân lân & DAP · Công suất thiết kế phân bón gốc phosphate theo nhà máy'],
        ['?sub=npk#mt2', Q('pb-n-cap'), '05 NPK & kali · Công suất sản xuất NPK theo doanh nghiệp và nhà máy']
      ]),
      // Bức tranh 01 → tab khác (chỉ nối link tới nội dung sẵn có)
      [{ id: 'sp-pb-lcy', after: '#fb-pp-all > section.pp-panel:last-of-type', href: '?ov=outlook&cy=all#mt15', target: '#pane-mt15', text: 'Xem ở Chu kỳ ngành ›' }]
    )
  };
})();
