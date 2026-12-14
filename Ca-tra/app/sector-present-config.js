/* Cá tra › lớp trình bày dùng chung (sector-present.js). 14/12/2026.
   CHỈ cấu hình trình bày: selector CSS, nhãn, câu hỏi, link. KHÔNG chứa số liệu; ô số chép chữ đang hiển thị từ node có sẵn.
   Route cũ giữ nguyên (?sub=<khóa>#mt1|#mt2). Chart Cá tra là Chart.js thuần (chưa có ChartTypes.model) nên các chặng dùng link, không vẽ lại. */
window.SP_CONFIG = {
  heads: [
    {pane: '#sf-mt1-map', k: '00 · Toàn cảnh ngành',
     q: 'Chuỗi cá tra đi từ giống, thức ăn đến thị trường nhập khẩu ra sao, và doanh nghiệp niêm yết đứng ở khâu nào?'},
    {pane: '#sf-mt1-outlook', k: '01 · Nguồn mới, sự kiện sắp tới',
     q: 'Biến số và mốc nào cần theo dõi ở các kỳ tới?'},
    {pane: '#sf-mt2-world', k: '01 · Cầu nhập khẩu và cá thịt trắng cạnh tranh',
     q: 'Mỹ, EU và Trung Quốc đang nhập bao nhiêu phi lê cá, ở mức giá nào so với các loài cá thịt trắng khác?',
     back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-export', k: '02 · Kết quả xuất khẩu của Việt Nam',
     q: 'Việt Nam xuất khẩu cá tra bao nhiêu, sang thị trường nào, ở mức giá nào và do doanh nghiệp nào?',
     back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-gmi', k: '03 · Từng thị trường nhập khẩu',
     q: 'Từng thị trường nhập khẩu đang thay đổi thế nào về kim ngạch, sản lượng và đơn giá cá tra Việt Nam?',
     back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-chain', k: '04 · Chuỗi sản xuất trong nước',
     q: 'Giá cá giống, thức ăn và cá nguyên liệu đang ở đâu so với cùng kỳ và so với giá phi lê?',
     back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-policy', k: '05 · Thuế và pháp lý thị trường nhập khẩu',
     q: 'Mỗi cơ chế thuế và pháp lý đang ở trạng thái nào, áp lên đối tượng nào?',
     back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}}
  ],

  // Nhãn nhóm chỉ báo (Triển vọng). Các nhóm của Bức tranh ngành (h3.pp-grp) đã có sẵn, giữ nguyên.
  groups: [
    {before: '#pg-q-511', label: 'Định giá'},
    {before: '#pg-q-512', label: 'Nhu cầu'},
    {before: '#pg-q-513', label: 'Hiệu quả'}
  ],

  sections: [
    // 0.2 · các chặng của chuỗi (khớp 4 khâu của sơ đồ 0.1) → chart thật ở Bức tranh ngành. Đứng ngay sau 0.1; hai donut cơ cấu (id cũ pg-q-501/502) đổi nhãn thành 0.3/0.4 ở cuối file.
    {id: 'sp-ct-04', before: '#pg-q-501', num: '0.2', role: 'Từng chặng của chuỗi',
     q: 'Mỗi khâu của chuỗi cá tra được theo dõi bằng chart nào?'},
    // 1.4 · mốc chính sách đã có ở Bức tranh ngành › 05 (chỉ link, không nhân bản)
    {id: 'sp-ct-14', after: '#pg-q-513', num: '1.4', role: 'Lịch rà soát và mốc chính sách',
     q: 'Kỳ rà soát và mốc chính sách nào đang chờ kết luận hoặc đang hiệu lực?',
     links: [
       {href: '?sub=policy&pol=por#mt2', target: '#pg-q-por-gantt', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Lịch rà soát POR'},
       {href: '?sub=policy&pol=por#mt2', target: '#pg-q-por-time', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Thời gian từ hết kỳ POR đến kết luận cuối'},
       {href: '?sub=policy&pol=ad#mt2', target: '#pg-q-ad-now', text: 'Xem ở Bức tranh ngành › 05 Chính sách › CBPG kết luận cuối và sơ bộ POR22'},
       {href: '?sub=policy&pol=iuu#mt2', target: '#pg-q-iuu', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Thẻ vàng IUU'},
       {href: '?sub=policy&pol=mmpa#mt2', target: '#pg-q-mmpa', text: 'Xem ở Bức tranh ngành › 05 Chính sách › MMPA'},
       {href: '?sub=policy&pol=docs#mt2', target: '#pg-q-docs', text: 'Xem ở Bức tranh ngành › 05 Chính sách › Văn bản 12 tháng gần nhất'}
     ]}
  ],

  selectors: [
    {id: 'sp-ct-04-sel', into: '#sp-ct-04 .sp-body', label: 'Cá tra', param: null, segments: [
      {key: 'pang', label: 'Cá tra', name: 'Cá tra', note: 'Thức ăn và giống → vùng nuôi → chế biến phi lê → thị trường xuất khẩu',
       stages: [
         {key: 'in', role: '01 · Đầu vào', label: 'Giống, thức ăn', q: 'Giá giống và nguyên liệu thức ăn đang ở đâu so với cùng kỳ?',
          kpis: [
            {k: 'Cá tra giống, 30–35 con/kg', from: '#pg-q-502 .ps-kpi > div:nth-child(1) b', perFrom: '#pg-q-502 .ps-kpi .ps-kp', href: '?sub=chain#mt2', target: '#pg-q-301', goText: 'Xem chart giá cá giống'},
            {k: 'Thức ăn', from: '#pg-q-502 .ps-badge + .ps-cr b', perFrom: '#pg-q-502 .ps-badge', go: '#pg-q-502'}
          ],
          slots: [
            {href: '?sub=chain#mt2', target: '#pg-q-301', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Giá cá tra giống'},
            {href: '?sub=chain#mt2', target: '#pg-q-302', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Giá bã đậu nành và ngô CBOT'},
            {href: '?sub=chain#mt2', target: '#pg-q-303', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Giá bột cá thế giới'}]},
         {key: 'farm', role: '02 · Nuôi trồng', label: 'Nuôi, cá nguyên liệu', q: 'Sản lượng nuôi và giá cá nguyên liệu đang thay đổi ra sao?',
          kpis: [
            {k: 'Cá tra nguyên liệu, 0,7–1 kg/con', from: '#pg-q-502 .ps-kpi > div:nth-child(2) b', perFrom: '#pg-q-502 .ps-kpi .ps-kp', href: '?sub=chain#mt2', target: '#pg-q-312', goText: 'Xem chart giá cá nguyên liệu'}
          ],
          slots: [
            {href: '?sub=chain#mt2', target: '#pg-q-311', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Sản lượng cá tra lũy kế từ đầu năm'},
            {href: '?sub=chain#mt2', target: '#pg-q-312', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Giá cá tra nguyên liệu'},
            {href: '?sub=chain#mt2', target: '#pg-q-304', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Cơ cấu chi phí nuôi và thức ăn'}]},
         {key: 'proc', role: '03 · Chế biến', label: 'Phi lê, sản phẩm gia tăng', q: 'Giá bán phi lê và biên gộp doanh nghiệp đi cùng giá cá nguyên liệu và chi phí thức ăn như thế nào?',
          slots: [
            {href: '?sub=chain#mt2', target: '#pg-q-321', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Giá phi lê vào Mỹ và giá cá nguyên liệu'},
            {href: '?sub=chain#mt2', target: '#pg-q-322', text: 'Xem ở Bức tranh ngành › 04 Chuỗi cá tra › Giá cá nguyên liệu so với giá nguyên liệu thức ăn'},
            {href: '?sub=outlook#mt1', target: '#pg-q-513', text: 'Xem ở mục 1.3 › Biên gộp doanh nghiệp cá tra và giá cá nguyên liệu theo quý'}]},
         {key: 'mkt', role: '04 · Thị trường', label: 'Xuất khẩu', q: 'Thị trường nào đang mua cá tra Việt Nam, ở mức giá nào và do doanh nghiệp nào xuất khẩu?',
          slots: [
            {href: '?sub=export#mt2', target: '#pg-q-exp-month', text: 'Xem ở Bức tranh ngành › 02 Xuất khẩu Việt Nam › Kim ngạch theo tháng'},
            {href: '?sub=export#mt2', target: '#pg-q-exp-market', text: 'Xem ở Bức tranh ngành › 02 Xuất khẩu Việt Nam › Thị trường kéo tăng trưởng'},
            {href: '?sub=export#mt2', target: '#pg-q-exp-product', text: 'Xem ở Bức tranh ngành › 02 Xuất khẩu Việt Nam › Sản phẩm và giá'},
            {href: '?sub=export#mt2', target: '#pg-q-exp-firm', text: 'Xem ở Bức tranh ngành › 02 Xuất khẩu Việt Nam › Thị phần doanh nghiệp'},
            {href: '?sub=world#mt2', target: '#pg-q-world-us', text: 'Xem ở Bức tranh ngành › 01 Thị trường thế giới › Mỹ nhập khẩu phi lê cá tra'},
            {href: '?sub=gmi#mt2', target: '#sf-q-gmi', text: 'Xem ở Bức tranh ngành › 03 Thị trường xuất khẩu'}]}
       ]}
    ]}
  ],

  // Bức tranh ngành: nối pane đầu (thị trường thế giới) với các chỉ báo Việt Nam đã có; nối 02 với drill-down 03.
  links: [
    {id: 'sp-ct-l-world', after: '#pg-q-world-cn', href: '?sub=export#mt2', target: '#pg-q-exp-month', text: 'Xem ở Bức tranh ngành › 02 Xuất khẩu Việt Nam › Kim ngạch xuất khẩu cá tra theo tháng'},
    {id: 'sp-ct-l-exp', after: '#pg-q-exp-firm', href: '?sub=gmi#mt2', target: '#sf-q-gmi', text: 'Xem ở Bức tranh ngành › 03 Thị trường xuất khẩu › từng thị trường nhập khẩu'}
  ]
};

/* Thứ tự mục 0.x theo blueprint: 0.1 sơ đồ → 0.2 chuỗi chặng → 0.3 cơ cấu thị trường xuất khẩu → 0.4 cơ cấu giá thành nuôi.
   Chỉ đổi chữ nhãn số của hai thẻ donut (engine đánh số theo thứ tự dựng); node, id, chart, dữ liệu giữ nguyên. */
(() => {
  const NUM = {'pg-q-501': '0.3', 'pg-q-502': '0.4'};
  let busy = false;
  const fix = () => {
    if (busy) return; busy = true;
    Object.keys(NUM).forEach(id => {
      const n = document.querySelector('#' + id + ' > .pp-ph > .pp-num');
      if (n && n.textContent !== NUM[id]) n.textContent = NUM[id];
    });
    busy = false;
  };
  const start = () => {
    fix();
    const root = document.getElementById('sf-mt1-map') || document.body;
    new MutationObserver(fix).observe(root, {childList: true, subtree: true});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
