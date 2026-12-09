/* Đường · Tổng quan › 00 Bản đồ ngành (thiết kế lại 09/12/2026, người dùng gửi đề bài "Thiết kế lại bản đồ ngành đường").
   Thay ba khối cũ (chuỗi 5 khâu có donut 93/7 · 50/50 · 55/45, doanh nghiệp theo khâu, đoạn văn luồng hàng) bằng hai sơ đồ:
   (01) #sgVc   Chuỗi giá trị và cấu trúc cạnh tranh: 4 tầng (nguyên liệu → sản xuất → thành phẩm → thị trường) × 4 tuyến
        (mía trong nước, tinh luyện đường thô, đường thành phẩm nhập khẩu/nhập lậu, HFCS) + vùng phụ phẩm ngay dưới nhà máy ép.
        Bố cục bằng CSS grid; mũi tên vuông góc vẽ bằng một lớp SVG đo theo vị trí thật của ô (ResizeObserver). Dưới 900px bỏ SVG,
        ô xếp dọc với mũi tên CSS.
   (02) #sgVcCo Bản đồ doanh nghiệp niêm yết: ma trận 7 mắt xích × 5 mã, mỗi mã một làn (cốt lõi đậm · bổ trợ nhạt · trống · "?" chưa xác minh).
   Số: window.SUGAR_VC (data/sugar-value-chain.js, dựng từ data/sugar/value-chain.json bằng scripts/build_sugar_value_chain.py; mỗi số có
   trang gốc + đoạn trích trong data/sugar/evidence.json block 'sugar-map') và window.SECTOR_DAILY (World Bank, ICE SB=F, USDA PSD: đọc lúc chạy).
   Ba tỷ trọng cũ không có nguồn kiểm được nên bỏ; không dùng độ rộng mũi tên để biểu thị sản lượng. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const VC = window.SUGAR_VC || {metrics: {}, companies: [], links: []};
const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

/* ---------- Số đọc từ nguồn tự động (SECTOR_DAILY) ---------- */
function liveMetrics() {
  const s = window.SECTOR_DAILY?.sources || {}, out = {};
  const wb = s.sugar_monthly?.records?.filter(r => r.value != null).at(-1);
  if (wb) out.wb_raw = {label: 'Giá đường thô thế giới', v: nf(wb.value, 2), u: 'USD/kg', period: 'T' + (+wb.date.slice(5, 7)) + '/' + wb.date.slice(0, 4), src: 'World Bank Pink Sheet (Sugar, world)'};
  const fu = s.sugar_futures?.records?.filter(r => r.value != null).at(-1);
  if (fu) out.ice = {label: 'Giá kỳ hạn đường thô ICE số 11', v: nf(fu.value, 2), u: 'US cent/lb', period: fu.date.split('-').reverse().join('/'), src: 'Yahoo Finance SB=F (không chính thức)'};
  const b = s.sugar_vn_balance?.records?.at(-1);
  if (b) {
    const my = (b.market_year - 1) + '/' + String(b.market_year).slice(2), src = 'USDA FAS PSD (niên vụ T10–T9, ước tính)', u = 'nghìn tấn', note = 'Quy đổi giá trị đường thô (raw value).';
    out.usda_prod = {label: 'Sản lượng đường Việt Nam', v: nf(b.production), u, period: my, src, note};
    out.usda_imp = {label: 'Nhập khẩu đường chính ngạch (thô và trắng)', v: nf(b.imports), u, period: my, src, note: note + ' USDA không tách đường thô với đường thành phẩm.'};
    out.usda_exp = {label: 'Xuất khẩu đường', v: nf(b.exports), u, period: my, src, note};
    out.usda_cons = {label: 'Tiêu thụ đường nội địa', v: nf(b.consumption), u, period: my, src, note: note + ' Gồm cả khách hàng công nghiệp và tiêu dùng; USDA không tách.'};
  }
  return out;
}
const M = Object.assign({}, VC.metrics || {}, liveMetrics());

