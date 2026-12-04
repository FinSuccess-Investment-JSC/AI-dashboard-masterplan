/* Phân bón · Tổng quan › Bản đồ ngành › 0.1 Chuỗi giá trị ngành phân bón Việt Nam (04/12/2026, yêu cầu người dùng: thiết kế lại sơ đồ).
   4 cột: 01 Nguyên liệu đầu vào · 02 Sản xuất, cung ứng phân bón đơn · 03 Sản xuất phân bón hỗn hợp (NPK) · 04 Phân phối và thị trường tiêu thụ.
   - Khâu là HTML (CSS Grid), đường nối là SVG phủ lên; tính lại khi đổi cỡ. Đường vuông góc, các dòng phân đơn hội tụ vào trục chung
     (trục 1) rồi rẽ sang NPK và nhánh đi thẳng (làn dưới, không qua NPK); NPK và nhánh đi thẳng hội tụ vào trục 2 rồi rẽ sang phân phối nội địa và xuất khẩu.
   - Phân bón thành phẩm nhập khẩu đi thẳng vào phân phối, tách khỏi nguyên liệu nhập khẩu (kali ở cột 01).
   - Không Sankey, không độ dày luồng theo doanh thu; không có số liệu định lượng. Mã niêm yết nằm trong khâu; tooltip lấy mô tả từ FERT_DATA.fin.companies.
   - Yếu tố tác động xuyên chuỗi là dải 4 nhóm bên dưới, không nối mũi tên vào sơ đồ.
   Phân loại: ghi chú doanh nghiệp trong data/fertilizer-data.js (fin.companies) và danh sách của người dùng. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const IC = {
  gas: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/>',
  coal: '<path d="M3 19l5-8 3 4 3-5 5 9z"/><path d="M8 11l1-2"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  ship: '<path d="M3 15l2 5h14l2-5zM6 15V9h12v6M12 9V4M9 6h6"/>',
  factory: '<path d="M3 21V11l5 3v-3l5 3V5h3v16zM3 21h18M18 21V9h3v12"/>',
  refinery: '<path d="M4 21V9h4v12M10 21V5h4v16M16 21v-8h4v8M3 21h18"/>',
  mix: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="12" cy="16" r="3"/>',
  truck: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  leaf: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l7-7"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M9 9.5c0-1.4 1.3-2 3-2s3 .6 3 2-1.3 1.8-3 2.5-3 1.1-3 2.5 1.3 2 3 2 3-.6 3-2M12 6v1.5M12 16.5V18"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  law: '<path d="M12 3v18M5 7h14M7 7l-3 7h6zM17 7l-3 7h6zM8 21h8"/>'
};
const ic = k => `<svg class="fv-ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
// Nhóm màu (theo yêu cầu): đạm từ khí Indigo · đạm từ than Slate · DAP và lân Amber · kali Burgundy · NPK Teal · phân phối, tiêu thụ trung tính.
const TONE = {gas: '#2938A8', coal: '#4F5D75', phos: '#B07A06', pot: '#861C52', npk: '#1E8A8E', out: '#4B5563', imp: '#7A8399'};

function build(host) {
  const FIN = (window.FERT_DATA && window.FERT_DATA.fin) || {};
  const NOTE = Object.fromEntries((FIN.companies || []).map(c => [c.ticker, c.note]));
  const EXTRA = {
    DPM: 'Urê hạt trong (dữ liệu chuỗi urê).',
    DCM: 'Urê hạt đục; doanh nghiệp duy nhất sản xuất urê hạt đục tại Việt Nam (VNDIRECT).',
    DHB: 'Urê sản xuất từ than.'
  };
  // [id, cột, hàng, số hàng, tông, icon, tên, mô tả, mã niêm yết, tiêu đề phụ của mã]
  const N = [
    ['r_gas', 1, 2, 1, 'gas', 'gas', 'Khí tự nhiên', 'Nguồn khí nội địa', [], ''],
    ['r_coal', 1, 3, 1, 'coal', 'coal', 'Than', 'Than antraxit', [], ''],
    ['r_phos', 1, 4, 1, 'phos', 'box', 'Quặng apatit, lưu huỳnh, amoniac', 'Nguyên liệu DAP và các loại phân lân, tùy công nghệ', [], ''],
    ['r_pot', 1, 5, 1, 'pot', 'ship', 'Kali nhập khẩu', 'MOP, SOP', [], ''],
    ['ug', 2, 2, 1, 'gas', 'factory', 'Urê từ khí', 'Nhà máy đạm dùng khí tự nhiên', ['DPM', 'DCM'], ''],
    ['uc', 2, 3, 1, 'coal', 'factory', 'Urê từ than', 'Nhà máy đạm dùng than antraxit', ['DHB'], ''],
    ['ph', 2, 4, 1, 'phos', 'refinery', 'DAP, supe lân, lân nung chảy', 'DAP · supe lân · lân nung chảy', ['DDV', 'LAS', 'VAF', 'NFC'], ''],
    ['kp', 2, 5, 1, 'pot', 'ship', 'Phân kali', 'Chủ yếu từ nguồn nhập khẩu', [], ''],
    ['imp', 3, 2, 1, 'imp', 'ship', 'Phân bón thành phẩm nhập khẩu', 'Vào thẳng hệ thống phân phối, không qua sản xuất trong nước', [], ''],
    ['npk', 3, 3, 3, 'npk', 'mix', 'Phân bón NPK', 'Phối trộn, tạo hạt, điều chỉnh hàm lượng dinh dưỡng theo nhu cầu cây trồng', ['BFC', 'SFG'], 'Doanh nghiệp tiêu biểu'],
    ['lane', 3, 6, 1, 'out', null, 'Phân đơn bán thẳng, không qua NPK', '', [], ''],
    ['dist', 4, 2, 2, 'out', 'truck', 'Phân phối nội địa', 'Nhà phân phối, đại lý cấp 1–2', [], ''],
    ['crop', 4, 4, 2, 'out', 'leaf', 'Nhu cầu nông nghiệp', '', [], ''],
    ['exp', 4, 6, 1, 'out', 'globe', 'Xuất khẩu', 'Thị trường quốc tế', [], '']
  ];
  const MULTI = ['DPM', 'DCM', 'LAS', 'VAF', 'NFC'];  // đa sản phẩm có NPK (ghi chú doanh nghiệp: DPM, DCM, LAS, VAF, NFC đều có NPK)
  const PLACE = {};  // mã → các vị trí trong chuỗi
  N.forEach(n => n[8].forEach(t => (PLACE[t] ||= []).push(`${n[6]} (cột 0${n[1]})`)));
  MULTI.forEach(t => (PLACE[t] ||= []).push('Phân bón NPK (cột 03), doanh nghiệp đa sản phẩm'));
  const tk = (t, tone) => `<button type="button" class="fv-tk" data-t="${t}" style="--tn:${TONE[tone]}">${t}</button>`;
  const body = n => {
    const [id, , , , tone, icon, name, desc, tks, tkLabel] = n;
    if (id === 'lane') return `<span class="fv-lane-t">${esc(name)}</span>`;
    let h = `<div class="fv-t">${icon ? ic(icon) : ''}<span>${esc(name)}</span></div>`;
    if (id === 'imp') h += '<span class="fv-tag">Thành phẩm</span>';
    if (id === 'npk') {
      h += `<div class="fv-nutri" aria-label="Dinh dưỡng đầu vào N, P, K"><span style="--tn:${TONE.gas}">N<small>đạm</small></span><span style="--tn:${TONE.phos}">P<small>lân</small></span><span style="--tn:${TONE.pot}">K<small>kali</small></span></div>`;
    }
    if (tks.length) h += `<div class="fv-tks">${tkLabel ? `<em>${tkLabel}</em>` : ''}${tks.map(t => tk(t, tone)).join('')}</div>`;
    if (id === 'npk') h += `<div class="fv-tks"><em>Đa sản phẩm có NPK</em>${MULTI.map(t => tk(t, 'npk')).join('')}</div>`;
    if (id === 'crop') h += '<ul class="fv-ls"><li>Lúa gạo</li><li>Cà phê và cây công nghiệp</li><li>Rau màu và cây ăn trái</li></ul>';
    if (desc) h += `<div class="fv-s">${esc(desc)}</div>`;
    return h;
  };
  const HEADS = [['01', 'Nguyên liệu đầu vào'], ['02', 'Sản xuất, cung ứng phân bón đơn'], ['03', 'Sản xuất phân bón hỗn hợp'], ['04', 'Phân phối và thị trường tiêu thụ']];
  const LEG = [['gas', 'Đạm từ khí'], ['coal', 'Đạm từ than'], ['phos', 'DAP và phân lân'], ['pot', 'Kali'], ['npk', 'NPK'], ['out', 'Phân phối, tiêu thụ']];
  const POL = [
    ['coin', 'Chi phí nguyên liệu', 'Giá khí, than, apatit, lưu huỳnh'],
    ['trend', 'Giá phân bón thế giới', 'Urê, DAP, MOP'],
    ['law', 'Chính sách', 'Thuế GTGT, thuế thương mại, chính sách xuất nhập khẩu'],
    ['leaf', 'Nhu cầu nông nghiệp', 'Mùa vụ, giá nông sản, khả năng chi trả của nông dân']
  ];
  host.innerHTML = `<div class="fv" role="group" aria-label="Chuỗi giá trị ngành phân bón Việt Nam: nguyên liệu, phân bón đơn, NPK, phân phối và tiêu thụ">
    <div class="fv-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị phân bón; có thể cuộn ngang trên màn hình nhỏ"><div class="fv-wrap">
      ${[1, 2, 3, 4].map(c => `<div class="fv-bg fv-bg${c}" style="grid-column:${c}"></div>`).join('')}
      <svg class="fv-svg" aria-hidden="true"></svg>
      ${HEADS.map(([n, t], i) => `<div class="fv-h fv-h${i + 1}" style="grid-column:${i + 1}"><b>${n}</b>${t}</div>`).join('')}
      ${N.map(n => `<div class="fv-node fv-${n[0] === 'lane' ? 'lane' : 'n'}" data-id="${n[0]}" tabindex="0" style="grid-column:${n[1]};grid-row:${n[2]} / span ${n[3]};--tone:${TONE[n[4]]}">${body(n)}</div>`).join('')}
      <div class="fv-leg" aria-label="Chú giải màu">${LEG.map(([k, t]) => `<span><i style="background:${TONE[k]}"></i>${t}</span>`).join('')}</div>
    </div></div>
    <div class="fv-pol" role="list" aria-label="Yếu tố tác động xuyên chuỗi">
      <div class="fv-pol-k">Yếu tố tác động xuyên chuỗi</div>
      ${POL.map(([i, t, s]) => `<div class="fv-pi" role="listitem">${ic(i)}<div><b>${t}</b><span>${s}</span></div></div>`).join('')}
    </div>
    <div class="fv-tip" role="tooltip" hidden></div>
  </div>`;
  const root = host.querySelector('.fv'), wrap = root.querySelector('.fv-wrap'), svg = wrap.querySelector('.fv-svg'), tip = root.querySelector('.fv-tip');
  const nodes = Object.fromEntries([...wrap.querySelectorAll('.fv-node')].map(n => [n.dataset.id, n]));
  const nodeInfo = Object.fromEntries(N.map(n => [n[0], n]));

  // Đồ thị luồng (cho làm nổi thượng nguồn và hạ nguồn): t1, t2 là hai trục hội tụ.
  const C = {gas: TONE.gas, coal: TONE.coal, phos: TONE.phos, pot: TONE.pot, npk: TONE.npk, flow: '#7F8AA3'};
  const E = [  // [từ, đến, màu, kiểu]
    ['r_gas', 'ug', 'gas', 'h'], ['r_coal', 'uc', 'coal', 'h'], ['r_phos', 'ph', 'phos', 'h'], ['r_pot', 'kp', 'pot', 'h'],
    ['ug', 't1', 'gas', 'join'], ['uc', 't1', 'coal', 'join'], ['ph', 't1', 'phos', 'join'], ['kp', 't1', 'pot', 'join'],
    ['t1', 'npk', 'flow', 'h1n'], ['t1', 'lane', 'flow', 'h1l'],
    ['npk', 't2', 'npk', 'join2'], ['lane', 't2', 'flow', 'l2'],
    ['t2', 'dist', 'flow', 't2d'], ['t2', 'exp', 'flow', 't2e'],
    ['imp', 'dist', 'imp', 'imd'], ['dist', 'crop', 'flow', 'v']
  ];
  const dn = {}, up = {};
  E.forEach(([a, b]) => { (dn[a] ||= []).push(b); (up[b] ||= []).push(a); });
  const walk = (s0, g) => { const s = new Set(), st = [s0]; while (st.length) (g[st.pop()] || []).forEach(x => { if (!s.has(x)) { s.add(x); st.push(x); } }); return s; };

  const mid = (a, b) => (a + b) / 2;
  const orth = (pts, r = 7) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(r, l1 / 2, l2 / 2);
      if (!k) { d += ` L${x1} ${y1}`; continue; }
      d += ` L${x1 - (x1 - x0) / l1 * k} ${y1 - (y1 - y0) / l1 * k} Q${x1} ${y1} ${x1 + (x2 - x1) / l2 * k} ${y1 + (y2 - y1) / l2 * k}`;
    }
    const [x, y] = pts.at(-1); return d + ` L${x} ${y}`;
  };

  function draw() {
    const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
    const o = wrap.getBoundingClientRect(), R = {};
    for (const [id, n] of Object.entries(nodes)) { const b = n.getBoundingClientRect(); R[id] = {l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top, cx: (b.left + b.right) / 2 - o.left, cy: (b.top + b.bottom) / 2 - o.top}; }
    const bg = i => wrap.querySelector('.fv-bg' + i).getBoundingClientRect();
    const g12 = mid(bg(1).right, bg(2).left) - o.left, g23 = mid(bg(2).right, bg(3).left) - o.left, g34 = mid(bg(3).right, bg(4).left) - o.left;
    const laneY = R.lane.cy, topY = R.ug.cy;
    const yI = Math.min(Math.max(R.imp.cy, R.dist.t + 18), R.dist.b - 60);   // vào phân phối: thành phẩm nhập khẩu
    const yD = Math.max(yI + 34, R.dist.b - Math.min(34, R.dist.b - R.dist.t));  // vào phân phối: từ trục 2
    const P = {};
    E.forEach(([a, b, , k]) => {
      const A = R[a], B = R[b]; let d;
      if (k === 'h') d = `M${A.r} ${A.cy} H${B.l - 2}`;
      else if (k === 'join') d = `M${A.r} ${A.cy} H${g23}`;
      else if (k === 'h1n') d = `M${g23} ${R.npk.cy} H${R.npk.l - 2}`;
      else if (k === 'h1l') d = `M${g23} ${laneY} H${R.lane.l - 2}`;
      else if (k === 'join2') d = `M${R.npk.r} ${R.npk.cy} H${g34}`;
      else if (k === 'l2') d = `M${R.lane.r} ${laneY} H${g34}`;
      else if (k === 't2d') d = `M${g34} ${yD} H${R.dist.l - 2}`;
      else if (k === 't2e') d = `M${g34} ${R.exp.cy} H${R.exp.l - 2}`;
      else if (k === 'imd') d = orth([[R.imp.r, R.imp.cy], [mid(R.imp.r, R.dist.l), R.imp.cy], [mid(R.imp.r, R.dist.l), yI], [R.dist.l - 2, yI]]);
      else if (k === 'v') d = `M${R.dist.cx} ${R.dist.b} V${R.crop.t - 2}`;
      P[a + '>' + b] = d;
    });
    const arrow = new Set(['h', 'h1n', 'h1l', 't2d', 't2e', 'imd', 'v']);
    let h = `<defs>${Object.entries(C).concat([['imp', TONE.imp]]).map(([k, c]) => `<marker id="fv-a-${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="${c}"/></marker>`).join('')}</defs>`;
    // Hai trục hội tụ (vẽ trước để đường nhánh phủ lên).
    h += `<g class="fv-bus" data-n="t1"><path d="M${g23} ${topY} V${laneY}" stroke="${C.flow}"/></g>`;
    h += `<g class="fv-bus" data-n="t2"><path d="M${g34} ${yD} V${laneY}" stroke="${C.flow}"/></g>`;
    E.forEach(([a, b, c, k], i) => {
      const col = c === 'imp' ? TONE.imp : C[c], dash = k === 'imd' ? ' stroke-dasharray="6 4" data-static="1"' : '';
      h += `<g class="fv-e" data-a="${a}" data-b="${b}"><path class="fv-ln" d="${P[a + '>' + b]}" stroke="${col}"${dash}${arrow.has(k) ? ` marker-end="url(#fv-a-${c})"` : ''}/></g>`;
    });
    // Chấm nối trên trục.
    [['ug', g23], ['uc', g23], ['ph', g23], ['kp', g23]].forEach(([id, x]) => { h += `<circle class="fv-dot" cx="${x}" cy="${R[id].cy}" r="3" fill="${C.flow}"/>`; });
    h += `<circle class="fv-dot" cx="${g34}" cy="${R.npk.cy}" r="3" fill="${C.flow}"/><circle class="fv-dot" cx="${g34}" cy="${laneY}" r="3" fill="${C.flow}"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = h;
    apply();
  }

  /* Làm nổi: khâu đang chọn + toàn bộ thượng nguồn và hạ nguồn; phần còn lại mờ đi. */
  let cur = null, pinned = null;
  function apply() {
    const id = cur;
    root.classList.toggle('is-focus', !!id);
    if (!id) { root.querySelectorAll('.on').forEach(x => x.classList.remove('on')); return; }
    const U = new Set([id]); walk(id, up).forEach(x => U.add(x)); walk(id, dn).forEach(x => U.add(x));
    Object.entries(nodes).forEach(([k, n]) => n.classList.toggle('on', U.has(k)));
    svg.querySelectorAll('.fv-e').forEach(e => e.classList.toggle('on', U.has(e.dataset.a) && U.has(e.dataset.b)));
    svg.querySelectorAll('.fv-bus').forEach(e => e.classList.toggle('on', U.has(e.dataset.n)));
    svg.querySelectorAll('.fv-dot').forEach(e => e.classList.toggle('on', true));
  }
  const focus = id => { cur = id; apply(); };
  const emit = id => {  // giữ hành vi cũ: bấm một khâu lọc danh sách doanh nghiệp niêm yết ở tab Tài chính ngành
    const n = id && nodeInfo[id], codes = n ? [...new Set([...(n[8] || []), ...(id === 'npk' ? MULTI : [])])] : null;
    document.dispatchEvent(new CustomEvent('vc:select', {detail: codes && codes.length ? {codes, label: n[6]} : {}}));
  };
  Object.entries(nodes).forEach(([id, n]) => {
    n.addEventListener('mouseenter', () => focus(id)); n.addEventListener('mouseleave', () => focus(pinned));
    n.addEventListener('focus', () => focus(id)); n.addEventListener('blur', () => focus(pinned));
    n.addEventListener('click', e => { if (e.target.closest('.fv-tk')) return; pinned = pinned === id ? null : id; focus(pinned); emit(pinned); });
  });

  // Tooltip mã niêm yết: tên và hoạt động từ dữ liệu doanh nghiệp, vị trí trong chuỗi từ chính sơ đồ.
  function showTip(b) {
    const t = b.dataset.t, note = NOTE[t] || '', i = note.indexOf(':'), name = i > 0 ? note.slice(0, i) : '', act = i > 0 ? note.slice(i + 1).trim() : note;
    tip.innerHTML = `<b>${t}</b>${name ? ` · ${esc(name)}` : ''}${act ? `<div><u>Sản phẩm</u> ${esc(act)}</div>` : ''}<div><u>Vị trí</u> ${esc((PLACE[t] || []).join('; '))}</div>${EXTRA[t] ? `<div><u>Đặc điểm</u> ${esc(EXTRA[t])}</div>` : ''}`;
    tip.hidden = false;
    const o = root.getBoundingClientRect(), r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left - o.left + r.width / 2 - w / 2, y = r.top - o.top - h - 8;
    if (y < 0) y = r.bottom - o.top + 8;
    tip.style.left = Math.max(0, Math.min(x, o.width - w)) + 'px'; tip.style.top = y + 'px';
  }
  wrap.querySelectorAll('.fv-tk').forEach(b => {
    b.addEventListener('mouseenter', () => showTip(b)); b.addEventListener('focus', () => showTip(b));
    b.addEventListener('mouseleave', () => { tip.hidden = true; }); b.addEventListener('blur', () => { tip.hidden = true; });
  });

  let tm = 0; const redraw = () => { clearTimeout(tm); tm = setTimeout(draw, 30); };  // setTimeout, không rAF: rAF đứng khi tab chạy nền
  new ResizeObserver(redraw).observe(wrap);
  document.fonts?.ready?.then(redraw);
  redraw();
  return root;
}
window.FertVC = {build};
})();
