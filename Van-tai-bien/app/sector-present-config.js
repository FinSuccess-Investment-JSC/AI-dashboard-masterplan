/* Vận tải biển · khai báo trình bày cho lớp app/sector-present.js (14/12/2026, refactor trình bày Tổng quan + Bức tranh ngành).
   KHÔNG chứa số liệu. Chỉ gồm: selector CSS trỏ tới node đã có trên trang, nhãn, câu hỏi trung tính, route cũ (?sub=…#mtN).
   Ô số chỉ chép chữ từ ô số có sẵn ở Bức tranh ngành (data-sp-from); chart ở mục 0.2 là bản vẽ lại đúng model đang có (twin), cùng nguồn/kỳ. */
(() => {
'use strict';
const P = k => '#of-mt2-' + k;                                       // pane Bức tranh ngành
const kv = (pane, i) => `${P(pane)} .pp-kpis > .kpi:nth-child(${i}) .value`;
const ks = (pane, i) => `${P(pane)} .pp-kpis > .kpi:nth-child(${i}) .sub`;
// Ô số trỏ chart: nhãn chép đúng nhãn ô số gốc; kỳ/nguồn đọc từ .sub của ô số gốc.
const kpi = (k, pane, i, target, goText) => ({k, from: kv(pane, i), perFrom: ks(pane, i), href: `?sub=${pane}#mt2`, target, goText});
const SUB = {crude: '02 Tàu dầu thô', product: '03 Tàu sản phẩm & hóa chất', bulk: '04 Hàng rời', container: '05 Container', cost: '06 Chi phí & giá tàu', routes: '07 Tuyến & địa chính trị', policy: '08 Chính sách'};
const at = k => 'Bức tranh ngành › ' + SUB[k];
const twin = (id, pane, target) => ({twin: id, where: at(pane), href: `?sub=${pane}#mt2`, target});
const lnk = (pane, target, text) => ({href: `?sub=${pane}#mt2`, target, text: text || ('Xem ở Bức tranh ngành › ' + SUB[pane])});
const costLink = lnk('cost', '#vt-q-shipprice', 'Xem ở Bức tranh ngành › 06 Chi phí & giá tàu (giá tàu, nhiên liệu)');
const TANKER = [{t: 'PVT', href: '#vt-ov-fleet'}, {t: 'PVP', href: '#vt-ov-fleet'}, {t: 'VTO', href: '#vt-ov-fleet'}, {t: 'VIP', href: '#vt-ov-fleet'}, {t: 'GSP', href: '#vt-ov-fleet'}, {t: 'VOS', href: '#vt-ov-fleet'}];
const BULK = [{t: 'PVT', href: '#vt-ov-fleet'}, {t: 'VOS', href: '#vt-ov-fleet'}, {t: 'VNA', href: '#vt-ov-fleet'}];
const CONT = [{t: 'VOS', href: '#vt-ov-fleet'}, {t: 'HAH', href: '#vt-ov-fleet'}];

const head = (pane, k, q) => ({pane, k, q, back: pane.startsWith('#of-mt2-') ? {href: '?sub=map#mt1', text: 'Bản đồ ngành'} : null});

window.SP_CONFIG = {
  heads: [
    head('#of-mt1-map', '00 · Toàn cảnh ngành', 'Ngành vận tải biển tạo doanh thu ở mắt xích nào, theo phân khúc tàu nào?'),
    head('#of-mt1-outlook', '01 · Triển vọng', 'Những biến nào cần theo dõi và nguồn cung tàu mới đang ở mức nào?'),
    head(P('overview'), '01 · Toàn ngành', 'Chỉ báo cước, vận chuyển của đội tàu Việt Nam và giá cước trong nước đang ở đâu?'),
    head(P('crude'), '02 · Phân khúc tàu dầu thô', 'Cước, cung – cầu tàu và giá thuê tàu dầu thô đang ở đâu?'),
    head(P('product'), '03 · Phân khúc tàu sản phẩm & hóa chất', 'Cước, giá tàu và giá thuê tàu sản phẩm, tàu khí LPG, tàu hóa chất đang ở đâu?'),
    head(P('bulk'), '04 · Phân khúc hàng rời', 'Cước BDI, cung – cầu và giá thuê tàu hàng rời đang ở đâu?'),
    head(P('container'), '05 · Phân khúc container', 'Cước FBX, cầu xuất nhập khẩu và cung đội tàu container đang ở đâu?'),
    head(P('cost'), '06 · Chi phí & giá tàu', 'Nhiên liệu và giá tàu đang ở mức nào?'),
    head(P('routes'), '07 · Tuyến & địa chính trị', 'Lượt tàu qua các điểm nghẽn hàng hải đang ở mức nào?'),
    head(P('policy'), '08 · Cơ chế chính sách', 'Quy định khí thải, thương mại và thuế phí nào đang áp dụng, mốc hiệu lực nào sắp tới?'),
  ],

  sections: [
    // Tổng quan › 00: 0.2 selector phân khúc → chặng; thẻ "Mô hình khai thác tàu" (công thức + ma trận bên chịu chi phí) được dời vào đây, giữ nguyên.
    {id: 'sp-vtb-02', after: '#vt-ov-chain', num: '0.2', role: 'Chuỗi giá trị theo phân khúc',
     q: 'Mỗi phân khúc tàu có cước, cung – cầu và giá thuê ở mức nào?', move: ['#vt-ov-models']},
    // Tổng quan › 01
    {id: 'sp-vtb-11', before: '#vt-ov-cycle', num: '1.1', role: 'Các biến cần theo dõi',
     q: 'Cước, lượt tàu qua điểm nghẽn và giá tàu đang ở mức nào?'},
    {id: 'sp-vtb-13', after: '#vt-ov-charter', num: '1.3', role: 'Lịch văn bản',
     q: 'Quy định khí thải, thương mại và ưu đãi thuế, phí nào đã ban hành hoặc sắp hết hạn?',
     links: [
       {href: '?sub=policy#mt2', target: '#vp-m-1-1', text: 'Xem ở Bức tranh ngành › 08 Chính sách › Phí carbon toàn cầu của IMO có thể thu bao nhiêu mỗi tấn CO₂?'},
       {href: '?sub=policy#mt2', target: '#vp-m-1-2', text: 'Xem ở Bức tranh ngành › 08 Chính sách › Tàu ghé cảng EU phải nộp hạn ngạch cho bao nhiêu phần phát thải?'},
       {href: '?sub=policy#mt2', target: '#vp-m-1-3', text: 'Xem ở Bức tranh ngành › 08 Chính sách › Nhiên liệu của tàu ghé EU phải sạch hơn bao nhiêu qua từng mốc?'},
       {href: '?sub=policy#mt2', target: '#vp-m-1-4', text: 'Xem ở Bức tranh ngành › 08 Chính sách › Tàu già của doanh nghiệp niêm yết chịu áp lực xếp hạng CII đến đâu?'},
       {href: '?sub=policy#mt2', target: '#vp-m-2-1', text: 'Xem ở Bức tranh ngành › 08 Chính sách › Phí cảng Mỹ với tàu Trung Quốc sẽ lên tới đâu nếu hết tạm hoãn?'},
       {href: '?sub=policy#mt2', target: '#vp-m-2-2', text: 'Xem ở Bức tranh ngành › 08 Chính sách › Ưu đãi thuế, phí nào cho chủ tàu còn hiệu lực, cái nào sắp hết?'},
     ]},
  ],

  kpis: [
    {id: 'sp-vtb-11k', into: '#sp-vtb-11 .sp-body', items: [
      kpi('BDTI · cước dầu thô', 'crude', 1, '#vt-q-bdti'),
      kpi('BCTI · cước dầu sản phẩm', 'product', 1, '#vt-q-bcti'),
      kpi('BDI · cước hàng rời', 'bulk', 1, '#vt-q-bdi'),
      kpi('Cước container FBX tổng hợp', 'container', 1, '#vt-q-fbx'),
      kpi('Hormuz', 'routes', 1, '#vt-q-hormuz'),
      kpi('Bab el-Mandeb', 'routes', 2, '#vt-q-choke'),
      kpi('Brent', 'cost', 1, '#vt-q-fuel'),
      kpi('Giá tàu VLCC 5 tuổi', 'cost', 2, '#vt-q-shipprice'),
    ]},
  ],

  selectors: [
    {id: 'sp-vtb-sel', prepend: '#sp-vtb-02 .sp-body', label: 'Phân khúc tàu', param: null, segments: [
      {key: 'crude', label: 'Dầu thô', name: 'Dầu thô', note: 'Tàu dầu & khí · Tanker', tickers: TANKER, stages: [
        {key: 'spot', role: '01 · Giá giao ngay', label: 'Cước BDTI', q: 'Cước tàu dầu đang ở đâu so với các năm trước?',
         kpis: [kpi('BDTI · cước dầu thô', 'crude', 1, '#vt-q-bdti')],
         slots: [twin('chTanker', 'crude', '#vt-q-bdti'), lnk('crude', '#vt-q-tce', 'Xem ở Bức tranh ngành › 02 Tàu dầu thô › Thu nhập theo tuyến Baltic (TCE)')]},
        {key: 'sd', role: '02 · Cung – cầu tàu', label: 'Cung – cầu tàu', q: 'Cung tàu dầu thô có theo kịp cầu?',
         slots: [twin('chSdTanker', 'crude', '#vt-q-sdtanker'), twin('chVlccMeg', 'crude', '#vt-q-vlcc')]},
        {key: 'tc', role: '03 · Giá thuê định hạn', label: 'Thuê định hạn 1 năm', q: 'Giá thuê 1 năm cao hơn mức doanh nghiệp Việt Nam đang ký bao nhiêu?',
         kpis: [kpi('TC 1 năm tàu VLCC', 'crude', 2, '#vt-q-tc1y')],
         slots: [twin('chTc1yTanker', 'crude', '#vt-q-tc1y'), costLink]},
      ]},
      {key: 'product', label: 'Sản phẩm & hóa chất', name: 'Sản phẩm & hóa chất', note: 'Tàu dầu & khí · Tanker · Gas Carrier', tickers: TANKER, stages: [
        {key: 'spot', role: '01 · Giá giao ngay', label: 'Cước BCTI', q: 'Cước tàu sản phẩm đang tăng hay giảm?',
         kpis: [kpi('BCTI · cước dầu sản phẩm', 'product', 1, '#vt-q-bcti')],
         slots: [twin('chBctiDaily', 'product', '#vt-q-bcti'), lnk('product', '#vt-q-tceprod', 'Xem ở Bức tranh ngành › 03 Tàu sản phẩm & hóa chất › Thu nhập theo tuyến Baltic (TCE)')]},
        {key: 'price', role: '02 · Giá tàu', label: 'Giá tàu MR', q: 'Giá tàu MR đang lên hay xuống?',
         slots: [twin('chMrPrice', 'product', '#vt-q-mrprice')]},
        {key: 'tc', role: '03 · Giá thuê định hạn', label: 'Thuê định hạn, tàu khí', q: 'Thuê 12 tháng tàu MR, LR1 đang ở mức nào?',
         kpis: [kpi('Thuê 12 tháng tàu MR', 'product', 2, '#vt-q-mrtc')],
         slots: [twin('chMrTc', 'product', '#vt-q-mrtc'), twin('chLpg', 'product', '#vt-q-lpg'), costLink]},
      ]},
      {key: 'bulk', label: 'Hàng rời', name: 'Hàng rời', note: 'Tàu hàng rời · Bulk Carrier', tickers: BULK, stages: [
        {key: 'spot', role: '01 · Giá giao ngay', label: 'Cước BDI', q: 'Cước hàng rời (BDI) đang tăng hay giảm?',
         kpis: [kpi('BDI · cước hàng rời', 'bulk', 1, '#vt-q-bdi')],
         slots: [twin('chBdiDaily', 'bulk', '#vt-q-bdi'), lnk('bulk', '#vt-q-bdisub', 'Xem ở Bức tranh ngành › 04 Hàng rời › Cỡ tàu nào đang kéo BDI?')]},
        {key: 'sd', role: '02 · Cung – cầu tàu', label: 'Cung – cầu tàu', q: 'Cung tàu hàng rời có tăng nhanh hơn cầu?',
         slots: [twin('chSdBulk', 'bulk', '#vt-q-sdbulk')]},
        {key: 'tc', role: '03 · Giá thuê định hạn', label: 'Thuê định hạn 1 năm', q: 'Thuê định hạn 1 năm theo cỡ tàu đang ở mức nào?',
         kpis: [kpi('TC 1 năm tàu Capesize', 'bulk', 2, '#vt-q-tcbulk')],
         slots: [twin('chTc1yBulk', 'bulk', '#vt-q-tcbulk'), costLink]},
      ]},
      {key: 'container', label: 'Container', name: 'Container', note: 'Tàu container · Container Ship', tickers: CONT, stages: [
        {key: 'spot', role: '01 · Giá giao ngay', label: 'Cước FBX', q: 'Cước container theo tuyến đang tăng hay giảm?',
         kpis: [kpi('Cước container FBX tổng hợp', 'container', 1, '#vt-q-fbx')],
         slots: [lnk('container', '#vt-q-fbx', 'Xem ở Bức tranh ngành › 05 Container › Cước container theo tuyến')]},
        {key: 'demand', role: '02 · Nhu cầu', label: 'Xuất nhập khẩu', q: 'Xuất nhập khẩu, cầu của hàng container, tăng hay chững?',
         kpis: [kpi('Xuất nhập khẩu hàng hóa', 'container', 2, '#vt-q-trade')],
         slots: [twin('chTrade', 'container', '#vt-q-trade')]},
        {key: 'sd', role: '03 · Cung – cầu tàu', label: 'Cung – cầu tàu', q: 'Đội tàu container tăng nhanh hơn cầu bao nhiêu?',
         slots: [twin('chSdCont', 'container', '#vt-q-sdcont'), costLink]},
      ]},
    ]},
  ],

  // Node 0.1 / 0.3 / 0.4 → chart thật ở Bức tranh ngành (giữ route ?sub=…#mt2 cũ)
  links: [
    {id: 'sp-vtb-l01a', after: '#vt-ov-chain > .pp-main', href: '?sub=crude#mt2', target: '#vt-q-bdti', text: 'Xem ở Bức tranh ngành › 02 Tàu dầu thô'},
    {id: 'sp-vtb-l01b', after: '#sp-vtb-l01a', href: '?sub=product#mt2', target: '#vt-q-bcti', text: 'Xem ở Bức tranh ngành › 03 Tàu sản phẩm & hóa chất'},
    {id: 'sp-vtb-l01c', after: '#sp-vtb-l01b', href: '?sub=bulk#mt2', target: '#vt-q-bdi', text: 'Xem ở Bức tranh ngành › 04 Hàng rời'},
    {id: 'sp-vtb-l01d', after: '#sp-vtb-l01c', href: '?sub=container#mt2', target: '#vt-q-fbx', text: 'Xem ở Bức tranh ngành › 05 Container'},
    {id: 'sp-vtb-l03a', after: '#vt-ov-drivers > .pp-main', href: '?sub=crude#mt2', target: '#vt-q-sdtanker', text: 'Xem ở Bức tranh ngành › 02 Tàu dầu thô › Cung – cầu'},
    {id: 'sp-vtb-l03b', after: '#sp-vtb-l03a', href: '?sub=bulk#mt2', target: '#vt-q-sdbulk', text: 'Xem ở Bức tranh ngành › 04 Hàng rời › Cung – cầu'},
    {id: 'sp-vtb-l03c', after: '#sp-vtb-l03b', href: '?sub=container#mt2', target: '#vt-q-sdcont', text: 'Xem ở Bức tranh ngành › 05 Container › Cung – cầu'},
    {id: 'sp-vtb-l03d', after: '#sp-vtb-l03c', href: '?sub=outlook#mt1', target: '#vt-ov-orderbook', text: 'Xem ở Triển vọng › Orderbook và tăng cung 2027'},
    {id: 'sp-vtb-l03e', after: '#sp-vtb-l03d', href: '?sub=cost#mt2', target: '#vt-q-fuel', text: 'Xem ở Bức tranh ngành › 06 Chi phí & giá tàu'},
    {id: 'sp-vtb-l04a', after: '#vt-ov-fleet > .pp-main', href: '?sub=companies#mt14', text: 'Xem ở Tài chính ngành › 02 Doanh nghiệp niêm yết'},
    {id: 'sp-vtb-lov', after: '#of-mt2-overview > .sp-head', href: '?cy=all#mt15', text: 'Xem ở Chu kỳ ngành ›'},
  ],

  // Nhận định AI cũ trong Triển vọng: giữ nguyên văn, tách khỏi dữ liệu hiện hành.
  archives: [
    {wrap: ['#vt-ov-cycle'], after: '#sp-vtb-13', date: '10/10/2026', source: 'Phân tích AI · bản chụp (thẻ ghi 10/10/2026, dòng nguồn ghi 28/10/2026)', open: true},
  ],
};
})();