/* ---------- Tooltip dùng chung ---------- */
let tip;
function tipFor(node) {
  if (!tip) { tip = document.createElement('div'); tip.className = 'sgm-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.append(tip); }
  const r = node.getBoundingClientRect();
  tip.innerHTML = node.dataset.tip; tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
  let y = r.top - h - 8; if (y < 8) y = r.bottom + 8;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const hideTip = () => { if (tip) tip.hidden = true; };
function bindTips(root) {
  root.addEventListener('mouseover', e => { const n = e.target.closest('[data-tip]'); if (n && root.contains(n)) tipFor(n); });
  root.addEventListener('mouseout', e => { const n = e.target.closest('[data-tip]'); if (n && !n.contains(e.relatedTarget)) hideTip(); });
  root.addEventListener('focusin', e => { const n = e.target.closest('[data-tip]'); if (n) tipFor(n); });
  root.addEventListener('focusout', hideTip);
  root.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
  addEventListener('scroll', hideTip, {passive: true});
}
const tipHtml = m => `<b>${esc(m.label)}</b><span class="sgm-tip-v">${esc(m.v)} ${esc(m.u || '')}</span>` +
  `<span>Kỳ: ${esc(m.period || '—')}</span><span>Nguồn: ${esc(m.src || '—')}</span>${m.note ? `<span class="sgm-tip-n">${esc(m.note)}</span>` : ''}`;

// Một dòng số trong ô: tên ngắn · số · kỳ. Thiếu số → dòng xám "—" (không lấp bằng ước đoán), lý do ở tooltip.
function metric(id, short, gapWhy) {
  const m = M[id];
  if (!m) {
    const why = gapWhy || (VC.gaps || {})[id] || '';
    return `<li class="sgm-m is-gap" tabindex="0" data-tip="${esc(`<b>${esc(short)}</b><span>Chưa có số đã kiểm trang gốc.</span>${why ? `<span class="sgm-tip-n">${esc(why)}</span>` : ''}`)}"><span>${esc(short)}</span><b>—</b></li>`;
  }
  return `<li class="sgm-m" tabindex="0" data-tip="${esc(tipHtml(m))}"><span>${esc(short)}</span><b>${esc(m.v)}<small> ${esc(m.short_u || m.u || '')}</small></b><i>${esc(m.period || '')}</i></li>`;
}
const metrics = rows => `<ul class="sgm-ms">${rows.map(r => metric(...r)).join('')}</ul>`;
const steps = list => `<ol class="sgm-steps">${list.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
const chips = list => `<p class="sgm-chips">${list.map(s => `<span>${esc(s)}</span>`).join('')}</p>`;

/* ---------- 01 · Chuỗi giá trị và cấu trúc cạnh tranh ---------- */
const LANES = {
  main: 'Tuyến 1 · Đường từ mía trong nước',
  refine: 'Tuyến 2 · Tinh luyện đường thô',
  imp: 'Tuyến 3 · Đường nhập khẩu đi thẳng vào thị trường',
  hfcs: 'Tuyến 4 · Sản phẩm thay thế',
  byp: 'Kinh tế tuần hoàn và phụ phẩm'};

function chainHtml() {
  const node = (id, lane, cls, title, body, tag) => `<section class="sgm-node ${cls || ''}" id="${id}" data-lane="${lane}">${tag ? `<p class="sgm-lane">${esc(tag)}</p>` : ''}${title ? `<h5>${esc(title)}</h5>` : ''}${body}</section>`;
  return `<div class="sgm" data-sgm>
  <div class="sgm-legend" aria-label="Chú giải">
    <span class="lg main"><i></i>Sản xuất từ mía</span><span class="lg refine"><i></i>Tinh luyện đường thô</span>
    <span class="lg imp"><i></i>Đường thành phẩm nhập khẩu</span><span class="lg hfcs"><i></i>Sản phẩm thay thế HFCS</span>
    <span class="lg byp"><i></i>Kinh tế tuần hoàn, phụ phẩm</span><span class="lg gap"><b>—</b>Chưa có số xác minh</span>
  </div>
  <div class="sgm-grid">
    <svg class="sgm-wires" aria-hidden="true"></svg>
    <p class="sgm-tier t1"><span>Tầng 1</span>Nguồn nguyên liệu</p>
    <p class="sgm-tier t2"><span>Tầng 2</span>Sản xuất, chế biến</p>
    <p class="sgm-tier t3"><span>Tầng 3</span>Thành phẩm</p>
    <p class="sgm-tier t4"><span>Tầng 4</span>Thị trường tiêu thụ</p>

    ${node('sgm-raw', 'refine', 'r-ref c1', 'Đường thô',
      chips(['Nhập khẩu', 'Từ nhà máy ép trong nước']) +
      metrics([['wb_raw', 'Giá thế giới'], ['ice', 'ICE số 11'], ['raw_imp_8m', 'Đường thô nhập khẩu'], ['usda_imp', 'Nhập khẩu các loại']]), LANES.refine)}
    ${node('sgm-refinery', 'refine', 'r-ref c2', 'Nhà máy tinh luyện',
      steps(['Hòa tan đường thô', 'Lọc, khử màu', 'Kết tinh lại', 'Ly tâm, sấy']) +
      '<p class="sgm-note">Nguyên liệu là đường thô, không qua khâu ép mía.</p>' +
      metrics([['refine_capacity', 'Công suất tinh luyện toàn ngành']]))}
    ${node('sgm-re', 'refine', 'r-ref c3', 'Đường RE',
      metrics([['price_re', 'Giá RE nội địa'], ['re_raw_spread', 'Chênh lệch RE – đường thô']]))}

    ${node('sgm-cane', 'main', 'r-main c1 is-key', 'Vùng nguyên liệu mía',
      chips(['Nông dân', 'Vùng mía liên kết', 'Vùng mía doanh nghiệp tự phát triển']) +
      metrics([['cane_area', 'Diện tích'], ['cane_yield', 'Năng suất'], ['cane_ccs', 'Chữ đường CCS'], ['cane_price', 'Giá thu mua mía']]), LANES.main)}
    ${node('sgm-mill', 'main', 'r-main c2 is-key', 'Nhà máy đường (ép mía)',
      steps(['Thu mua mía', 'Ép mía', 'Làm sạch nước mía', 'Cô đặc', 'Kết tinh', 'Ly tâm', 'Sấy đường']) +
      metrics([['mill_crush', 'Mía ép'], ['mill_count', 'Nhà máy hoạt động'], ['mill_capacity', 'Công suất ép thiết kế'], ['mill_recovery', 'Tiêu hao mía/đường']]))}
    ${node('sgm-prod', 'main', 'r-main c3 is-key', 'Đường từ mía',
      chips(['Đường RS', 'Đường thô', 'Đường RE']) + '<p class="sgm-note">Loại đường tùy công nghệ, quy trình của từng nhà máy.</p>' +
      metrics([['sugar_output', 'Sản lượng đường'], ['usda_prod', 'Sản lượng (USDA)'], ['price_rs', 'Giá RS nội địa']]))}

    <section class="sgm-byp r-byp" id="sgm-byp" data-lane="byp">
      <header><p class="sgm-lane">${esc(LANES.byp)}</p><h5>Phụ phẩm phát sinh ngay trong nhà máy ép, không phải công đoạn sau thành phẩm</h5></header>
      <ul class="sgm-loop">
        <li><b>Bã mía<small>sau khâu ép</small></b><i>→</i><span>Điện sinh khối, hơi nhiệt</span><i>→</i><em class="is-back">↺ Nhà máy tự dùng · bán điện dư cho EVN</em></li>
        <li><b>Mật rỉ<small>sau khâu ly tâm</small></b><i>→</i><span>Ethanol, men, thức ăn chăn nuôi</span><i>→</i><em>Khách hàng công nghiệp</em></li>
        <li><b>Bùn lọc, tro lò<small>làm sạch, lò hơi</small></b><i>→</i><span>Phân bón hữu cơ</span><i>→</i><em class="is-back">↺ Quay lại vùng nguyên liệu</em></li>
        <li><b>Lá, ngọn mía<small>tại ruộng</small></b><i>→</i><span>Sinh khối, che phủ đất, nguyên liệu hữu cơ</span><i>→</i><em class="is-back">↺ Đồng ruộng</em></li>
      </ul>
      <p class="sgm-byp-why"><span><b>Doanh thu thêm</b>điện bán lưới, mật rỉ, phân bón</span><span><b>Giảm chi phí</b>tự cấp hơi và điện, bớt phân bón mua ngoài</span></p>
      ${metrics([['biomass_mw', 'Điện sinh khối toàn ngành'], ['biomass_tariff', 'Giá mua điện sinh khối']])}
    </section>

    ${node('sgm-imp', 'imp', 'r-imp c1 is-threat', '',
      `<div class="sgm-split"><div id="sgm-imp-legal"><h6>Đường thành phẩm nhập khẩu chính ngạch</h6>${metrics([['refined_imp_8m', 'Nhập khẩu đường tinh luyện'], ['trq_2026', 'Hạn ngạch thuế quan'], ['trade_remedy', 'Thuế PVTM đường Thái Lan']])}</div>` +
      `<div id="sgm-imp-smug"><h6>Đường nhập lậu, gian lận thương mại</h6>${metrics([['smuggled', 'Ước tính đường lậu'], ['smuggled_share', 'Thị phần đường lậu']])}</div></div>`, LANES.imp)}
    ${node('sgm-hfcs', 'hfcs', 'r-hfcs c1 is-sub', 'HFCS – siro ngô fructose cao',
      '<p class="sgm-note">Nhập khẩu; không phải nguyên liệu sản xuất đường mía.</p>' + metrics([['hfcs_imp', 'Nhập khẩu HFCS'], ['hfcs_price', 'Giá HFCS nhập khẩu']]), LANES.hfcs)}
    <p class="sgm-wlabel w-imp" aria-hidden="true">Cạnh tranh trực tiếp về giá bán và thị phần</p>
    <p class="sgm-wlabel w-hfcs" aria-hidden="true">Thay thế một phần nhu cầu đường mía</p>

    <section class="sgm-market" id="sgm-market" data-lane="market">
      <p class="sgm-note sgm-mk-note">RS và RE vào cả ba nhóm tùy yêu cầu kỹ thuật, không phân bổ cứng.</p>
      <div class="sgm-mk" id="sgm-mk-exp" data-from="main refine"><h6>Xuất khẩu</h6>${chips(['Khách hàng công nghiệp nước ngoài', 'Thương mại quốc tế'])}${metrics([['usda_exp', 'Xuất khẩu']])}</div>
      <div class="sgm-mk" id="sgm-mk-b2c" data-from="main refine imp"><h6>Tiêu dùng · B2C</h6>${chips(['Nhà phân phối', 'Đại lý', 'Siêu thị, cửa hàng bán lẻ', 'Hộ gia đình'])}</div>
      <div class="sgm-mk" id="sgm-mk-b2b" data-from="main refine imp hfcs"><h6>Khách hàng công nghiệp · B2B</h6>${chips(['Nước giải khát', 'Bánh kẹo', 'Sữa', 'Thực phẩm chế biến', 'Dược phẩm, ngành khác'])}${metrics([['usda_cons', 'Tiêu thụ nội địa (B2B + B2C)']])}</div>
    </section>
  </div>
</div>`;
}

// Mũi tên vuông góc: a/b = [id, cạnh l|r|t|b, tỷ lệ dọc cạnh]; level = điểm đến cùng độ cao điểm đi (đi thẳng vào khối thị trường).
const WIRES = [
  {k: 'refine', a: ['sgm-raw', 'r', .5], b: ['sgm-refinery', 'l', .5]},
  {k: 'refine', a: ['sgm-refinery', 'r', .5], b: ['sgm-re', 'l', .5]},
  {k: 'refine', a: ['sgm-re', 'r', .5], b: ['sgm-market', 'l'], level: 1},
  {k: 'main', a: ['sgm-cane', 'r', .5], b: ['sgm-mill', 'l', .5]},
  {k: 'main', a: ['sgm-mill', 'r', .5], b: ['sgm-prod', 'l', .5]},
  {k: 'main', a: ['sgm-prod', 'r', .5], b: ['sgm-market', 'l'], level: 1},
  {k: 'refine thin', a: ['sgm-prod', 't', .3], b: ['sgm-refinery', 'b', .5], label: 'đường thô trong nước'},
  {k: 'byp', a: ['sgm-mill', 'b', .3], b: ['sgm-byp', 't'], vert: 1, label: 'phát sinh'},
  {k: 'byp back', a: ['sgm-byp', 't'], b: ['sgm-mill', 'b', .72], vert: 1, label: '↺ điện, hơi'},
  {k: 'byp back', a: ['sgm-byp', 't'], b: ['sgm-cane', 'b', .5], vert: 1, label: '↺ phân bón'},
  {k: 'imp', a: ['sgm-imp-legal', 'r', .5], b: ['sgm-market', 'l'], level: 1, from: 'sgm-imp'},
  {k: 'imp', a: ['sgm-imp-smug', 'r', .5], b: ['sgm-market', 'l'], level: 1, from: 'sgm-imp'},
  {k: 'hfcs', a: ['sgm-hfcs', 'r', .5], b: ['sgm-mk-b2b', 'l'], level: 1}];

function wire(root) {
  const grid = root.querySelector('.sgm-grid'), svg = root.querySelector('.sgm-wires');
  if (!grid || !svg) return;
  const draw = () => {
    const g = grid.getBoundingClientRect();
    if (!g.width || getComputedStyle(svg).display === 'none') { svg.innerHTML = ''; return; }
    svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`); svg.setAttribute('width', g.width); svg.setAttribute('height', g.height);
    const box = id => { const n = root.querySelector('#' + id); if (!n) return null; const r = n.getBoundingClientRect(); return {x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height}; };
    const pt = (b, side, f) => side === 'r' ? [b.x + b.w, b.y + b.h * f] : side === 'l' ? [b.x, b.y + b.h * f] : side === 't' ? [b.x + b.w * f, b.y] : [b.x + b.w * f, b.y + b.h];
    // Các nút khóa SVG (marker) theo màu tuyến; class mk-* tô màu ở CSS.
    let out = `<defs>${['main', 'refine', 'imp', 'hfcs', 'byp'].map(k => `<marker id="sgm-ar-${k}" class="mk-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z"/></marker>`).join('')}</defs>`;
    const labels = [];
    WIRES.forEach(w => {
      const A = box(w.a[0]), B = box(w.b[0]); if (!A || !B) return;
      const base = w.k.split(' ')[0];
      let x1, y1, x2, y2, d;
      if (w.vert) {
        // Đoạn đứng giữa nhà máy/vùng mía và khối phụ phẩm ngay bên dưới: cùng hoành độ với ô phía trên.
        const up = w.a[0] === 'sgm-byp', top = up ? B : A, f = up ? w.b[2] : w.a[2];
        const x = top.x + top.w * f, yTop = top.y + top.h, yBot = (up ? A : B).y;
        [x1, y1, x2, y2] = up ? [x, yBot, x, yTop] : [x, yTop, x, yBot];
        d = `M${x1},${y1}V${y2 + (up ? 3 : -3)}`;
      } else {
        [x1, y1] = pt(A, w.a[1], w.a[2]);
        [x2, y2] = w.level ? [B.x, y1] : pt(B, w.b[1], w.b[2]);
        if (w.level && (y1 < B.y + 10 || y1 > B.y + B.h - 10)) y2 = Math.min(Math.max(y1, B.y + 16), B.y + B.h - 16);
        if (w.a[1] === 'r' && w.b[1] === 'l') {
          d = Math.abs(y2 - y1) < 1 ? `M${x1},${y1}H${x2 - 3}` : `M${x1},${y1}H${x2 - 16}V${y2}H${x2 - 3}`;
        } else { const my = (y1 + y2) / 2; d = `M${x1},${y1}V${my}H${x2}V${y2 + (y2 > y1 ? -3 : 3)}`; }
      }
      out += `<path class="w ${w.k.split(' ').map(c => 'w-' + c).join(' ')}" data-lane="${base}" d="${d}" marker-end="url(#sgm-ar-${base})"/>`;
      if (w.label) {
        const vx = w.vert ? x1 + 6 : (x1 + x2) / 2 + 6, vy = w.vert ? (y1 + y2) / 2 + 4 : (y1 + y2) / 2 - 5;
        labels.push(`<text class="wl wl-${base}" x="${vx}" y="${vy}">${esc(w.label)}</text>`);
      }
    });
    svg.innerHTML = out + labels.join('');
    // Nhãn tuyến cạnh tranh, thay thế: giữa đoạn chạy ngang qua tầng 2–3 (hai tuyến này không qua nhà máy trong nước).
    [['w-imp', 'sgm-imp'], ['w-hfcs', 'sgm-hfcs']].forEach(([c, id]) => {
      const lab = root.querySelector('.sgm-wlabel.' + c), A = box(id), mk = box('sgm-market'); if (!lab || !A || !mk) return;
      lab.style.left = (A.x + A.w + 20) + 'px'; lab.style.width = Math.max(120, mk.x - A.x - A.w - 44) + 'px';
      lab.style.top = (A.y + A.h / 2 - (c === 'w-imp' ? 8 : 30)) + 'px';
    });
  };
  let raf = 0; const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  if ('ResizeObserver' in window) new ResizeObserver(later).observe(grid);
  addEventListener('resize', later); setTimeout(draw, 0); setTimeout(draw, 800);
  document.fonts?.ready?.then(later);
}

