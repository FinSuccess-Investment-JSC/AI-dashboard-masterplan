/* Viễn thông · lớp trình bày dùng chung (sector-present.js), Phase C 14/12/2026.
   CHỈ trình bày: nhãn, câu hỏi trung tính, vị trí, link và selector trỏ tới chart ĐÃ CÓ trên trang.
   Không chứa số liệu. Không nhận định, điểm số, chỉ tiêu dẫn xuất.
   Ô số (.pp-kpis) của Bức tranh ngành đang bị ẩn có chủ đích trong index.html nên KHÔNG chép lại ở Tổng quan;
   các chặng chỉ dẫn tới chart (link). Chart của Viễn thông không có ChartTypes.model nên không dùng twin. */
(() => {
const M = '?section=market#mt2', F = '?section=mobile#mt2', X = '?section=fixed#mt2', T = '?section=tower#mt2', P = '?section=policy#mt2';
const PS = '?section=policy&policy=spec#mt2', PL = '?section=policy&policy=law#mt2';
const BACK = {href: '?ov=map#mt1', text: 'Bản đồ ngành'};
const lk = (text, href, target) => ({text, href, target});
const SEE = 'Xem ở Bức tranh ngành › ';

window.SP_CONFIG = {
  heads: [
    {pane: '#mt1-map', k: '00 · Toàn cảnh ngành', q: 'Doanh nghiệp niêm yết nằm ở khâu nào của chuỗi viễn thông, và chịu tác động từ yếu tố ngành nào?'},
    {pane: '#mt1-outlook', k: '01 · Triển vọng', q: 'Cần theo dõi biến nào, và có mốc nào ở phía trước?'},
    {pane: '#mt2-market', k: '01 · Toàn thị trường', q: 'Doanh thu, thuê bao và mức thâm nhập của thị trường thay đổi thế nào qua các năm?', back: BACK},
    {pane: '#mt2-mobile', k: '02 · Di động & 5G', q: 'Số trạm, độ phủ và thuê bao 5G đang ở đâu so với mục tiêu đã công bố?', back: BACK},
    {pane: '#mt2-fixed', k: '03 · Internet cố định', q: 'Hạ tầng cáp quang, thuê bao cố định và FOX thay đổi ra sao so với thị trường?', back: BACK},
    {pane: '#mt2-tower', k: '04 · TowerCo & hạ tầng', q: 'Số trạm, khách thuê và doanh thu theo mảng của CTR thay đổi thế nào?', back: BACK},
    {pane: '#mt2-policy', k: '05 · Chính sách', q: 'Quy định về tần số, nghĩa vụ phủ sóng và hạ tầng số tác động tới dòng nào của nhà mạng và TowerCo?', back: BACK}
  ],

  sections: [
    // Tổng quan · 00 Bản đồ ngành: 0.1 (sơ đồ chuỗi) và 0.2 (ma trận) giữ nguyên; thêm 0.3 và 0.4 trỏ tới chart Bức tranh ngành.
    {id: 'sp-vt-03', after: '#mt1-map > section.pp-panel:nth-of-type(2)', num: '0.3', role: 'Chuỗi giá trị theo phân khúc',
     q: 'Mỗi phân khúc đi qua những chặng nào, từ đầu tư mạng tới doanh thu?'},
    {id: 'sp-vt-04', after: '#sp-vt-03', num: '0.4', role: 'Quy mô & kết quả thực tế',
     q: 'Doanh thu, thuê bao và hạ tầng đang ở đâu so với mục tiêu đã công bố?',
     links: [
       lk(SEE + '01 Toàn thị trường › 1.1 Doanh thu và thuê bao, chỉ số 2021 = 100', M, '#mt2-market-size'),
       lk(SEE + '01 Toàn thị trường › 1.2 Thuê bao tăng ròng · 1.3 Mức thâm nhập dịch vụ', M, '#mt2-market-subs'),
       lk(SEE + '02 Di động & 5G › 2.1 Trạm 5G: thực hiện và mục tiêu', F, '#mt2-mobile-network'),
       lk(SEE + '03 Internet cố định › 3.1 Hộ gia đình dùng cáp quang · 3.2 Thuê bao cố định', X, '#mt2-fixed-infra'),
       lk(SEE + '04 TowerCo & hạ tầng › 4.1 CTR: trạm sở hữu và trạm có từ 2 nhà mạng thuê', T, '#mt2-tower-ctr')]},
    // Tổng quan · 01 Triển vọng: 1.1 biến cần theo dõi, 1.2 lịch văn bản (link tới chart/chính sách); mục "2.1" cũ giữ số và đứng sau
    {id: 'sp-vt-11', after: '#mt1-outlook > .sp-head', num: '1.1', role: 'Các biến cần theo dõi',
     q: 'Biến nào cho thấy tiến độ trạm, CAPEX và doanh thu?',
     links: [
       lk(SEE + '02 Di động & 5G › 2.1 Số trạm 5G và độ phủ theo dân số', F, '#mt2-mobile-network'),
       lk(SEE + '02 Di động & 5G › 2.2 Thuê bao 5G', F, '#mt2-mobile-usage'),
       lk(SEE + '04 TowerCo & hạ tầng › 4.1 CTR: số trạm sở hữu và khách thuê', T, '#mt2-tower-ctr'),
       lk(SEE + '04 TowerCo & hạ tầng › 4.2 CTR: doanh thu theo mảng', T, '#mt2-tower-rev'),
       lk(SEE + '05 Chính sách › 1.3 Tắt 2G và 900 MHz', PS, '#vp-m-1-3')]},
    {id: 'sp-vt-13', after: '#sp-vt-11', num: '1.2', role: 'Lịch văn bản & sự kiện',
     q: 'Văn bản và mốc nào đã ban hành hoặc sắp tới?',
     links: [
       lk(SEE + '05 Chính sách › 1.1 Giá tần số 5G, 700 MHz, 900 MHz', PS, '#vp-m-1-1'),
       lk(SEE + '05 Chính sách › 1.2 5G thực tế so với nghĩa vụ', PS, '#vp-m-1-2'),
       lk(SEE + '05 Chính sách › 1.3 Dòng thời gian tắt 2G và đấu giá 900 MHz', PS, '#vp-m-1-3'),
       lk(SEE + '05 Chính sách › 2.1 Luật Viễn thông 2023 và data center', PL, '#vp-m-2-1'),
       lk(SEE + '05 Chính sách › 2.2 Nghị quyết 57 hạ tầng số', PL, '#vp-m-2-2'),
       lk(SEE + '05 Chính sách › 2.3 Starlink thí điểm', PL, '#vp-m-2-3')]}
  ],

  links: [
    // 0.1 → 0.3 / chart: sơ đồ chuỗi trỏ tới phân khúc tương ứng
    {id: 'sp-vt-l01', after: '#mt1-map > section.pp-panel:nth-of-type(1) .pp-main', text: 'Chọn phân khúc để xem chặng đầu tư → phủ sóng → sử dụng → doanh thu ›', href: '#sp-vt-03', target: '#sp-vt-03'},
    // Bức tranh · 01: link đọc-chỉ tới Tài chính ngành / Chu kỳ ngành (nội dung sẵn có, không đổi)
    {id: 'sp-vt-lfin', after: '#mt2-market > .sp-head', text: 'Xem ở Tài chính ngành › Doanh thu, biên và dòng tiền', href: '?fin=fin#mt14'},
    {id: 'sp-vt-lcy', after: '#sp-vt-lfin', text: 'Xem ở Chu kỳ ngành', href: '?cy=all#mt15'}
  ],

  selectors: [
    {id: 'sp-vt-sel', into: '#sp-vt-03 .sp-body', label: 'Phân khúc', param: null, segments: [
      {key: 'mobile', label: 'Di động & 5G', name: 'Di động & 5G', stages: [
        {key: 'net', role: '01 · Đầu tư', label: 'Trạm & độ phủ 5G', q: 'Số trạm 5G và độ phủ theo dân số đang ở đâu so với mục tiêu đã công bố?',
         slots: [lk(SEE + '02 Di động & 5G › 2.1 Trạm 5G: thực hiện và mục tiêu', F, '#mt2-mobile-network'),
                 lk(SEE + '05 Chính sách › 1.2 5G thực tế so với nghĩa vụ', PS, '#vp-m-1-2'),
                 lk(SEE + '05 Chính sách › 1.1 Giá tần số', PS, '#vp-m-1-1')]},
        {key: 'use', role: '02 · Sử dụng', label: 'Thuê bao 5G', q: 'Thuê bao 5G tăng ra sao so với mục tiêu?',
         slots: [lk(SEE + '02 Di động & 5G › 2.2 Thuê bao 5G: thực hiện và mục tiêu', F, '#mt2-mobile-usage'),
                 lk(SEE + '01 Toàn thị trường › 1.2 Thuê bao tăng ròng · 1.3 Mức thâm nhập', M, '#mt2-market-subs')]},
        {key: 'rev', role: '03 · Doanh thu', label: 'Doanh thu ngành', q: 'Doanh thu ngành tăng nhanh hay chậm hơn số thuê bao?',
         slots: [lk(SEE + '01 Toàn thị trường › 1.1 Doanh thu và thuê bao', M, '#mt2-market-size'),
                 lk(SEE + '01 Toàn thị trường › 1.4 Doanh thu và lợi nhuận các tập đoàn viễn thông', M, '#mt2-market-compete')]}]},
      {key: 'fixed', label: 'Internet cố định', name: 'Internet cố định', tickers: [{t: 'FOX'}], stages: [
        {key: 'infra', role: '01 · Hạ tầng', label: 'Hạ tầng & mức phủ', q: 'Bao nhiêu hộ gia đình đang dùng cáp quang?',
         slots: [lk(SEE + '03 Internet cố định › 3.1 Tỷ lệ hộ gia đình sử dụng cáp quang', X, '#mt2-fixed-infra')]},
        {key: 'subs', role: '02 · Sử dụng', label: 'Thuê bao & thâm nhập', q: 'Thuê bao Internet cố định còn tăng nhanh không?',
         slots: [lk(SEE + '03 Internet cố định › 3.2 Thuê bao Internet băng rộng cố định', X, '#mt2-fixed-subs'),
                 lk(SEE + '01 Toàn thị trường › 1.3 Mức thâm nhập dịch vụ', M, '#mt2-market-subs')]},
        {key: 'fox', role: '03 · Doanh nghiệp', label: 'Trường hợp FOX', q: 'FOX tăng trưởng nhanh hay chậm hơn thị trường?',
         slots: [lk(SEE + '03 Internet cố định › 3.3 FOX: doanh thu và so với thị trường', X, '#mt2-fixed-fox')]}]},
      {key: 'tower', label: 'TowerCo & hạ tầng', name: 'TowerCo & hạ tầng', tickers: [{t: 'CTR'}], stages: [
        {key: 'sites', role: '01 · Trạm', label: 'Trạm sở hữu & khách thuê', q: 'CTR tăng trưởng nhờ thêm trạm hay thêm khách thuê trên mỗi trạm?',
         slots: [lk(SEE + '04 TowerCo & hạ tầng › 4.1 CTR: số trạm sở hữu và trạm có từ 2 nhà mạng thuê', T, '#mt2-tower-ctr')]},
        {key: 'rev', role: '02 · Doanh thu', label: 'Doanh thu & biên theo mảng', q: 'Mảng nào tạo doanh thu, biên lợi nhuận ra sao?',
         slots: [lk(SEE + '04 TowerCo & hạ tầng › 4.2 CTR: doanh thu, biên gộp theo mảng và doanh thu hạ tầng cho thuê trên trạm', T, '#mt2-tower-rev')]}]}
    ]}
  ]
};

// Link tới module Chính sách từ tab khác: lượt mở đầu chỉ chuyển tới tab con, nhóm lồng (1. Tần số / 2. Khung pháp lý)
// bị engine chính sách đặt lại. Gọi lại go() khi đã ở đúng tab con (chỉ điều hướng, không đổi dữ liệu).
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.sp-link[data-sp-target^="#vp-m-"]');
  if (!a) return;
  [450, 1100].forEach(ms => setTimeout(() => {
    const t = document.querySelector(a.dataset.spTarget);
    if (t && !t.checkVisibility() && window.SectorPresent) window.SectorPresent.go(a.getAttribute('href'), a.dataset.spTarget);
  }, ms));
});
})();
