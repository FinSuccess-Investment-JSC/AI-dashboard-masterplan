/* Phân bón · sơ đồ chuỗi giá trị sản xuất đầu mỗi tab loại phân (02/12/2026, yêu cầu người dùng):
   urea → 02 Phân đạm (urê) · dap → 04 Phân lân & DAP · npk → 05 NPK & kali. Vẽ bằng ChemFlow (app/chem-flow.js, chép từ Hóa chất).
   Mô tả công đoạn, không diễn giải phản ứng; doanh nghiệp đại diện gắn tại node.
   Nguồn phân loại hạt urê: VNDIRECT (DCM là doanh nghiệp duy nhất sản xuất urê hạt đục), VnExpress (Phú Mỹ: urê hạt trong); nhánh khí/than: VCSC. */
(() => {
'use strict';
const T = (t, note) => ({t, st: 'op', note: note || ''});
const B = '#2938A8', BL = '#1D2678', O = '#BD9237', OD = '#a8742a', K = '#812D58', G = '#2f8f5b', GR = '#5a6682';

const CFG = {
  urea: {
    id: 'pb-u-chain', title: 'Chuỗi giá trị sản xuất urê',
    cols: ['Nguyên liệu', 'Xử lý nguyên liệu', 'Bán thành phẩm', 'Tổng hợp', 'Tạo hạt', 'Thành phẩm'],
    nodes: [
      {id: 'gas', col: 1, row: 2, kind: 'tech', color: B, label: 'Khí tự nhiên', sub: 'nhánh khí', tickers: [T('DPM', 'Đạm Phú Mỹ'), T('DCM', 'Đạm Cà Mau')]},
      {id: 'coal', col: 1, row: 4, kind: 'tech', color: GR, label: 'Than đá', sub: 'nhánh than', tickers: [T('DHB', 'Đạm Hà Bắc'), T('Đạm Ninh Bình', 'chưa niêm yết')]},
      {id: 'reform', col: 2, row: 2, kind: 'product', color: B, label: 'Reforming khí'},
      {id: 'gasify', col: 2, row: 4, kind: 'product', color: GR, label: 'Khí hóa than, xử lý khí'},
      {id: 'nh3a', col: 3, row: 2, kind: 'product', color: B, formula: 'NH₃ + CO₂', label: 'từ khí'},
      {id: 'nh3b', col: 3, row: 4, kind: 'product', color: GR, formula: 'NH₃ + CO₂', label: 'từ than'},
      {id: 'syn', col: 4, row: 2, span: 3, kind: 'core', color: B, label: 'Tổng hợp urê', sub: 'hai nhánh hội tụ'},
      {id: 'prill', col: 5, row: 2, kind: 'product', color: B, label: 'Tháp tạo hạt', sub: 'prilling'},
      {id: 'gran', col: 5, row: 4, kind: 'product', color: B, label: 'Tạo hạt tầng sôi', sub: 'granulation'},
      {id: 'u1', col: 6, row: 2, kind: 'core', color: BL, label: 'Urê hạt trong', sub: '46% N', tickers: [T('DPM'), T('DHB'), T('Đạm Ninh Bình')]},
      {id: 'u2', col: 6, row: 4, kind: 'core', color: BL, label: 'Urê hạt đục', sub: '46% N', tickers: [T('DCM', 'doanh nghiệp duy nhất sản xuất urê hạt đục tại Việt Nam (VNDIRECT)')]}],
    edges: [['gas', 'reform'], ['reform', 'nh3a'], ['coal', 'gasify'], ['gasify', 'nh3b'], ['nh3a', 'syn'], ['nh3b', 'syn'], ['syn', 'prill'], ['syn', 'gran'], ['prill', 'u1'], ['gran', 'u2']],
    src: 'báo cáo phân tích DCM của VNDIRECT; VnExpress; VCSC'},
  dap: {
    id: 'pb-p-chain', title: 'Chuỗi giá trị sản xuất DAP',
    cols: ['Nguyên liệu', 'Axit trung gian', 'Axit trung gian', 'Phản ứng', 'Tạo hạt', 'Thành phẩm'],
    nodes: [
      {id: 's', col: 1, row: 2, kind: 'tech', color: O, label: 'Lưu huỳnh'},
      {id: 'ap', col: 1, row: 3, kind: 'tech', color: O, label: 'Quặng apatit', sub: 'chủ yếu tại Lào Cai'},
      {id: 'nh3', col: 1, row: 5, kind: 'tech', color: O, formula: 'NH₃', label: 'Amoniac'},
      {id: 'h2so4', col: 2, row: 2, kind: 'core', color: OD, formula: 'H₂SO₄', label: 'Axit sulfuric'},
      {id: 'h3po4', col: 3, row: 2, span: 2, kind: 'core', color: OD, formula: 'H₃PO₄', label: 'Axit phosphoric'},
      {id: 'gyp', col: 3, row: 4, kind: 'aux', label: 'Bã thạch cao', sub: 'phát sinh khi sản xuất axit phosphoric'},
      {id: 'rx', col: 4, row: 3, kind: 'product', color: O, label: 'Phản ứng với amoniac'},
      {id: 'gr', col: 5, row: 3, kind: 'product', color: O, label: 'Tạo hạt'},
      {id: 'dap', col: 6, row: 3, kind: 'core', color: O, formula: 'DAP', label: 'DAP thành phẩm', sub: '18‑46‑0', tickers: [T('DDV', 'DAP Đình Vũ – Hải Phòng'), T('DAP số 2', 'Lào Cai, chưa niêm yết')]}],
    edges: [['s', 'h2so4'], ['h2so4', 'h3po4'], ['ap', 'h3po4'], ['h3po4', 'gyp', 'aux'], ['h3po4', 'rx'], ['nh3', 'rx'], ['rx', 'gr'], ['gr', 'dap']],
    src: 'DAP – Vinachem; Vinachem'},
  npk: {
    id: 'pb-n-chain', title: 'Chuỗi giá trị sản xuất NPK',
    cols: ['Nguyên liệu', 'Phối hợp', 'Công nghệ · bước 1', 'Công nghệ · bước 2', 'Loại NPK', 'Thành phẩm'],
    nodes: [
      {id: 'n', col: 1, row: 2, kind: 'tech', color: B, label: 'Đạm (N)', sub: 'Urê, SA'},
      {id: 'p', col: 1, row: 4, kind: 'tech', color: O, label: 'Lân (P)', sub: 'DAP, MAP, supe lân'},
      {id: 'k', col: 1, row: 6, kind: 'tech', color: K, label: 'Kali (K)', sub: 'KCl (MOP), K₂SO₄ (SOP)'},
      {id: 'kn', col: 1, row: 7, kind: 'integ', label: 'Nguồn cung tại Việt Nam chủ yếu phụ thuộc nhập khẩu'},
      {id: 'mix', col: 2, row: 2, span: 5, kind: 'product', color: G, label: 'Phối hợp N, P, K', sub: 'theo công thức sản phẩm'},
      {id: 'b1', col: 3, row: 2, kind: 'product', color: G, label: 'Phối trộn cơ học các loại phân đơn'},
      {id: 'b2a', col: 3, row: 4, kind: 'product', color: G, label: 'Nghiền nguyên liệu'},
      {id: 'b2b', col: 4, row: 4, kind: 'product', color: G, label: 'Phối trộn và tạo hạt'},
      {id: 'b3', col: 3, row: 6, kind: 'product', color: G, label: 'Phản ứng hóa học kết hợp tạo hạt'},
      {id: 'o1', col: 5, row: 2, kind: 'core', color: G, label: 'NPK phối trộn (BB)', sub: 'nhiều hạt · thường thuộc phân khúc giá thấp'},
      {id: 'o2', col: 5, row: 4, kind: 'core', color: G, label: 'NPK một hạt', sub: 'tạo hạt vật lý · gồm cả dòng phổ thông giá thấp'},
      {id: 'o3', col: 5, row: 6, kind: 'core', color: G, label: 'NPK phức hợp hóa học', sub: 'khác với NPK một hạt tạo hạt vật lý'},
      {id: 'f', col: 6, row: 2, span: 5, kind: 'product', color: G, label: 'Công thức phổ biến', sub: '16‑16‑8 · 20‑20‑15 · 15‑15‑15',
        tickers: ['BFC', 'SFG', 'DPM', 'DCM', 'LAS', 'NFC', 'VAF'].map(t => T(t))}],
    edges: [['n', 'mix'], ['p', 'mix'], ['k', 'mix'], ['mix', 'b1'], ['mix', 'b2a'], ['mix', 'b3'], ['b1', 'o1'], ['b2a', 'b2b'], ['b2b', 'o2'], ['b3', 'o3'], ['o1', 'f'], ['o2', 'f'], ['o3', 'f']],
    edgeColor: {n: B, p: O, k: K},
    src: 'Tài liệu doanh nghiệp BFC, SFG, DPM, DCM, LAS, NFC, VAF'}
};

function build(kind, p) {
  const c0 = CFG[kind]; if (!c0 || !window.ChemFlow || !p) return;
  const card = document.createElement('div'); card.className = 'card fb-chain';
  card.dataset.blockId = c0.id; card.dataset.updateKind = 'static'; card.dataset.cadence = 'rare';
  card.innerHTML = `<div class="chart-title">${c0.title}</div><div class="fb-chain-host"></div><div class="pw-src">Nguồn: ${c0.src}</div>`;
  const q = document.createElement('section'); q.className = 'pp-panel pp-q fb-chain-q';
  q.innerHTML = `<header class="pp-ph"><span class="pp-num">·</span><div><h3>${c0.title}</h3></div></header>`;
  q.append(card);
  // Đầu tab: ngay sau tiêu đề tab (pp-head), trước hàng KPI và thanh luồng.
  const head = p.querySelector(':scope > .pp-head'); head ? head.after(q) : p.prepend(q);
  ChemFlow.mount(card.querySelector('.fb-chain-host'), {cols: c0.cols, nodes: c0.nodes,
    edges: c0.edges.map(([from, to, type]) => ({from, to, type: type || 'main', color: (c0.edgeColor && c0.edgeColor[from]) || (c0.nodes.find(n => n.id === from) || {}).color}))});
}
window.FertChains = {build};
})();