// Rê chuột/focus: một tuyến → làm mờ tuyến khác, sáng nhóm khách hàng tuyến đó đi tới; một nhóm khách hàng → sáng các tuyến đi vào.
function hoverChain(root) {
  const grid = root.querySelector('.sgm-grid');
  const set = (lanes, mk) => {
    grid.classList.toggle('is-focus', !!lanes);
    grid.querySelectorAll('[data-lane]').forEach(n => n.classList.toggle('is-on', !!lanes && (lanes.includes(n.dataset.lane) || n.dataset.lane === 'market')));
    grid.querySelectorAll('.sgm-mk').forEach(n => n.classList.toggle('is-on', !!lanes && (mk ? n === mk : n.dataset.from.split(' ').some(l => lanes.includes(l)))));
  };
  const pick = t => {
    const mk = t.closest('.sgm-mk'); if (mk) return set(mk.dataset.from.split(' '), mk);
    const n = t.closest('.sgm-node,.sgm-byp'); if (!n) return set(null);
    const l = n.dataset.lane; set(l === 'byp' ? ['byp', 'main'] : [l]);
  };
  grid.addEventListener('mouseover', e => pick(e.target));
  grid.addEventListener('focusin', e => pick(e.target));
  grid.addEventListener('mouseleave', () => set(null));
  grid.addEventListener('focusout', e => { if (!grid.contains(e.relatedTarget)) set(null); });
}

