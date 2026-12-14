/* Cấu hình trình bày ngành Tôm cho lớp chung sector-present.js (14/12/2026). THUẦN TRÌNH BÀY, không chứa số liệu.
   Mọi giá trị là selector CSS trỏ tới node đã có trên trang, nhãn, hoặc câu hỏi trung tính. Ô số chỉ chép chữ từ node gốc.
   Chart Tôm do ChartTypes (bản không có model()) và shrimp-market/shrimp-policy/fmc-monthly vẽ nên không dùng "twin": mọi ô trỏ chart là link. */
(() => {
'use strict';
// Route cũ của ngành (giữ nguyên): ?sub=<khóa>#mtN
const W = '?sub=world#mt2', V = '?sub=vn#mt2', F = '?sub=fmc#mt2';
const P_AD = '?sub=policy&pol=ad#mt2', P_TF = '?sub=policy&pol=tariff#mt2', P_FTA = '?sub=policy&pol=fta#mt2';
const L = (href, target, text) => ({href, target, text});
// Ô số: chép chữ từ ô số / thẻ bản tin có sẵn (hàng .pp-kpis có thể đang ẩn do tab-recap, chữ vẫn nằm trong DOM)
const DB = n => `#dataBrief .db-r > .db-c:nth-child(${n})`;
const K_CAMAU = {k: 'Tôm thẻ 50 con/kg Cà Mau', from: '#sf-mt2-vn .pp-kpis > .kpi:nth-child(1) .value', perFrom: DB(1) + ' .db-s', href: V, target: '#sf-q-shrimp-in', goText: 'Xem chart'};
const K_XK = {k: 'XK hàng thủy sản', from: DB(2) + ' .db-v', perFrom: DB(2) + ' .db-s', href: V, target: '#sf-q-market', goText: 'Xem chart'};
const K_CN = {k: 'XK thủy sản sang Trung Quốc', from: DB(3) + ' .db-v', perFrom: DB(3) + ' .db-s', href: V, target: '#sf-q-market', goText: 'Xem chart'};
const K_US = {k: 'XK thủy sản sang Mỹ', from: DB(4) + ' .db-v', perFrom: DB(4) + ' .db-s', href: V, target: '#sf-q-market', goText: 'Xem chart'};
const K_SHARE = {k: 'Thị phần VN trong NK giáp xác của Mỹ', from: '#sf-mt2-world .pp-kpis > .kpi:nth-child(1) .value', perFrom: '#sf-mt2-world .pp-kpis > .kpi:nth-child(1) .sub', href: W, target: '#sf-q-usshare', goText: 'Xem chart'};
const FK = (i, k, tgt) => ({k, from: `#sf-mt2-fmc .fmc-kpis > .kpi:nth-child(${i}) .value`, perFrom: `#sf-mt2-fmc .fmc-kpis > .kpi:nth-child(${i}) .chart-sub`, href: F, target: tgt || '#sf-mt2-fmc', goText: 'Xem chart'});

window.SP_CONFIG = {
  heads: [
    // Tổng quan ngành
    {pane: '#sf-mt1-map', k: '00 · Toàn cảnh', q: 'Ngành tôm gồm những khâu nào, từ giống và thức ăn đến thị trường xuất khẩu?'},
    {pane: '#sf-mt1-outlook', k: '01 · Theo dõi', q: 'Những biến nào cần theo dõi trong các quý tới?'},
    // Bức tranh ngành
    {pane: '#sf-mt2-world', k: '01 · Toàn cảnh thị trường', q: 'Tôm Việt Nam đang đứng ở đâu so với Ấn Độ, Ecuador về giá nhập khẩu, xuất khẩu và thị phần ở Mỹ?',
      back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-vn', k: '02 · Xuất khẩu và đầu vào', q: 'Xuất khẩu tôm của Việt Nam đang ở mức nào, giá ra sao và đầu vào đang đi hướng nào?',
      back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-fmc', k: '03 · Vận hành doanh nghiệp', q: 'Doanh số và sản lượng tiêu thụ của FMC thay đổi thế nào so với cùng kỳ?',
      back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}},
    {pane: '#sf-mt2-policy', k: '04 · Chính sách', q: 'Các lớp thuế và hiệp định nào áp lên tôm Việt Nam, theo cơ chế nào?',
      back: {href: '?sub=map#mt1', text: 'Bản đồ ngành'}}
  ],

  groups: [
    // 01 Thị trường thế giới: 1.1 giá · 1.2 nguồn cung · 1.3 cạnh tranh
    {before: '#sf-q-shrimp-imp', label: 'Định giá'},
    {before: '#sf-q-shrimp-xc', label: 'Nguồn cung'},
    {before: '#sf-q-usshare', label: 'Cạnh tranh'},
    // 02 Thị trường Việt Nam (đã có nhãn "Xuất khẩu" và "Đầu vào")
    {before: '#sf-q-shrimp-vnp', label: 'Định giá'},
    {before: '#sf-q-market', label: 'Tiếp cận thị trường'},
    {before: '#sf-q-shrimp-in', label: 'Định giá'}
  ],

  sections: [
    // ---- Tổng quan · 00 Bản đồ ngành ----
    {id: 'sp-tm-02', after: '#sf-q-map', num: '0.2', role: 'Chuỗi giá trị theo tuyến',
      q: 'Mỗi tuyến tôm có chart nào ở từng chặng?'},
    {id: 'sp-tm-03', after: '#sp-tm-02', num: '0.3', role: 'Cơ cấu thị trường và kết quả xuất khẩu',
      q: 'Tôm bán sang thị trường nào, dưới dạng nào, và Việt Nam đứng ở đâu so với Ấn Độ, Ecuador?',
      links: [
        L(W, '#sf-q-shrimp-xc', 'Xem ở Bức tranh ngành › 01 Thị trường thế giới › 1.2 Xuất khẩu tôm theo nước và sản phẩm'),
        L(W, '#sf-q-usshare', 'Xem ở Bức tranh ngành › 01 Thị trường thế giới › 1.3 Thị phần trong nhập khẩu thủy sản của Mỹ'),
        L(V, '#sf-q-market', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.3 Xuất khẩu thủy sản theo thị trường'),
        L(V, '#sf-q-ytd', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.4 Tôm, cá tra, cá ngừ và thị trường')
      ]},
    {id: 'sp-tm-04', after: '#sp-tm-03', num: '0.4', role: 'Doanh nghiệp niêm yết',
      q: 'Doanh nghiệp niêm yết nào có dữ liệu vận hành trong dashboard?'},

    // ---- Tổng quan · 01 Triển vọng ----
    {id: 'sp-tm-12', after: '#sf-q-outlook', num: '1.2', role: 'Kế hoạch doanh nghiệp',
      q: 'Doanh nghiệp niêm yết đã công bố kế hoạch 2026 nào?',
      links: [L('?sub=listed#mt14', '#sf-q-plan', 'Xem ở Tài chính ngành › Doanh nghiệp niêm yết › Kế hoạch và kết quả 2026')]},
    {id: 'sp-tm-13', after: '#sp-tm-12', num: '1.3', role: 'Chính sách và văn bản',
      q: 'Các kỳ rà soát CBPG, CVD và thuế chung của Mỹ đang ở mốc nào?',
      links: [
        L(P_AD, '#sf-q-shp-ad-hist', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.1 Mức CBPG qua các kỳ rà soát'),
        L(P_AD, '#sf-q-shp-ad-now', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.2 Kết luận cuối kỳ 2024–2025'),
        L(P_TF, '#sf-q-shp-total', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.4 Cộng các lớp thuế vào Mỹ'),
        L(P_TF, '#sf-q-shp-general', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.5 Thuế chung của Mỹ'),
        L(P_FTA, '#sf-q-shp-fta', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.6 EVFTA, CPTPP')
      ]},

    // ---- Bức tranh · 03 Sản lượng doanh nghiệp (FMC): nhóm có sẵn → mục đánh số, dời node, giữ nguyên chart ----
    {id: 'sp-tm-31', before: '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', num: '3.1',
      q: 'Doanh số FMC theo tháng cao hay thấp hơn cùng kỳ?',
      move: ['#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1) + .grid']},
    {id: 'sp-tm-32', before: '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', num: '3.2',
      q: 'FMC sản xuất và tiêu thụ bao nhiêu tôm thành phẩm?',
      move: ['#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1) + .grid']},
    {id: 'sp-tm-33', before: '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', num: '3.3',
      q: 'FMC sản xuất và tiêu thụ bao nhiêu nông sản thành phẩm?',
      move: ['#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1) + .grid']},
    {id: 'sp-tm-34', before: '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', num: '3.4',
      q: 'Doanh số FMC tăng nhanh hơn hay chậm hơn kim ngạch xuất khẩu tôm cả nước?',
      move: ['#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1)', '#sf-mt2-fmc .fmc-monthly > h3:nth-of-type(1) + .grid']}
  ],

  kpis: [
    // 0.3: ô số tham chiếu (chép chữ từ bản tin dữ liệu / ô số của Bức tranh ngành)
    {id: 'sp-tm-03k', into: '#sp-tm-03 .sp-body', items: [K_SHARE, K_XK, K_CN, K_US]},
    // 1.1: biến cần theo dõi → chart nguồn
    {id: 'sp-tm-11k', after: '#sf-q-outlook > .pp-ph', items: [K_XK, K_CN, K_US, K_CAMAU, K_SHARE]}
  ],

  selectors: [
    // 0.2 · chọn tuyến → chọn chặng. Mọi ô là link về chart thật ở Bức tranh ngành.
    {id: 'sp-tm-sel', into: '#sp-tm-02 .sp-body', label: 'Tuyến', param: null, segments: [
      {key: 'raw', label: 'Tôm nguyên liệu', name: 'Tôm nguyên liệu', note: 'Tôm bố mẹ, giống, thức ăn → nuôi (tự nuôi hoặc hộ nuôi)', stages: [
        {key: 'feed', role: '01 · Đầu vào', label: 'Thức ăn', q: 'Giá bã đậu nành và ngô — nguyên liệu thức ăn tôm — đang đi hướng nào?',
          slots: [L(V, '#sf-q-shrimp-feed', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.5 Giá nguyên liệu thức ăn tôm')]},
        {key: 'price', role: '02 · Định giá', label: 'Giá tôm nguyên liệu', q: 'Giá tôm nguyên liệu theo vùng và cỡ đang tăng hay giảm?',
          kpis: [K_CAMAU],
          slots: [L(V, '#sf-q-shrimp-in', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.6 Giá tôm thẻ nguyên liệu')]}
      ]},
      {key: 'export', label: 'Chế biến – xuất khẩu', name: 'Chế biến – xuất khẩu', note: 'Sơ chế, chế biến giá trị gia tăng → xuất khẩu', stages: [
        {key: 'volume', role: '01 · Kết quả', label: 'Kim ngạch xuất khẩu', q: 'Kim ngạch xuất khẩu tôm tháng này cao hay thấp hơn cùng kỳ?',
          slots: [
            L(V, '#sf-q-shrimp-vnx', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.1 Kim ngạch xuất khẩu tôm theo tháng'),
            L(W, '#sf-q-shrimp-xc', 'Xem ở Bức tranh ngành › 01 Thị trường thế giới › 1.2 Xuất khẩu tôm theo nước và sản phẩm')]},
        {key: 'price', role: '02 · Định giá', label: 'Giá xuất khẩu', q: 'Tôm Việt Nam bán giá bao nhiêu ở từng thị trường?',
          slots: [
            L(V, '#sf-q-shrimp-vnp', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.2 Giá xuất khẩu tôm theo thị trường'),
            L(W, '#sf-q-shrimp-imp', 'Xem ở Bức tranh ngành › 01 Thị trường thế giới › 1.1 Giá nhập khẩu tôm theo nước xuất xứ')]},
        {key: 'ops', role: '03 · Vận hành', label: 'Doanh nghiệp (FMC)', q: 'Doanh số và sản lượng tiêu thụ của FMC thay đổi thế nào so với cùng kỳ?',
          kpis: [FK(1, 'Doanh số tháng'), FK(2, 'Doanh số so cùng kỳ'), FK(3, 'Tôm tiêu thụ')],
          slots: [L(F, '#sf-mt2-fmc', 'Xem ở Bức tranh ngành › 03 Sản lượng doanh nghiệp')]}
      ]},
      {key: 'market', label: 'Thị trường', name: 'Thị trường', note: 'Mỹ, Trung Quốc & Hồng Kông, Nhật, Hàn Quốc. Thuế CBPG, CVD của Mỹ áp theo từng nhà xuất khẩu, từng kỳ.', stages: [
        {key: 'mix', role: '01 · Tiếp cận', label: 'Cơ cấu thị trường', q: 'Thị trường nào đang kéo kim ngạch?',
          slots: [
            L(V, '#sf-q-market', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.3 Xuất khẩu thủy sản theo thị trường'),
            L(V, '#sf-q-ytd', 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.4 Tôm, cá tra, cá ngừ và thị trường')]},
        {key: 'share', role: '02 · Cạnh tranh', label: 'Thị phần ở Mỹ', q: 'Tôm Việt Nam đang giữ hay mất thị phần ở Mỹ?',
          kpis: [K_SHARE],
          slots: [L(W, '#sf-q-usshare', 'Xem ở Bức tranh ngành › 01 Thị trường thế giới › 1.3 Thị phần trong nhập khẩu thủy sản của Mỹ')]},
        {key: 'tax', role: '03 · Rào cản', label: 'Thuế và hiệp định', q: 'Mỗi kỳ rà soát, doanh nghiệp tôm Việt Nam chịu mức CBPG bao nhiêu?',
          slots: [
            L(P_AD, '#sf-q-shp-ad-hist', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.1 CBPG qua các kỳ rà soát'),
            L(P_AD, '#sf-q-shp-cvd', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.3 Thuế chống trợ cấp (CVD)'),
            L(P_TF, '#sf-q-shp-total', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.4 Cộng các lớp thuế vào Mỹ'),
            L(P_FTA, '#sf-q-shp-fta', 'Xem ở Bức tranh ngành › 04 Chính sách › 4.6 EVFTA, CPTPP')]}
      ]}
    ]},
    // 0.4 · doanh nghiệp niêm yết và phạm vi dữ liệu vận hành
    {id: 'sp-tm-sel-co', into: '#sp-tm-04 .sp-body', label: 'Doanh nghiệp', param: null, segments: [
      {key: 'co', label: 'Doanh nghiệp niêm yết', name: 'Doanh nghiệp niêm yết',
        note: 'Dữ liệu vận hành trong Bức tranh ngành chỉ có FMC (Sao Ta), một doanh nghiệp, không phải toàn ngành',
        tickers: [{t: 'FMC'}, {t: 'MPC'}, {t: 'CMX'}],
        stages: [{key: 'fmc', role: '03 · Vận hành', label: 'FMC', q: 'Doanh số và sản lượng tiêu thụ của FMC thay đổi thế nào so với cùng kỳ?',
          kpis: [FK(1, 'Doanh số tháng'), FK(2, 'Doanh số so cùng kỳ'), FK(3, 'Tôm tiêu thụ'), FK(5, 'Doanh số YTD'), FK(6, 'Doanh số YTD so cùng kỳ')],
          slots: [L(F, '#sf-mt2-fmc', 'Xem ở Bức tranh ngành › 03 Sản lượng doanh nghiệp'),
                  L('?sub=listed#mt14', '#sf-mt14-listed', 'Xem ở Tài chính ngành › 02 Doanh nghiệp niêm yết')]}]}
    ]}
  ],

  links: [
    // 01 Thị trường thế giới → chỉ báo Việt Nam và chu kỳ (read-only)
    {after: '#sf-q-usshare', href: V, target: '#sf-q-shrimp-vnp', text: 'Xem ở Bức tranh ngành › 02 Thị trường Việt Nam › 2.2 Giá xuất khẩu tôm Việt Nam theo thị trường'},
    {after: '#sf-q-usshare', href: '?cy=shrimp#mt15', text: 'Xem ở Chu kỳ ngành'}
  ],

  archives: [
    {wrap: ['#sf-mt1-outlook details.pp-more.sf-old'], date: '09/10/2026', source: 'Phân tích AI · bản cũ giữ để đối chiếu', open: true}
  ]
};
})();
