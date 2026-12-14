/* Cấu hình lớp trình bày Cao su (14/12/2026). Chỉ chứa selector, nhãn và câu hỏi trung tính; KHÔNG chứa số liệu.
   Số ở ô tham chiếu được chép lúc chạy từ ô số có sẵn ở Bức tranh ngành. */
window.SP_CONFIG = {
  heads: [
    {pane: '#cs-ov-map', k: '00 · Toàn cảnh ngành', q: 'Giá trị của ngành cao su nằm ở mắt xích nào của chuỗi?'},
    {pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Những biến nào cần theo dõi cho các quý tới?'},
    {pane: '#cs-pp-price', k: '01 · Định giá', q: 'Giá cao su đang ở đâu so với lịch sử và giữa các thị trường?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-export', k: '02 · Đầu ra', q: 'Việt Nam xuất bao nhiêu cao su, ở mức đơn giá nào?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-demand', k: '03 · Nhu cầu', q: 'Cầu cao su từ Trung Quốc đang đi theo hướng nào?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-supply', k: '04 · Nguồn cung', q: 'Nguồn cung và tồn kho cao su thế giới đang ở đâu?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#cs-pp-policy', k: '05 · Chính sách', q: 'Chính sách đất cao su và EUDR đi vào ngành qua những kênh nào?',
     back: {href: '?ov=map#mt1', text: 'Bản đồ ngành'}}
  ],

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
    {id: 'sp-cs-l01a', after: '#cs-ov-map > .ov-sec:nth-of-type(1) .value-chain-card', href: '?sub=export#mt2', target: '#cs-20-host', text: 'Xem ở Bức tranh ngành › 02 Xuất khẩu Việt Nam'},
    {id: 'sp-cs-l01b', after: '#sp-cs-l01a', href: '?sub=price#mt2', target: '#cs-10-host', text: 'Xem ở Bức tranh ngành › 01 Giá cao su'},
    {id: 'sp-cs-l01c', after: '#sp-cs-l01b', href: '?sub=demand#mt2', target: '#cs-33-host', text: 'Xem ở Bức tranh ngành › 03 Cầu Trung Quốc'},
    {id: 'sp-cs-l02', after: '#cs-ov-map > .ov-sec:nth-of-type(2) .rc-land', href: '?sub=policy#mt2', target: '#sp-pane-land', text: 'Xem ở Bức tranh ngành › 05 Chính sách · Đất chuyển đổi, KCN'},
    {id: 'sp-cs-l03a', after: '#cs-ov-map > .ov-sec:nth-of-type(3) .rc-mkt', href: '?sub=price#mt2', target: '#cs-16-host', text: 'Xem ở Bức tranh ngành › 01 Giá cao su · sàn tương lai'},
    {id: 'sp-cs-l03b', after: '#sp-cs-l03a', href: '?sub=supply#mt2', target: '#cs-43-host', text: 'Xem ở Bức tranh ngành › 04 Cung & tồn kho'},
    {id: 'sp-cs-l04', after: '#cs-ov-map > .ov-sec:nth-of-type(4) .rm-mapcard', href: '?sub=supply#mt2', target: '#cs-44-host', text: 'Xem ở Bức tranh ngành › 04 Cung & tồn kho · sản lượng, diện tích, năng suất các nước'}
  ]
};