/* ---------- 02 · Doanh nghiệp niêm yết theo mắt xích ---------- */
const LINKS = VC.links?.length ? VC.links : ['Phát triển vùng nguyên liệu mía', 'Ép mía và sản xuất đường', 'Tinh luyện đường', 'Sản xuất, kinh doanh đường thành phẩm', 'Điện sinh khối và phụ phẩm', 'Thương mại, nhập khẩu, phân phối', 'Xuất khẩu'];
const LV = {core: 'Hoạt động cốt lõi', support: 'Hoạt động bổ trợ', none: 'Không tham gia', unverified: 'Chưa đủ dữ liệu xác minh'};

function companiesHtml() {
  const cos = VC.companies || [];
  if (!cos.length) return '<p class="sg-gap">Chưa có dữ liệu doanh nghiệp đã xác minh.</p>';
  const head = `<div class="sgc-h sgc-corner"><span>Doanh nghiệp</span><small>Mắt xích chuỗi giá trị →</small></div>` +
    LINKS.map((t, i) => `<button type="button" class="sgc-h" data-col="${i}" style="grid-column:${i + 2}"><span>${i + 1}</span>${esc(t)}</button>`).join('');
  const rows = cos.map((c, r) => {
    const on = c.links.map(l => l.lv === 'core' || l.lv === 'support');
    const first = on.indexOf(true), last = on.lastIndexOf(true), breadth = on.filter(Boolean).length;
    const label = `<div class="sgc-co" data-row="${r}" style="grid-row:${r + 2}"><a href="?sub=listed#mt14" title="Mở phân tích doanh nghiệp niêm yết">${esc(c.t)}</a><span>${esc(c.name)}</span>` +
      `<small>${esc(c.focus || '')}</small><em>${breadth}/${LINKS.length} mắt xích</em></div>`;
    const lane = first < 0 ? '' : `<i class="sgc-lane" style="grid-row:${r + 2};grid-column:${first + 2}/${last + 3}" data-row="${r}" aria-hidden="true"></i>`;
    const cells = c.links.map((l, i) => {
      const ms = (l.m || []).map(id => (VC.metrics || {})[id]).filter(Boolean);
      const t = `<b>${esc(c.t)} · ${i + 1}. ${esc(LINKS[i])}</b><span class="sgm-tip-v">${esc(LV[l.lv] || '')}</span>${l.note ? `<span>${esc(l.note)}</span>` : ''}` +
        ms.map(m => `<span class="sgm-tip-sep"></span>${tipHtml(m)}`).join('') + (l.src ? `<span>Căn cứ: ${esc(l.src)}</span>` : '');
      const key = ms[0];
      const body = l.lv === 'none' ? '' : l.lv === 'unverified' ? '<span class="sgc-q">?</span>' :
        `<span class="sgc-role">${esc(l.role || '')}</span>${key ? `<span class="sgc-kv">${esc(key.v)}<small> ${esc(key.short_u || key.u || '')}</small></span><span class="sgc-kp">${esc(key.short_label || '')}${key.period_short || key.period ? ' · ' + esc(key.period_short || key.period) : ''}</span>` : ''}`;
      return `<div class="sgc-cell lv-${l.lv}" style="grid-row:${r + 2};grid-column:${i + 2}" data-row="${r}" data-col="${i}" tabindex="0" aria-label="${esc(c.t + ', ' + LINKS[i] + ': ' + (LV[l.lv] || ''))}" data-tip="${esc(t)}">${body}</div>`;
    }).join('');
    return label + lane + cells;
  }).join('');
  return `<div class="sgc">
  <div class="sgm-legend sgc-legend"><span class="lv core"><i></i>Hoạt động cốt lõi</span><span class="lv support"><i></i>Hoạt động bổ trợ</span><span class="lv none"><i></i>Không tham gia</span><span class="lv unverified"><i>?</i>Chưa đủ dữ liệu xác minh</span><span class="lv lane"><i></i>Độ rộng chuỗi của doanh nghiệp</span></div>
  <div class="sgc-scroll"><div class="sgc-grid" style="--n:${LINKS.length}">${head}${rows}</div></div>
  ${VC.co_note ? `<p class="sgm-note sgc-foot">${esc(VC.co_note)}</p>` : ''}
</div>`;
}
function hoverCompanies(root) {
  const grid = root.querySelector('.sgc-grid'); if (!grid) return;
  const active = (r, c) => !!grid.querySelector(`.sgc-cell[data-row="${r}"][data-col="${c}"]:is(.lv-core,.lv-support)`);
  const set = (row, col) => {
    grid.classList.toggle('is-focus', row != null || col != null);
    grid.querySelectorAll('[data-row],[data-col]').forEach(n => {
      const r = n.dataset.row, c = n.dataset.col;
      let on = false;
      if (row != null) on = r === row;
      else if (col != null) on = n.classList.contains('sgc-h') ? c === col : n.classList.contains('sgc-cell') ? (c === col && active(r, col)) : active(r, col);
      n.classList.toggle('is-on', on);
    });
  };
  const pick = t => {
    const h = t.closest('.sgc-h[data-col]'); if (h) return set(null, h.dataset.col);
    const co = t.closest('.sgc-co,.sgc-cell'); if (co) return set(co.dataset.row, null);
    set(null, null);
  };
  grid.addEventListener('mouseover', e => pick(e.target));
  grid.addEventListener('focusin', e => pick(e.target));
  grid.addEventListener('mouseleave', () => set(null, null));
  grid.addEventListener('focusout', e => { if (!grid.contains(e.relatedTarget)) set(null, null); });
}

function srcLine(host, text) {
  const card = host.closest('.card'); if (!card || card.querySelector(':scope>.pw-src')) return;
  const n = document.createElement('div'); n.className = 'pw-src'; n.textContent = text; n.dataset.tidied = n.innerHTML; card.append(n);
}

function render() {
  const a = $('sgVc'), b = $('sgVcCo');
  if (a) {
    a.innerHTML = chainHtml(); bindTips(a); wire(a); hoverChain(a);
    srcLine(a, 'Nguồn: ' + (VC.chain_src || 'VSSA và báo chí trích VSSA; Bộ Công Thương; Hải quan; USDA FAS PSD; World Bank; ICE (Yahoo Finance)') + '. Kỳ và nguồn từng số ở tooltip. Độ dày mũi tên không biểu thị sản lượng.');
  }
  if (b) {
    b.innerHTML = companiesHtml(); bindTips(b); hoverCompanies(b);
    srcLine(b, 'Nguồn: ' + (VC.co_src || 'Báo cáo thường niên, BCTC, tài liệu ĐHĐCĐ, bản cáo bạch của doanh nghiệp') + '. Mỗi số ghi kỳ riêng; không so trực tiếp công suất thiết kế với sản lượng thực tế.');
  }
}
render();
})();
