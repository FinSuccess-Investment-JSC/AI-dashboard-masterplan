/* Hàng không · lớp trình bày dùng chung (sector-present.js), Phase C 14/12/2026.
   CHỈ trình bày: nhãn, câu hỏi trung tính, vị trí, link và selector trỏ tới chart/ô số ĐÃ CÓ trên trang.
   Không chứa số liệu. Ô số chỉ chép chữ từ node gốc (from/perFrom). Không thêm nhận định, điểm số, chỉ tiêu dẫn xuất. */
(() => {
const D = '?sub=demand#mt2', S = '?sub=supply#mt2', C = '?sub=cost#mt2', A = '?sub=airport#mt2', G = '?sub=cargo#mt2', P = '?sub=policy#mt2';
const BACK = {href: '?sub=map#mt1', text: 'Bản đồ ngành'};
const kv = id => '.kpi:has(#' + id + ') .value', ks = id => '.kpi:has(#' + id + ') .sub';
const K = (k, id, href, target) => ({k, from: kv(id), perFrom: ks(id), href, target});
const tw = (twin, where, href, target) => ({twin, where, href, target});
const lk = (text, href, target) => ({text, href, target});
const FIN = lk('Xem ở Tài chính ngành › Doanh thu, biên và dòng tiền', '?sub=sector#mt14', '#rf-mt14-sector');

window.SP_CONFIG = {
  heads: [
    {pane: '#rf-mt1-map', k: '00 · Toàn cảnh ngành', q: 'Doanh thu của một chuyến bay đi qua những mắt xích nào?'},
    {pane: '#mt1-ov-outlook', k: '01 · Triển vọng', q: 'Cần theo dõi biến nào, và có mốc nào ở phía trước?'},
    {pane: '#rf-mt2-demand', k: '01 · Nhu cầu vận tải', q: 'Khách vận chuyển, lượt khách qua cảng và khách quốc tế đến khác nhau thế nào?', back: BACK},
    {pane: '#rf-mt2-supply', k: '02 · Cung ghế, đội bay & cạnh tranh', q: 'Đội tàu bay, chuyến bay và khách-km thay đổi ra sao giữa các hãng?', back: BACK},
    {pane: '#rf-mt2-cost', k: '03 · Nhiên liệu & tỷ giá', q: 'Nhiên liệu bay và tỷ giá USD/VND đi cùng biên và nợ vay của hãng bay ra sao?', back: BACK},
    {pane: '#rf-mt2-airport', k: '04 · Sân bay, công suất & capex ACV', q: 'Vốn đầu tư, mạng cảng và lưu lượng qua ACV đang ở đâu?', back: BACK},
    {pane: '#rf-mt2-cargo', k: '05 · Hàng hóa & dịch vụ sân bay', q: 'Hàng hóa và dịch vụ sân bay tạo doanh thu cho doanh nghiệp nào?', back: BACK},
    {pane: '#rf-mt2-policy', k: '06 · Chính sách', q: 'Chính sách nào đổi chi phí, sản lượng và doanh thu của hãng bay và cảng?', back: BACK}
  ],

  sections: [
    // 0.2: ma trận 7 mô hình kiếm tiền (đang nằm ở tab này) được DỜI vào mục, selector dựng phía trên
    {id: 'sp-hk-02', after: '#rf-q-map', num: '0.2', role: 'Chuỗi giá trị theo mô hình', q: 'Mỗi mô hình kinh doanh kiếm tiền từ đâu, theo dõi bằng chart nào?', move: ['#ov-merge-model']},
    {id: 'sp-hk-03', after: '#sp-hk-02', num: '0.3', role: 'Năng lực & kết quả', q: 'Nguồn cung và kết quả khai thác đang ở đâu?'},
    {id: 'sp-hk-04', after: '#sp-hk-03', num: '0.4', role: 'Mạng lưới sân bay', q: 'Các cảng hàng không nằm ở đâu và ai khai thác?',
     links: [lk('Xem ở Bức tranh ngành › 04 Sân bay · 4.3 Bản đồ cảng hàng không', A, '#rf-q-airmap')]},
    // Triển vọng
    {id: 'sp-hk-12', after: '#mt1-ov-outlook .ov-ol-wrap', num: '1.2', role: 'Phía trước', q: 'Dự án và công suất nào đang ở phía trước?',
     links: [lk('Xem ở Bức tranh ngành › 4.1 Long Thành', A, '#rf-q-lt'), lk('Xem ở Bức tranh ngành › 4.2 Chi đầu tư ACV', A, '#rf-q-capex'), lk('Xem ở Bức tranh ngành › 2.1 Đội tàu bay', S, '#rf-q-fleet')]},
    {id: 'sp-hk-13', after: '#sp-hk-12', num: '1.3', role: 'Lịch văn bản & sự kiện', q: 'Văn bản và sự kiện nào đã ban hành hoặc sắp tới?',
     links: [lk('Chính sách › 1. Nhiên liệu & thuế', P, '#sp-pane-fuel'), lk('Chính sách › 2. Sân bay Long Thành', P, '#sp-pane-airport'), lk('Chính sách › 3. Giá vé & khách quốc tế', P, '#sp-pane-demand')]}
  ],

  links: [
    {id: 'sp-hk-l02', after: '#rf-q-map .pp-main', text: 'Xem chuỗi giá trị theo mô hình kinh doanh ›', href: '#sp-hk-02', target: '#sp-hk-02'}
  ],

  kpis: [
    // 1.1 · biến cần theo dõi → chart nguồn (chữ chép từ ô số của trang)
    {id: 'sp-hk-11k', into: '#mt1-ov-outlook .ov-ol-wrap', items: [
      K('Khách hãng Việt vận chuyển (lũy kế)', 'spk-carried', D, '#rf-q-carried'),
      K('Khách quốc tế đến bằng đường không', 'spk-visair', D, '#rf-q-vis'),
      K('Lượt khách qua cảng ACV (lũy kế)', 'spk-acv', A, '#rf-q-acv'),
      K('Jet fuel bình quân toàn cầu (IATA)', 'spk-iata', C, '#rf-q-fuel'),
      K('Jet fuel giao ngay (EIA)', 'spk-fuel', C, '#rf-q-fuel'),
      K('Tỷ giá trung tâm USD/VND', 'spk-fx', C, '#rf-q-fuel'),
      K('Tàu bay đăng ký quốc tịch Việt Nam', 'spk-fleet', S, '#rf-q-fleet'),
      K('Lịch bay quốc tế theo mùa', 'spk-sched', S, '#rf-mt2-supply')]},
    {id: 'sp-hk-12k', into: '#sp-hk-12 .sp-body', items: [
      K('Long Thành · dự án thành phần 3', 'spk-lt', A, '#rf-q-lt'),
      K('Tàu bay đăng ký quốc tịch Việt Nam', 'spk-fleet', S, '#rf-q-fleet')]}
  ],

  selectors: [
    {id: 'sp-hk-sel02', prepend: '#sp-hk-02 .sp-body', label: 'Mô hình kinh doanh', param: null, segments: [
      {key: 'hvn', label: 'Hãng bay truyền thống', name: 'Hãng bay truyền thống', tickers: [{t: 'HVN'}], stages: [
        {key: 'demand', role: '01 · Nhu cầu', label: 'Khách vận chuyển', q: 'Tăng trưởng khách đến từ nội địa hay quốc tế?',
         kpis: [K('Tổng khách vận chuyển', 'spk-dem-total', D, '#rf-q-carried')],
         slots: [tw('hkD1', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-carried'), tw('hkD2', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-carried')]},
        {key: 'supply', role: '02 · Khai thác', label: 'Khách-km, đội tàu bay', q: 'Khách-km có tăng nhanh hơn số khách?',
         kpis: [K('Luân chuyển hành khách (RPK)', 'spk-rpk', S, '#rf-q-rpk')],
         slots: [tw('hkRpk', 'Bức tranh ngành › 02 Cung ghế, đội bay & cạnh tranh', S, '#rf-q-rpk'), lk('Xem ở Bức tranh ngành › 2.1 Đội tàu bay', S, '#rf-q-fleet')]},
        {key: 'cost', role: '03 · Đầu vào', label: 'Nhiên liệu, tỷ giá', q: 'Giá nhiên liệu bay và tỷ giá đang ở đâu?',
         kpis: [K('Jet fuel giao ngay (EIA)', 'spk-fuel', C, '#rf-q-fuel'), K('Tỷ giá trung tâm USD/VND', 'spk-fx', C, '#rf-q-fuel')],
         slots: [tw('hkFuel', 'Bức tranh ngành › 03 Nhiên liệu & tỷ giá', C, '#rf-q-fuel'), tw('hkFx', 'Bức tranh ngành › 03 Nhiên liệu & tỷ giá', C, '#rf-q-fuel')]},
        {key: 'fin', role: '04 · Hiệu quả', label: 'Doanh thu, biên', q: 'Doanh thu, biên và nợ vay của hãng bay đang ở đâu?', slots: [FIN, lk('Xem ở Bức tranh ngành › 3. Biên, nợ vay và mô hình kiếm tiền', C, '#rf-mt2-cost')]}]},
      {key: 'vjc', label: 'Hãng bay chi phí thấp', name: 'Hãng bay chi phí thấp', tickers: [{t: 'VJC'}], stages: [
        {key: 'fleet', role: '01 · Nguồn cung', label: 'Đội tàu bay', q: 'Đội tàu bay đang tăng hay giảm?',
         kpis: [K('Tàu bay đăng ký quốc tịch Việt Nam', 'spk-fleet', S, '#rf-q-fleet')], slots: [lk('Xem ở Bức tranh ngành › 2.1 Đội tàu bay', S, '#rf-q-fleet')]},
        {key: 'share', role: '02 · Cạnh tranh', label: 'Thị phần nội địa', q: 'Thị phần nội địa dịch chuyển về hãng nào?',
         slots: [tw('hkShare', 'Bức tranh ngành › 02 Cung ghế, đội bay & cạnh tranh', S, '#rf-q-domshare')]},
        {key: 'cost', role: '03 · Đầu vào', label: 'Nhiên liệu, tỷ giá', q: 'Giá nhiên liệu bay và tỷ giá đang ở đâu?',
         slots: [tw('hkFuel', 'Bức tranh ngành › 03 Nhiên liệu & tỷ giá', C, '#rf-q-fuel'), tw('hkFx', 'Bức tranh ngành › 03 Nhiên liệu & tỷ giá', C, '#rf-q-fuel')]},
        {key: 'fin', role: '04 · Hiệu quả', label: 'Doanh thu, biên', q: 'Doanh thu, biên và nợ vay của hãng bay đang ở đâu?', slots: [FIN]}]},
      {key: 'acv', label: 'Khai thác cảng', name: 'Khai thác cảng', tickers: [{t: 'ACV'}], stages: [
        {key: 'capex', role: '01 · Vốn đầu tư', label: 'Long Thành, capex ACV', q: 'ACV đang chi đầu tư bao nhiêu, dòng tiền có đủ bù?',
         kpis: [K('Long Thành · dự án thành phần 3', 'spk-lt', A, '#rf-q-lt')],
         slots: [tw('hkAcvCapex', 'Bức tranh ngành › 04 Sân bay, công suất & capex ACV', A, '#rf-q-capex'), lk('Xem ở Bức tranh ngành › 4.1 Long Thành', A, '#rf-q-lt')]},
        {key: 'flow', role: '02 · Lưu lượng', label: 'Lượt khách qua cảng', q: 'Lưu lượng qua ACV tăng bao nhiêu, quốc tế hay nội địa?',
         kpis: [K('Lượt khách qua cảng ACV (lũy kế)', 'spk-acv', A, '#rf-q-acv')],
         slots: [tw('hkAcvPax', 'Bức tranh ngành › 04 Sân bay, công suất & capex ACV', A, '#rf-q-acv'), tw('hkD5', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-port')]},
        {key: 'map', role: '03 · Mạng cảng', label: 'Bản đồ cảng', q: 'Các cảng nằm đâu, ai khai thác?', slots: [lk('Xem ở Bức tranh ngành › 4.3 Bản đồ cảng hàng không', A, '#rf-q-airmap')]}]},
      {key: 'sgn', label: 'Phục vụ mặt đất', name: 'Phục vụ mặt đất', tickers: [{t: 'SGN'}], stages: [
        {key: 'traffic', role: '01 · Nhu cầu', label: 'Lượt khách qua cảng', q: 'Lượt khách qua cảng tăng từ phân khúc nào?',
         kpis: [K('Lượt khách qua cảng (lũy kế)', 'spk-apax', A, '#rf-q-port')],
         slots: [tw('hkD5', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-port'), tw('hkD6', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-port')]},
        {key: 'rev', role: '02 · Hiệu quả', label: 'Doanh thu dịch vụ', q: 'Doanh nghiệp dịch vụ sân bay tăng trưởng ra sao?',
         slots: [tw('hkSvcFin', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-svc')]}]},
      {key: 'cargo', label: 'Nhà ga hàng hóa', name: 'Nhà ga hàng hóa', tickers: [{t: 'SCS'}, {t: 'NCT'}], stages: [
        {key: 'in', role: '01 · Đầu vào', label: 'Hàng hóa', q: 'Hàng hóa hàng không tăng ở lớp nào?',
         kpis: [K('Hàng hóa vận chuyển đường hàng không', 'spk-cargo', G, '#rf-q-cargo'), K('Hàng hóa qua cảng hàng không (lũy kế)', 'spk-cargoport', G, '#rf-q-cargo')],
         slots: [tw('hkCargo', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-cargo'), tw('hkAirFreight', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-cargo')]},
        {key: 'proc', role: '02 · Khai thác', label: 'Nhà ga xử lý', q: 'Nhà ga SCSC xử lý bao nhiêu, thu bao nhiêu trên mỗi tấn?',
         kpis: [K('Sản lượng nhà ga hàng hóa SCSC', 'spk-scs', G, '#rf-q-scs')],
         slots: [tw('hkScsTon', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-scs'), tw('hkScsYield', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-scs')]},
        {key: 'rev', role: '03 · Hiệu quả', label: 'Doanh thu dịch vụ', q: 'Doanh nghiệp dịch vụ sân bay tăng trưởng ra sao?',
         slots: [tw('hkSvcFin', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-svc')]}]},
      {key: 'retail', label: 'Dịch vụ thương mại sân bay', name: 'Dịch vụ thương mại sân bay', tickers: [{t: 'SAS'}, {t: 'AST'}], stages: [
        {key: 'traffic', role: '01 · Nhu cầu', label: 'Khách qua cảng', q: 'Lượt khách qua cảng tăng từ phân khúc nào?',
         slots: [tw('hkAcvPax', 'Bức tranh ngành › 04 Sân bay, công suất & capex ACV', A, '#rf-q-acv'), tw('hkD5', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-port')]},
        {key: 'rev', role: '02 · Hiệu quả', label: 'Doanh thu dịch vụ', q: 'Doanh nghiệp dịch vụ sân bay tăng trưởng ra sao?',
         slots: [tw('hkSvcFin', 'Bức tranh ngành › 05 Hàng hóa & dịch vụ sân bay', G, '#rf-q-svc')]}]}
    ]},
    {id: 'sp-hk-sel03', into: '#sp-hk-03 .sp-body', label: 'Năng lực & kết quả', param: null, segments: [
      {key: 'cap', label: 'Năng lực & kết quả', stages: [
        {key: 'fleet', role: '01 · Nguồn cung', label: 'Đội tàu bay', q: 'Đội tàu bay đang tăng hay giảm?',
         kpis: [K('Tàu bay đăng ký quốc tịch Việt Nam', 'spk-fleet', S, '#rf-q-fleet')], slots: [lk('Xem ở Bức tranh ngành › 2.1 Đội tàu bay', S, '#rf-q-fleet')]},
        {key: 'rpk', role: '02 · Kết quả', label: 'Khách-km và số khách', q: 'Khách-km có tăng nhanh hơn số khách?',
         kpis: [K('Luân chuyển hành khách (RPK)', 'spk-rpk', S, '#rf-q-rpk')],
         slots: [tw('hkRpk', 'Bức tranh ngành › 02 Cung ghế, đội bay & cạnh tranh', S, '#rf-q-rpk')]},
        {key: 'share', role: '03 · Cạnh tranh', label: 'Thị phần', q: 'Thị phần dịch chuyển về hãng nào?',
         kpis: [K('Thị phần quốc tế của hãng Việt', 'spk-dem-share', D, '#rf-q-share')],
         slots: [tw('hkShare', 'Bức tranh ngành › 02 Cung ghế, đội bay & cạnh tranh', S, '#rf-q-domshare'), tw('hkD3', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-share')]},
        {key: 'port', role: '04 · Khai thác cảng', label: 'Lượt khách qua cảng', q: 'Lượt khách qua cảng tăng từ phân khúc nào?',
         kpis: [K('Lượt khách qua cảng (lũy kế)', 'spk-apax', D, '#rf-q-port'), K('Lượt khách qua cảng ACV (lũy kế)', 'spk-acv', A, '#rf-q-acv')],
         slots: [tw('hkD5', 'Bức tranh ngành › 01 Nhu cầu vận tải', D, '#rf-q-port'), tw('hkAcvPax', 'Bức tranh ngành › 04 Sân bay, công suất & capex ACV', A, '#rf-q-acv')]}]}]}
  ]
};
})();
