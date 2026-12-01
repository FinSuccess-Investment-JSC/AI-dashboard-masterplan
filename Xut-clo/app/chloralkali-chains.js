/* Hóa chất · Bức tranh ngành: sơ đồ chuỗi giá trị sản xuất đầu mỗi tab (02/12/2026, yêu cầu người dùng).
   p4 → 01 P4 – Phospho (vàng cam) · xut → 02 Xút (NaOH) (xanh dương) · clo → 03 Clo & sản phẩm gốc clo (teal).
   Bốn nhóm cột Nguyên liệu → Sản xuất → Thành phẩm → Hạ nguồn (cfg.heads trải nhiều cột lưới); ChemFlow route 'lanes' tách đường nối.
   Mô tả công đoạn, không số liệu, không nhận định. XcChains.build(kind, pane) chèn ngay sau tiêu đề tab. */
(() => {
'use strict';
const O = '#BD9237', OD = '#a8742a', B = '#2938A8', BD = '#1D2678', TL = '#1f8a8e', TD = '#17707a', N = '#9aa1b2', GR = '#5a6682';
const HEADS = (sx, tp) => [{label: 'Nguyên liệu', span: 1}, {label: 'Sản xuất', span: sx}, {label: 'Thành phẩm', span: tp}, {label: 'Hạ nguồn', span: 1}];
const brine = c => [
  {id: 'salt', col: 1, row: 2, kind: 'tech', color: c, formula: 'NaCl', label: 'Muối công nghiệp'},
  {id: 'water', col: 1, row: 3, kind: 'tech', color: c, formula: 'H₂O', label: 'Nước'},
  {id: 'power', col: 1, row: 5, kind: 'tech', color: GR, label: 'Điện năng'}];

const CFG = {
  p4: {
    id: 'xc-06', title: 'Chuỗi giá trị sản xuất phospho vàng (P4)', heads: HEADS(3, 1), cols: 6,
    nodes: [
      {id: 'ap', col: 1, row: 2, kind: 'tech', color: O, label: 'Quặng apatit', sub: 'chủ yếu tại Lào Cai'},
      {id: 'coke', col: 1, row: 3, kind: 'tech', color: O, label: 'Than cốc', sub: 'chất khử'},
      {id: 'si', col: 1, row: 4, kind: 'tech', color: O, formula: 'SiO₂', label: 'Silica'},
      {id: 'el', col: 1, row: 5, kind: 'tech', color: GR, label: 'Điện năng', sub: 'cho lò điện'},
      {id: 'prep', col: 2, row: 2, span: 3, kind: 'product', color: O, label: 'Xử lý nguyên liệu'},
      {id: 'furn', col: 3, row: 2, span: 4, kind: 'product', color: O, label: 'Hoàn nguyên trong lò điện'},
      {id: 'cond', col: 4, row: 2, span: 4, kind: 'product', color: O, label: 'Ngưng tụ và tinh chế'},
      {id: 'p4', col: 5, row: 2, span: 4, kind: 'core', color: OD, formula: 'P₄', label: 'Phospho vàng'},
      {id: 'o1', col: 6, row: 2, kind: 'product', color: O, label: 'P4 thương phẩm'},
      {id: 'o2', col: 6, row: 3, kind: 'product', color: O, formula: 'H₃PO₄', label: 'Axit phosphoric nhiệt'},
      {id: 'o3', col: 6, row: 4, kind: 'product', color: O, label: 'Phospho đỏ'},
      {id: 'o4', col: 6, row: 5, kind: 'product', color: O, label: 'Hóa chất dẫn xuất phospho khác'}],
    edges: [['ap', 'prep'], ['coke', 'prep'], ['si', 'prep'], ['prep', 'furn'], ['el', 'furn'], ['furn', 'cond'], ['cond', 'p4'], ['p4', 'o1'], ['p4', 'o2'], ['p4', 'o3'], ['p4', 'o4']]},
  xut: {
    id: 'xc-07', title: 'Chuỗi giá trị sản xuất xút (NaOH)', heads: HEADS(2, 2), cols: 6,
    nodes: [...brine(B),
      {id: 'brine', col: 2, row: 2, span: 2, kind: 'product', color: B, label: 'Tinh chế nước muối'},
      {id: 'cell', col: 3, row: 2, span: 4, kind: 'product', color: B, label: 'Điện phân màng trao đổi ion'},
      {id: 'naoh', col: 4, row: 2, span: 2, kind: 'core', color: BD, formula: 'NaOH', label: 'Xút'},
      {id: 'cl2', col: 4, row: 4, kind: 'product', color: N, formula: 'Cl₂', label: 'Clo', sub: 'đồng sản phẩm'},
      {id: 'h2', col: 4, row: 5, kind: 'product', color: N, formula: 'H₂', label: 'Hydro', sub: 'đồng sản phẩm'},
      {id: 'liq', col: 5, row: 2, kind: 'core', color: B, label: 'Xút lỏng', sub: '32–50%'},
      {id: 'sol', col: 5, row: 3, kind: 'core', color: B, label: 'Xút rắn', sub: '98–99%'},
      {id: 'use', col: 6, row: 2, span: 2, kind: 'product', color: B, label: 'Ngành tiêu thụ chính',
        list: ['Giấy và bột giấy', 'Dệt nhuộm', 'Chất tẩy rửa', 'Sản xuất alumin', 'Hóa chất, xử lý nước']}],
    edges: [['salt', 'brine'], ['water', 'brine'], ['brine', 'cell'], ['power', 'cell'], ['cell', 'naoh'], ['cell', 'cl2'], ['cell', 'h2'], ['naoh', 'liq'], ['naoh', 'sol'], ['liq', 'use'], ['sol', 'use']],
    edgeColor: {cl2: N, h2: N}},
  clo: {
    id: 'xc-08', title: 'Chuỗi giá trị sản xuất clo và sản phẩm gốc clo', heads: HEADS(2, 2), cols: 6,
    nodes: [...brine(TL),
      {id: 'brine', col: 2, row: 2, span: 2, kind: 'product', color: TL, label: 'Tinh chế nước muối'},
      {id: 'cell', col: 3, row: 2, span: 4, kind: 'product', color: TL, label: 'Điện phân nước muối'},
      {id: 'cl2', col: 4, row: 2, span: 5, kind: 'core', color: TD, formula: 'Cl₂', label: 'Clo'},
      {id: 'p1', col: 5, row: 2, kind: 'product', color: TL, formula: 'Cl₂', label: 'Clo lỏng'},
      {id: 'p2', col: 5, row: 3, kind: 'product', color: TL, formula: 'HCl', label: 'Axit hydrochloric'},
      {id: 'p3', col: 5, row: 4, kind: 'product', color: TL, formula: 'NaClO', label: 'Javen'},
      {id: 'p4', col: 5, row: 5, kind: 'product', color: TL, label: 'EDC'},
      {id: 'p5', col: 5, row: 6, kind: 'product', color: TL, label: 'Hóa chất gốc clo khác'},
      {id: 'u1', col: 6, row: 2, kind: 'market', label: 'Xử lý nước, sản xuất hóa chất'},
      {id: 'u2', col: 6, row: 3, kind: 'market', label: 'Tẩy rửa công nghiệp, luyện kim'},
      {id: 'u3', col: 6, row: 4, kind: 'market', label: 'Khử trùng, tẩy trắng'},
      {id: 'u4', col: 6, row: 5, kind: 'market', label: 'VCM → nhựa PVC'}],
    edges: [['salt', 'brine'], ['water', 'brine'], ['brine', 'cell'], ['power', 'cell'], ['cell', 'cl2'],
      ['cl2', 'p1'], ['cl2', 'p2'], ['cl2', 'p3'], ['cl2', 'p4'], ['cl2', 'p5'], ['p1', 'u1'], ['p2', 'u2'], ['p3', 'u3'], ['p4', 'u4']],
    note: 'Clo được sản xuất đồng thời với xút và hydro trong quá trình điện phân nước muối.'}
};

function build(kind, p) {
  const c0 = CFG[kind]; if (!c0 || !window.ChemFlow || !p) return;
  const card = document.createElement('div'); card.className = 'card xc-vc';
  card.dataset.blockId = c0.id; card.dataset.updateKind = 'static'; card.dataset.cadence = 'rare';
  card.innerHTML = `<div class="chart-title">${c0.title}</div><div class="xc-vc-host"></div>${c0.note ? `<p class="xc-vc-note">${c0.note}</p>` : ''}<div class="pw-src">Nguồn: FinSuccess tổng hợp quy trình công nghệ</div>`;
  const q = document.createElement('section'); q.className = 'pp-panel pp-q xc-vc-q';
  q.innerHTML = `<header class="pp-ph"><span class="pp-num">·</span><div><h3>${c0.title}</h3></div></header>`;
  q.append(card);
  const head = p.querySelector(':scope > .pp-head'); head ? head.after(q) : p.prepend(q);
  const color = id => (c0.edgeColor && c0.edgeColor[id]) || (c0.nodes.find(n => n.id === id) || {}).color;
  ChemFlow.mount(card.querySelector('.xc-vc-host'), {route: 'lanes', heads: c0.heads, cols: Array.from({length: c0.cols}, () => ''), nodes: c0.nodes,
    edges: c0.edges.map(([from, to]) => ({from, to, type: 'main', color: (c0.edgeColor && c0.edgeColor[to]) || color(from)}))});
}
window.XcChains = {build};
})();
