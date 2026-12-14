/* Cấu hình lớp trình bày Cao su (14/12/2026). Chỉ chứa selector, nhãn và câu hỏi trung tính; KHÔNG chứa số liệu.
   Số ở ô tham chiếu được chép lúc chạy từ ô số có sẵn ở Bức tranh ngành. */
window.SP_CONFIG = {
  heads: [
    {pane: '#cs-pp-all', k: '01 · Toàn ngành', q: 'Giá, xuất khẩu, cầu và nguồn cung cao su đã có những chart nào trên trang?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-ov-map', k: '00 · Toàn cảnh ngành', q: 'Giá trị của ngành cao su nằm ở mắt xích nào của chuỗi?'},
    {pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Những biến nào cần theo dõi cho các quý tới?'},
    {pane: '#cs-pp-price', k: '02 · Định giá', q: 'Giá cao su đang ở đâu so với lịch sử và giữa các thị trường?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-export', k: '03 · Đầu ra', q: 'Việt Nam xuất bao nhiêu cao su, ở mức đơn giá nào?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-demand', k: '04 · Nhu cầu', q: 'Cầu cao su từ Trung Quốc đang đi theo hướng nào?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-supply', k: '05 · Nguồn cung', q: 'Nguồn cung và tồn kho cao su thế giới đang ở đâu?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-policy', k: '06 · Chính sách', q: 'Chính sách đất cao su và EUDR đi vào ngành qua những kênh nào?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}}
  ],

  sections: [
    {id: 'sp-cs-02', after: '#cs-ov-map section[data-chain="0.1"]', num: '0.2', role: 'Chuỗi mủ, chế biến và đất',
     q: 'Mỗi chặng của chuỗi cao su được đọc bằng những chart nào đã có trên trang?'},
    {id: 'sp-cs-a1', into: '#cs-pp-all', num: '1.1', role: 'Định giá', q: 'Giá cao su đang ở đâu so với lịch sử và giữa các thị trường?', links: [
      {href: '?sub=price#mt2', target: '#cs-10-host', text: 'Xem ở Bức tranh ngành › 02 Giá cao su › TSR 20 và RSS 3 (bình quân tháng)'},
      {href: '?sub=price#mt2', target: '#cs-13-host', text: 'Xem ở Bức tranh ngành › 02 Giá cao su › Giá cao su khu vực theo ngày (gồm SVR 10)'},
      {href: '?sub=price#mt2', target: '#cs-16-host', text: 'Xem ở Bức tranh ngành › 02 Giá cao su › SHFE RU, INE NR so với SVR 10 và TSR 20'}]},
    {id: 'sp-cs-a2', after: '#sp-cs-a1', num: '1.2', role: 'Đầu ra', q: 'Việt Nam xuất bao nhiêu cao su, ở mức đơn giá nào?', links: [
      {href: '?sub=export#mt2', target: '#cs-20-host', text: 'Xem ở Bức tranh ngành › 03 Xuất khẩu Việt Nam › Lượng xuất khẩu cao su'},
      {href: '?sub=export#mt2', target: '#cs-26-host', text: 'Xem ở Bức tranh ngành › 03 Xuất khẩu Việt Nam › Đơn giá xuất khẩu so với SVR 10 và TSR 20'}]},
    {id: 'sp-cs-a3', after: '#sp-cs-a2', num: '1.3', role: 'Nhu cầu', q: 'Cầu cao su từ Trung Quốc đang đi theo hướng nào?', links: [
      {href: '?sub=demand#mt2', target: '#cs-33-host', text: 'Xem ở Bức tranh ngành › 04 Cầu Trung Quốc › Trung Quốc nhập khẩu cao su tự nhiên & tổng hợp'},
      {href: '?sub=demand#mt2', target: '#cs-30-host', text: 'Xem ở Bức tranh ngành › 04 Cầu Trung Quốc › Sản lượng lốp ô tô Trung Quốc'}]},
    {id: 'sp-cs-a4', after: '#sp-cs-a3', num: '1.4', role: 'Nguồn cung', q: 'Nguồn cung và tồn kho cao su thế giới đang ở đâu?', links: [
      {href: '?sub=supply#mt2', target: '#cs-43-host', text: 'Xem ở Bức tranh ngành › 05 Cung & tồn kho › Cung cầu cao su tự nhiên thế giới'},
      {href: '?sub=supply#mt2', target: '#cs-40-host', text: 'Xem ở Bức tranh ngành › 05 Cung & tồn kho › Tồn kho cao su trên sàn Trung Quốc'}]}
  ],

  /* 0.2: chỉ trỏ tới chart có tiêu đề thuộc đúng chặng; không có quan hệ nào mới. */
  selectors: [{id: 'sp-cs-sel', into: '#sp-cs-02 .sp-body', label: 'Chuỗi', param: null, segments: [
    {key: 'mu', label: 'Chuỗi mủ', name: 'Chuỗi mủ', stages: [
      {key: 'supply', role: '01 · Nguồn cung', label: 'Vườn cây và sản lượng', q: 'Sản lượng, diện tích và năng suất vườn cây các nước đang ở đâu?', slots: [
        {href: '?sub=supply#mt2', target: '#cs-44-host', text: 'Xem ở Bức tranh ngành › 05 Cung & tồn kho › Sản lượng, diện tích thu hoạch, năng suất theo nước'},
        {href: '?sub=supply#mt2', target: '#cs-43-host', text: 'Xem ở Bức tranh ngành › 05 Cung & tồn kho › Cung cầu cao su tự nhiên thế giới'}]},
      {key: 'tap', role: '02 · Khai thác và chế biến', label: 'Khai thác, thu mua, chế biến', q: 'Doanh nghiệp khai thác và chế biến bao nhiêu mủ mỗi tháng?', slots: [
        {href: '?sub=listed#mt14', target: '#cs-50-host', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết › DPR: khai thác, thu mua và tiêu thụ theo tháng'},
        {href: '?sub=listed#mt14', target: '#cs-54-host', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết › Sản lượng và năng suất theo năm'}]},
      {key: 'price', role: '03 · Giá và xuất khẩu', label: 'Giá và xuất khẩu', q: 'Giá cao su và lượng xuất khẩu đang đi thế nào?', slots: [
        {href: '?sub=price#mt2', target: '#cs-10-host', text: 'Xem ở Bức tranh ngành › 02 Giá cao su › TSR 20 và RSS 3 (bình quân tháng)'},
        {href: '?sub=export#mt2', target: '#cs-20-host', text: 'Xem ở Bức tranh ngành › 03 Xuất khẩu Việt Nam › Lượng xuất khẩu cao su'}]}]},
    {key: 'che', label: 'Chế biến và tiêu thụ', name: 'Chế biến và tiêu thụ', stages: [
      {key: 'proc', role: '01 · Chế biến', label: 'Giá bán của doanh nghiệp chế biến', q: 'Giá bán mủ của doanh nghiệp có đi cùng giá SVR 10 không?', slots: [
        {href: '?sub=listed#mt14', target: '#cs-51-host', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết › DPR giá bán xuất khẩu so với SVR 10 Việt Nam'}]},
      {key: 'exp', role: '02 · Xuất khẩu', label: 'Xuất khẩu Việt Nam', q: 'Việt Nam xuất bao nhiêu cao su, ở mức đơn giá nào?', slots: [
        {href: '?sub=export#mt2', target: '#cs-20-host', text: 'Xem ở Bức tranh ngành › 03 Xuất khẩu Việt Nam › Lượng xuất khẩu cao su'},
        {href: '?sub=export#mt2', target: '#cs-26-host', text: 'Xem ở Bức tranh ngành › 03 Xuất khẩu Việt Nam › Đơn giá xuất khẩu so với SVR 10 và TSR 20'}]},
      {key: 'use', role: '03 · Tiêu thụ cuối', label: 'Cầu Trung Quốc: nhập khẩu, lốp, xe', q: 'Trung Quốc nhập cao su và sản xuất lốp nhiều hay ít hơn năm trước?', slots: [
        {href: '?sub=demand#mt2', target: '#cs-33-host', text: 'Xem ở Bức tranh ngành › 04 Cầu Trung Quốc › Trung Quốc nhập khẩu cao su tự nhiên & tổng hợp'},
        {href: '?sub=demand#mt2', target: '#cs-30-host', text: 'Xem ở Bức tranh ngành › 04 Cầu Trung Quốc › Sản lượng lốp ô tô Trung Quốc'},
        {href: '?sub=demand#mt2', target: '#cs-31-host', text: 'Xem ở Bức tranh ngành › 04 Cầu Trung Quốc › Xuất khẩu lốp mới Trung Quốc'}]}]},
    {key: 'dat', label: 'Giá trị tài sản đất', name: 'Giá trị tài sản đất', stages: [
      {key: 'pol', role: '01 · Chính sách đất', label: 'Đất chuyển đổi, KCN', q: 'Chính sách đất cao su và khu công nghiệp gồm những nội dung nào?', slots: [
        {href: '?sub=policy#mt2', target: '#sp-pane-land', text: 'Xem ở Bức tranh ngành › 06 Chính sách · Đất chuyển đổi, KCN'}]},
      {key: 'pl', role: '02 · Ghi nhận trong BCTC', label: 'Thanh lý vườn cây, đền bù đất, KCN', q: 'Thanh lý vườn cây, đền bù đất và KCN đóng góp bao nhiêu mỗi năm?', slots: [
        {href: '?sub=listed#mt14', target: '#cs-57-host', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết › Thu nhập thanh lý vườn cây, đền bù đất, KCN'},
        {href: '?sub=listed#mt14', target: '#cs-56-host', text: 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết › Cấu phần lợi nhuận trước thuế theo năm'}]}]}
  ]}],

  /* "Hàm ý" ở ba biến Triển vọng (outlook-config.js, chốt 30/11/2026): giữ nguyên văn, đóng khung nhận định lưu trữ. */
  archives: [1, 2, 3].map(i => ({wrap: [`#mt1-ov-outlook .ov-ol:nth-child(${i}) p:not(.ov-ol-num):not(.ov-ol-next)`], date: '30/11/2026', source: 'Hàm ý · outlook-config.js', open: true})),

  kpis: [
    {id: 'sp-cs-11k', into: '#mt1-ov-outlook .ov-ol-wrap', items: [
      {k: 'Giá SVR 10 Việt Nam', from: '#cs-pp-price .pp-kpis > .kpi:nth-child(1) .value',
       perFrom: '#cs-pp-price .pp-kpis > .kpi:nth-child(1) .label', href: '?sub=price#mt2', target: '#cs-13-host'},
      {k: 'Giá TSR 20 thế giới', from: '#cs-pp-price .pp-kpis > .kpi:nth-child(3) .value',
       perFrom: '#cs-pp-price .pp-kpis > .kpi:nth-child(3) .label', href: '?sub=price#mt2', target: '#cs-10-host'},
      {k: 'Giá SHFE RU', from: '#cs-pp-price .pp-kpis > .kpi:nth-child(4) .value',
       perFrom: '#cs-pp-price .pp-kpis > .kpi:nth-child(4) .label', href: '?sub=price#mt2', target: '#cs-16-host'}
    ]}
  ],

  links: [
    {id: 'sp-cs-l01a', after: '#cs-ov-map .value-chain-card', href: '?sub=export#mt2', target: '#cs-20-host', text: 'Xem ở Bức tranh ngành › 03 Xuất khẩu Việt Nam'},
    {id: 'sp-cs-l01b', after: '#sp-cs-l01a', href: '?sub=price#mt2', target: '#cs-10-host', text: 'Xem ở Bức tranh ngành › 02 Giá cao su'},
    {id: 'sp-cs-l01c', after: '#sp-cs-l01b', href: '?sub=demand#mt2', target: '#cs-33-host', text: 'Xem ở Bức tranh ngành › 04 Cầu Trung Quốc'},
    {id: 'sp-cs-l02', after: '#cs-ov-map .rc-land', href: '?sub=policy#mt2', target: '#sp-pane-land', text: 'Xem ở Bức tranh ngành › 06 Chính sách · Đất chuyển đổi, KCN'},
    {id: 'sp-cs-l03a', after: '#cs-ov-map .rc-mkt', href: '?sub=price#mt2', target: '#cs-16-host', text: 'Xem ở Bức tranh ngành › 02 Giá cao su · sàn tương lai'},
    {id: 'sp-cs-l03b', after: '#sp-cs-l03a', href: '?sub=supply#mt2', target: '#cs-43-host', text: 'Xem ở Bức tranh ngành › 05 Cung & tồn kho'},
    {id: 'sp-cs-l04', after: '#cs-ov-map .rm-mapcard', href: '?sub=supply#mt2', target: '#cs-44-host', text: 'Xem ở Bức tranh ngành › 05 Cung & tồn kho · sản lượng, diện tích, năng suất các nước'}
  ]
};
