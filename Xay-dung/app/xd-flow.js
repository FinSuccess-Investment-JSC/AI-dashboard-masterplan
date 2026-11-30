/* Xây dựng · Bản đồ dòng vốn và mô hình kiếm tiền (30/11/2026, người dùng gửi spec "Refactor UI/UX Bản đồ ngành & Chuỗi giá trị").
   Component dùng lại được (chỉ HTML, CSS Grid, inline SVG; không thư viện mới):
     XdFlow.capitalMap(cfg, hooks)   – CapitalFlowMap: SwimlaneDiagram (tuyến kinh tế × NGUỒN VỐN → CHỦ ĐẦU TƯ → NHÀ THẦU),
                                       FlowNode, FlowConnector (đổi theo chế độ Dòng vốn / Hợp đồng / Thi công), SupplierStrip,
                                       CompanyTicker (bấm: tô sáng tuyến + DetailPanel).
     XdFlow.modelView(cfg, hooks)    – ContractLifecycle + EconomicTimeline (4 track định tính), ProfitDriverTree,
                                       hàng chỉ số (số do xd-frame.js tính từ BCTC, không có số thì không vẽ),
                                       DriverTransmission, EconomicComparison.
   Dữ liệu (tuyến, nút, quan hệ, mã, driver) nằm trong XD_FLOW_CFG bên dưới; phần vẽ không biết gì về ngành.
   Quy tắc: không độ dày đường ngụ ý giá trị, không tỷ trọng tự đặt; độ dài thanh ở vòng đời hợp đồng chỉ là trình tự. */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const seg = (opts, cur, onPick, label) => {
  const g = el('div', 'xf-seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', label);
  opts.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === cur)); b.addEventListener('click', () => { [...g.children].forEach(x => x.setAttribute('aria-checked', String(x === b))); onPick(k); }); g.append(b); });
  return g;
};
const tickers = (list, color, attr = 'data-tk') => (list || []).map(t => `<button type="button" class="xf-tk" ${attr}="${esc(t)}" style="--c:${color}">${esc(t)}</button>`).join('');

/* ======================= CapitalFlowMap ======================= */
function capitalMap(C, hooks = {}) {
  const root = el('div', 'xf-map'); root.dataset.lane = 'all'; root.dataset.mode = 'money';
  const lanes = C.lanes, cols = C.cols;
  const bar = el('div', 'xf-bar');
  bar.append(seg([['all', 'Toàn ngành'], ...lanes.map(l => [l.id, l.short])], 'all', k => pickLane(k), 'Phân khúc'),
    seg(C.modes.map(m => [m.id, m.label]), 'money', k => pickMode(k), 'Chế độ hiển thị'));
  root.append(bar);

  // Lưới: cột tên tuyến | nút | nối | nút | nối | nút. Nút căn thẳng hàng giữa các tuyến.
  const grid = el('div', 'xf-grid'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', C.title);
  grid.append(el('div', 'xf-h xf-h0', ''));
  cols.forEach((c, i) => { if (i) grid.append(el('div', 'xf-h xf-hc', '')); grid.append(el('div', 'xf-h', esc(c))); });
  const conn = (lane, i) => {
    const d = el('div', 'xf-conn'); d.dataset.lane = lane.id; d.dataset.i = i;
    d.innerHTML = `<svg viewBox="0 0 60 16" preserveAspectRatio="none" aria-hidden="true"><line x1="2" y1="8" x2="52" y2="8"/><path class="xf-ah-r" d="M50 3 L58 8 L50 13 Z"/><path class="xf-ah-l" d="M10 3 L2 8 L10 13 Z"/></svg><small></small>`;
    return d;
  };
  const node = (lane, n) => {
    const d = el('div', 'xf-node'); d.dataset.lane = lane.id; d.dataset.node = n.id; d.tabIndex = 0; d.setAttribute('role', 'button');
    d.title = n.tip || n.desc || '';
    d.innerHTML = `<b>${esc(n.name)}</b>${n.desc ? `<span>${esc(n.desc)}</span>` : ''}${n.tk?.length ? `<div class="xf-tks">${tickers(n.tk, lane.color)}</div>` : ''}`;
    return d;
  };
  lanes.forEach(l => {
    const lab = el('div', 'xf-lane', `<i style="background:${l.color}"></i><b style="color:${l.color}">${esc(l.name)}</b><small>${esc(l.sub || '')}</small>`);
    lab.dataset.lane = l.id; lab.tabIndex = 0; lab.setAttribute('role', 'button'); lab.title = 'Chọn tuyến ' + l.name;
    lab.addEventListener('click', () => clickSeg(l.id));
    grid.append(lab);
    l.nodes.forEach((n, i) => { if (i) grid.append(conn(l, i)); grid.append(node(l, n)); });
    // Tuyến BOT / PPP: vòng khai thác chỉ hiện khi chọn riêng tuyến này.
    if (l.operate) {
      const lab2 = el('div', 'xf-lane xf-op', `<i style="background:${l.color}"></i><b style="color:${l.color}">Giai đoạn khai thác</b><small>${esc(l.operate.sub || '')}</small>`); lab2.dataset.lane = l.id; grid.append(lab2);
      l.operate.nodes.forEach((n, i) => { if (i) { const c = conn(l, 'op' + i); c.classList.add('xf-op'); c.querySelector('small').textContent = l.operate.links[i - 1] || ''; grid.append(c); } const d = node(l, n); d.classList.add('xf-op'); grid.append(d); });
    }
  });
  root.append(grid);

  // Tầng nhà cung cấp dùng chung (không nối riêng từng nhà thầu với từng nhóm vật liệu).
  const sup = el('div', 'xf-sup');
  sup.innerHTML = `<div class="xf-sup-h"><span class="xf-sup-ar" aria-hidden="true">↓</span><b>${esc(C.supplier.title)}</b><small class="xf-sup-m"></small></div>
    <div class="xf-sup-row">${C.supplier.groups.map(g => `<div class="xf-sg" data-sg="${esc(g.id)}" title="${esc(g.tip || '')}"><b>${esc(g.name)}</b>${g.tk?.length ? `<div class="xf-tks">${tickers(g.tk, C.supplier.color)}</div>` : `<span>${esc(g.desc || '')}</span>`}</div>`).join('')}</div>`;
  root.append(sup);

  const panel = el('div', 'xf-panel'); panel.setAttribute('aria-live', 'polite'); root.append(panel);
  if (C.legend) root.append(el('p', 'xf-legend', C.legend));

  let lane = 'all', mode = 'money', tk = null;
  const segBtns = () => bar.querySelector('.xf-seg');
  function clickSeg(k) { const b = segBtns().querySelector(`[data-k="${CSS.escape(k)}"]`); if (b) b.click(); }
  function pickLane(k) { lane = k; tk = null; render(); }
  function pickMode(k) { mode = k; render(); }
  function render() {
    root.dataset.lane = lane; root.dataset.mode = mode;
    const M = C.modes.find(m => m.id === mode);
    root.querySelectorAll('.xf-conn').forEach(c => {
      const l = lanes.find(x => x.id === c.dataset.lane); if (String(c.dataset.i).startsWith('op')) return;
      const i = +c.dataset.i, spec = (M.links[l.id] || [])[i - 1] || ['', 'off'];
      c.dataset.dir = spec[1]; c.querySelector('small').textContent = spec[0]; c.style.setProperty('--c', l.color);
    });
    root.querySelectorAll('.xf-conn.xf-op').forEach(c => { c.dataset.dir = 'r'; c.style.setProperty('--c', lanes.find(x => x.id === c.dataset.lane).color); });
    root.querySelector('.xf-sup-m').textContent = M.supplier || '';
    sup.dataset.dir = M.supDir || 'down';
    const rel = lane === 'all' ? null : new Set(lanes.find(l => l.id === lane).supply || []);
    sup.querySelectorAll('.xf-sg').forEach(g => g.classList.toggle('xf-dim', !!rel && !rel.has(g.dataset.sg)));
    root.querySelectorAll('.xf-tk').forEach(b => b.classList.toggle('xf-on', b.dataset.tk === tk));
    if (tk) { const info = C.tickers[tk] || {}; root.querySelectorAll('.xf-node,.xf-lane,.xf-conn').forEach(n => n.classList.toggle('xf-dim', !(info.lanes || []).includes(n.dataset.lane))); }
    else root.querySelectorAll('.xf-node,.xf-lane,.xf-conn').forEach(n => n.classList.remove('xf-dim'));
    panel.innerHTML = tk ? tickerPanel(tk) : lanePanel(lane, M);
  }
  function lanePanel(id, M) {
    if (id === 'all') return `<div class="xf-p-grid">${C.overview.map(([t, d]) => `<div><h4>${esc(t)}</h4><p>${d}</p></div>`).join('')}</div><p class="xf-p-mode"><b>${esc(M.label)}:</b> ${esc(M.note)}</p>`;
    const l = lanes.find(x => x.id === id);
    return `<div class="xf-p-head" style="--c:${l.color}"><b>${esc(l.name)}</b><span>${esc(l.mech)}</span></div>
      <div class="xf-p-grid">${l.detail.map(([t, items]) => `<div><h4>${esc(t)}</h4><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
      ${l.note ? `<p class="xf-p-note">${l.note}</p>` : ''}<p class="xf-p-mode"><b>${esc(M.label)}:</b> ${esc(M.note)}</p>`;
  }
  function tickerPanel(t) {
    const i = C.tickers[t] || {}, go = i.href && hooks.link ? hooks.link('Số liệu doanh nghiệp', i.href) : '';
    return `<div class="xf-p-head" style="--c:${i.color || '#1D2678'}"><b>${esc(t)}</b><span>${esc(i.name || '')}</span><button type="button" class="xf-x" aria-label="Bỏ chọn mã">×</button></div>
      <div class="xf-p-grid"><div><h4>Vai trò trong chuỗi</h4><p>${esc(i.role || '')}</p></div><div><h4>Biến số lợi nhuận</h4><ul>${(i.drivers || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      ${i.note ? `<p class="xf-p-note">${esc(i.note)}</p>` : ''}${go ? `<p class="xf-p-go">${go}</p>` : ''}`;
  }
  root.addEventListener('click', e => {
    if (e.target.closest('.xf-x')) { tk = null; render(); return; }
    const b = e.target.closest('.xf-tk'); if (b) { e.stopPropagation(); tk = tk === b.dataset.tk ? null : b.dataset.tk; render(); return; }
    const n = e.target.closest('.xf-node'); if (n && lane === 'all') clickSeg(n.dataset.lane);
  });
  root.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const n = e.target.closest('.xf-node,.xf-lane'); if (n) { e.preventDefault(); n.click(); } });
  render();
  return root;
}

/* ======================= Mô hình kiếm tiền ======================= */
function modelView(M, hooks = {}) {
  const root = el('div', 'xf-model');
  let cur = M.models[0].id, drv = null;
  const top = el('div', 'xf-bar');
  top.append(seg(M.models.map(m => [m.id, m.label]), cur, k => { cur = k; drv = null; render(); }, 'Mô hình nhà thầu'));
  const tks = el('div', 'xf-mtks'); top.append(tks); root.append(top);

  // ContractLifecycle + EconomicTimeline (trái) · ProfitDriverTree (phải); hẹp thì xếp dọc.
  const duo = el('div', 'xf-duo'); root.append(duo);
  const life = el('section', 'xf-life'); duo.append(life);
  life.innerHTML = `<h4 class="xf-t">Vòng đời hợp đồng xây dựng</h4>
    <ol class="xf-chev">${M.stages.map((s, i) => `<li><button type="button" data-st="${i}"><small>${String(i + 1).padStart(2, '0')}</small>${esc(s.name)}</button></li>`).join('')}</ol>
    <div class="xf-tracks">${M.tracks.map(t => `<div class="xf-tr" data-tr="${esc(t.id)}"><span class="xf-tr-l">${esc(t.label)}</span><div class="xf-tr-b">${t.spans.map(([a, b, txt, cls]) => `<i class="${cls || ''}" style="grid-column:${a + 1} / ${b + 1};--c:${t.color}" title="${esc(txt || '')}">${txt ? `<em>${esc(txt)}</em>` : ''}</i>`).join('')}</div></div>`).join('')}
      <div class="xf-tr xf-wc"><span class="xf-tr-l"></span><div class="xf-tr-b"><i style="grid-column:${M.wc[0] + 1} / ${M.wc[1] + 1}"></i><em style="grid-column:${M.wc[0] + 1} / ${M.wc[1] + 1}">${esc(M.wc[2])}</em></div></div></div>
    <div class="xf-st-panel" aria-live="polite"></div>
    <p class="xf-cap">${esc(M.lifeNote)}</p>`;
  const tree = el('section', 'xf-tree'); duo.append(tree);
  tree.innerHTML = `<h4 class="xf-t">Cơ chế tạo lợi nhuận của nhà thầu</h4>
    <div class="xf-bl">${M.backlogEq.map(([op, t]) => `<span><em>${esc(op)}</em>${esc(t)}</span>`).join('')}</div>
    ${M.tree.map(r => `<div class="xf-trow ${r.cls || ''}">${r.items.map(([id, op, t]) => `<div class="xf-tn" data-tn="${esc(id)}">${op ? `<em>${esc(op)}</em>` : ''}${esc(t)}</div>`).join('')}</div>${r.arrow ? '<div class="xf-tarrow" aria-hidden="true">↓</div>' : ''}`).join('')}
    <p class="xf-cap">${esc(M.treeNote)}</p>`;

  const kpis = el('div', 'xf-kpis'); root.append(kpis);
  const drivers = el('div', 'xf-drivers'); root.append(drivers);
  const trans = el('section', 'xf-trans'); root.append(trans);
  trans.innerHTML = `<h4 class="xf-t">Biến số ngành truyền vào nhà thầu thế nào?</h4><div class="xf-chips">${M.transmission.map(t => `<button type="button" data-v="${esc(t.id)}">${esc(t.label)}</button>`).join('')}</div><div class="xf-chain" aria-live="polite"></div>`;
  const cmp = el('section', 'xf-cmp'); root.append(cmp);
  cmp.innerHTML = `<h4 class="xf-t">Hai mô hình khác nhau ở đâu?</h4><div class="tablewrap" data-no-fold><table class="xd-t" data-no-fold><thead><tr><th></th>${M.models.map(m => `<th data-m="${esc(m.id)}">${esc(m.label)}</th>`).join('')}</tr></thead><tbody>${M.compare.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map((x, i) => `<td data-m="${esc(M.models[i].id)}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (M.source) root.append(el('div', 'pw-src', M.source));

  function stage(i) {
    life.querySelectorAll('.xf-chev button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.st === i)));
    const s = M.stages[i], p = life.querySelector('.xf-st-panel');
    p.innerHTML = i == null ? '' : `<div><h5>${esc(s.name)}</h5><ul>${s.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="xf-st-k"><small>Chỉ tiêu theo dõi</small><b>${esc(s.kpi)}</b></div>`;
  }
  life.querySelector('.xf-chev').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.st; stage(b.getAttribute('aria-pressed') === 'true' ? null : i); });
  trans.querySelector('.xf-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; drv = drv === b.dataset.v ? null : b.dataset.v; render(); });

  function render() {
    const m = M.models.find(x => x.id === cur);
    root.dataset.model = cur;
    tks.innerHTML = `<small>Doanh nghiệp tham chiếu</small>${m.tickers.map(t => `<span class="xf-tk" style="--c:${m.color}">${esc(t)}</span>`).join('')}${m.mixedNote ? `<small class="xf-mix">${esc(m.mixedNote)}</small>` : ''}`;
    const K = (hooks.kpis ? hooks.kpis(cur) : []).filter(Boolean);
    kpis.hidden = !K.length;
    kpis.innerHTML = K.map(k => `<div class="xf-kpi"><small>${esc(k.label)}</small><b>${esc(k.value)}<span>${esc(k.unit || '')}</span></b>${k.delta ? `<em>${esc(k.delta)}</em>` : ''}<p>${esc(k.sub || '')}</p></div>`).join('');
    drivers.innerHTML = [['Động lực doanh thu', m.revenue], ['Động lực biên lợi nhuận', m.margin], ['Động lực dòng tiền', m.cash]].map(([t, l]) => `<div><h5>${esc(t)}</h5><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('') + `<p class="xf-ins">${esc(m.insight)}</p>`;
    cmp.querySelectorAll('[data-m]').forEach(c => c.classList.toggle('xf-cur', c.dataset.m === cur));
    // Truyền dẫn: tô sáng giai đoạn vòng đời + nút cây lợi nhuận liên quan.
    const t = M.transmission.find(x => x.id === drv);
    trans.querySelectorAll('.xf-chips button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === drv)));
    life.querySelectorAll('.xf-chev li').forEach((li, i) => li.classList.toggle('xf-hit', !!t && t.stages.includes(i)));
    tree.querySelectorAll('.xf-tn').forEach(n => n.classList.toggle('xf-hit', !!t && t.tree.includes(n.dataset.tn)));
    trans.querySelector('.xf-chain').innerHTML = t ? `<ol>${t.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p class="xf-who"><b>Nhóm chịu tác động trực tiếp hơn:</b> ${esc(t.who[cur] || t.who.all || '')}</p>${t.link && hooks.link ? `<p class="xf-p-go">${hooks.link(t.link[0], t.link[1])}</p>` : ''}` : `<p class="xf-cap">Chọn một biến số để xem cơ chế truyền dẫn; giai đoạn hợp đồng và khoản mục lợi nhuận liên quan được tô sáng.</p>`;
  }
  render();
  return root;
}

/* ======================= Cấu hình ngành Xây dựng ======================= */
const COL = {pub: '#2938A8', priv: '#2a9fa3', bot: '#861C52', sup: '#b8801f'};
window.XD_FLOW_CFG = {
  map: {
    title: 'Bản đồ dòng vốn ngành xây dựng',
    cols: ['NGUỒN VỐN', 'CHỦ ĐẦU TƯ', 'NHÀ THẦU'],
    modes: [
      {id: 'money', label: 'Dòng vốn', note: 'Mũi tên là chiều tiền đi: nguồn vốn → chủ đầu tư → nhà thầu → nhà cung cấp. Độ dày đường không thể hiện quy mô vốn.',
        links: {pub: [['giao kế hoạch vốn, giải ngân', 'r'], ['thanh toán theo nghiệm thu, tạm ứng', 'r']], priv: [['góp vốn, vay, tiền khách trả theo tiến độ', 'r'], ['thanh toán theo hợp đồng', 'r']], bot: [['vốn chủ, vay dự án, vốn nhà nước nếu có', 'r'], ['thanh toán xây lắp', 'r']]},
        supplier: 'nhà thầu thanh toán tiền vật liệu, thầu phụ', supDir: 'down'},
      {id: 'contract', label: 'Hợp đồng', note: 'Quan hệ ký kết: chủ đầu tư ký với tổng thầu; tổng thầu ký với thầu phụ và nhà cung cấp. Cấp vốn ngân sách, vay ngân hàng không phải hợp đồng xây dựng (nét đứt).',
        links: {pub: [['quyết định giao vốn (không phải hợp đồng xây dựng)', 'off'], ['hợp đồng thi công qua đấu thầu', 'both']], priv: [['vay, phát hành (không phải hợp đồng xây dựng)', 'off'], ['hợp đồng tổng thầu', 'both']], bot: [['hợp đồng dự án PPP với cơ quan nhà nước; vay dự án', 'off'], ['hợp đồng thi công', 'both']]},
        supplier: 'tổng thầu ký hợp đồng với thầu phụ, nhà cung cấp', supDir: 'both'},
      {id: 'build', label: 'Hoạt động thi công', note: 'Chiều công việc: nhà cung cấp giao vật liệu cho nhà thầu, nhà thầu thi công và bàn giao công trình cho chủ đầu tư.',
        links: {pub: [['', 'off'], ['bàn giao hạng mục, công trình', 'l']], priv: [['', 'off'], ['bàn giao công trình', 'l']], bot: [['', 'off'], ['bàn giao công trình để khai thác', 'l']]},
        supplier: 'vật liệu, thầu phụ cung ứng cho nhà thầu', supDir: 'up'}
    ],
    lanes: [
      {id: 'pub', short: 'Đầu tư công', name: 'Đầu tư công', sub: 'hạ tầng bằng vốn ngân sách', color: COL.pub, supply: ['stone', 'asphalt', 'cement', 'steel', 'subcon'],
        mech: 'Ngân sách → chủ đầu tư, ban quản lý dự án → nhà thầu hạ tầng → nhà cung cấp, thầu phụ',
        nodes: [{id: 'nsnn', name: 'Ngân sách nhà nước', desc: 'Trung ương, địa phương'}, {id: 'pmu', name: 'Chủ đầu tư công', desc: 'Cơ quan được giao, ban QLDA'}, {id: 'ginfra', name: 'Nhà thầu hạ tầng', desc: 'Cầu đường, sân bay, nền móng', tk: ['VCG', 'FCN', 'DPG', 'C4G', 'LCG']}],
        detail: [['Nguồn vốn', ['Ngân sách trung ương, địa phương', 'Các nguồn vốn đầu tư công khác theo kế hoạch']], ['Chủ đầu tư', ['Cơ quan được giao quản lý dự án', 'Ban quản lý dự án, đại diện chủ đầu tư']], ['Động lực kinh tế', ['Kế hoạch vốn và tiến độ giải ngân', 'Giá trị hợp đồng ký mới, backlog', 'Giải phóng mặt bằng, nguồn cung vật liệu', 'Tiến độ thi công và nghiệm thu']]]},
      {id: 'priv', short: 'Tư nhân', name: 'Xây dựng tư nhân', sub: 'nhà ở, thương mại, nhà xưởng', color: COL.priv, supply: ['cement', 'steel', 'glass', 'stone', 'subcon'],
        mech: 'Vốn chủ, vốn huy động → chủ đầu tư tư nhân → tổng thầu → nhà cung cấp, thầu phụ',
        nodes: [{id: 'equity', name: 'Vốn chủ, vốn vay', desc: 'Tín dụng, trái phiếu, khách trả theo tiến độ'}, {id: 'dev', name: 'Chủ đầu tư tư nhân', desc: 'BĐS, KCN, nhà máy FDI'}, {id: 'gcivil', name: 'Tổng thầu xây dựng', desc: 'Dân dụng, nhà xưởng', tk: ['CTD', 'HBC']}],
        detail: [['Nguồn vốn', ['Vốn chủ sở hữu', 'Tín dụng ngân hàng, trái phiếu', 'Tiền người mua nhà trả theo tiến độ dự án']], ['Chủ đầu tư', ['Bất động sản nhà ở, thương mại', 'Khu công nghiệp, nhà máy FDI', 'Công trình sản xuất kinh doanh']], ['Động lực kinh tế', ['Dự án khởi công mới', 'Năng lực tài chính chủ đầu tư', 'Giá trúng thầu, giá trị hợp đồng', 'Khả năng thu hồi công nợ']]],
        note: 'Người mua nhà, khách thuê tạo dòng tiền cho dự án qua chủ đầu tư; họ không ký hợp đồng trực tiếp với tổng thầu.'},
      {id: 'bot', short: 'BOT / PPP', name: 'BOT / PPP', sub: 'nhà đầu tư tư nhân làm hạ tầng', color: COL.bot, supply: ['stone', 'asphalt', 'cement', 'steel', 'subcon'],
        mech: 'Giai đoạn đầu tư: vốn chủ + vay dự án (+ vốn nhà nước nếu có) → doanh nghiệp dự án → nhà thầu. Giai đoạn khai thác: người sử dụng trả phí → doanh nghiệp dự án → vận hành, trả nợ, cổ đông',
        nodes: [{id: 'botcap', name: 'Vốn chủ, vay dự án', desc: 'Vốn nhà nước tham gia nếu có'}, {id: 'spv', name: 'Doanh nghiệp dự án BOT / PPP', desc: 'Nhà đầu tư lập để làm dự án', tk: ['HHV', 'CII', 'HUT']}, {id: 'gbot', name: 'Nhà thầu thi công', desc: 'Hầm, cao tốc, cầu', tk: ['HHV']}],
        operate: {sub: 'chỉ dự án có thu phí trực tiếp', nodes: [{id: 'user', name: 'Người sử dụng công trình', desc: 'Xe qua trạm'}, {id: 'spv2', name: 'Doanh nghiệp dự án', desc: 'Thu phí, vận hành', tk: ['HHV', 'CII', 'HUT']}, {id: 'out', name: 'Chi phí vận hành, trả nợ, cổ đông', desc: 'Đến hết thời gian thu phí'}], links: ['phí sử dụng đường bộ', 'trả nợ vay, chia lợi nhuận']},
        detail: [['Vai trò cần tách', ['Nhà đầu tư dự án và doanh nghiệp dự án', 'Nhà thầu thi công', 'Đơn vị vận hành', 'Người sử dụng công trình']], ['Lợi nhuận khác nhau', ['Thi công: biên xây lắp theo hợp đồng', 'Khai thác: lưu lượng xe, mức phí, lãi vay nợ dự án']], ['Động lực kinh tế', ['Lưu lượng xe, mức phí, thời gian thu phí', 'Chi phí vốn của nợ dự án', 'Hợp đồng dự án và cơ chế chia sẻ doanh thu']]],
        note: 'Một doanh nghiệp có thể vừa là nhà đầu tư vừa là nhà thầu (HHV) nhưng hai mảng có cách kiếm tiền khác nhau. Không phải dự án PPP nào cũng thu phí trực tiếp từ người sử dụng.'}
    ],
    supplier: {title: 'Hệ sinh thái nhà cung cấp và thầu phụ', color: COL.sup, groups: [
      {id: 'cement', name: 'Xi măng', tk: ['HT1', 'BCC']}, {id: 'stone', name: 'Đá, cát', tk: ['VLB', 'KSB', 'DHA']}, {id: 'asphalt', name: 'Nhựa đường', tk: ['PLC']},
      {id: 'glass', name: 'Kính, gạch, sứ', tk: ['VGC']}, {id: 'steel', name: 'Thép xây dựng', desc: 'xem dashboard Thép'}, {id: 'subcon', name: 'Thầu phụ', desc: 'Nền móng, cơ điện, hoàn thiện'}]},
    legend: 'Khi chọn một tuyến, nhóm vật liệu ít liên quan trực tiếp đến loại công trình của tuyến đó được làm mờ; đây là mức liên quan định tính, không phải tỷ trọng tiêu thụ. Mã niêm yết theo danh sách 17 doanh nghiệp đang theo dõi.',
    overview: [
      ['Ai cấp vốn', 'Ngân sách nhà nước cho đầu tư công; vốn chủ, tín dụng, trái phiếu cho dự án tư nhân và BOT; người mua nhà trả theo tiến độ qua chủ đầu tư.'],
      ['Ai ký hợp đồng và trả tiền', 'Chủ đầu tư (ban QLDA, chủ đầu tư tư nhân, doanh nghiệp dự án BOT) ký với tổng thầu và thanh toán theo nghiệm thu, kèm tạm ứng.'],
      ['Ai nhận dòng vốn', 'Nhà thầu hạ tầng (VCG, FCN, DPG, C4G, LCG), tổng thầu dân dụng (CTD, HBC), nhà đầu tư BOT (HHV, CII, HUT); sau đó nhà cung cấp vật liệu và thầu phụ.'],
      ['Ai thu tiền ở đâu', 'Nhà thầu thu theo nghiệm thu; doanh nghiệp dự án BOT thu phí qua trạm trong giai đoạn khai thác; nhà cung cấp thu khi giao hàng.']]
  },
  // Mã → vai trò; lanes để tô sáng tuyến. href: dữ liệu doanh nghiệp đang có (xd-frame dịch thành link).
  tickers: {},
  model: {
    models: [
      {id: 'infra', label: 'Nhà thầu hạ tầng', color: COL.pub, tickers: ['VCG', 'FCN', 'DPG', 'C4G', 'LCG'], mixedNote: 'VCG, DPG, LCG có thêm mảng bất động sản, năng lượng: số hợp nhất gồm mảng khác',
        revenue: ['Kế hoạch vốn đầu tư công', 'Giá trị trúng thầu, backlog', 'Tiến độ giải phóng mặt bằng', 'Tiến độ thi công'],
        margin: ['Giá đá, cát, nhựa đường', 'Giá xi măng, thép', 'Chi phí máy, cự ly vận chuyển vật liệu', 'Mỏ vật liệu được phép khai thác', 'Điều khoản điều chỉnh giá hợp đồng'],
        cash: ['Tạm ứng', 'Nghiệm thu, hồ sơ thanh toán', 'Giải ngân của chủ đầu tư', 'Công nợ chủ đầu tư, nhu cầu vốn lưu động'],
        insight: 'Đầu tư công tăng chỉ thành doanh thu của nhà thầu khi doanh nghiệp có hợp đồng và đủ điều kiện thi công; lợi nhuận còn tùy giá trúng thầu, chi phí thực tế, cơ chế điều chỉnh giá và khả năng thu tiền.'},
      {id: 'civil', label: 'Nhà thầu dân dụng & nhà xưởng', color: COL.priv, tickers: ['CTD', 'HBC'],
        revenue: ['Dự án bất động sản khởi công mới', 'Nhu cầu nhà máy, nhà xưởng; FDI giải ngân', 'Giá trị hợp đồng ký mới, backlog', 'Tiến độ thi công'],
        margin: ['Giá trúng thầu, cơ cấu dự án', 'Chi phí vật liệu, nhân công, thầu phụ', 'Năng suất thi công', 'Điều khoản hợp đồng'],
        cash: ['Năng lực tài chính chủ đầu tư', 'Điều khoản thanh toán', 'Phải thu, chi phí dở dang', 'Khoản giữ lại bảo hành, dự phòng nợ khó đòi'],
        insight: 'Nhà thầu dân dụng có thể ghi nhận doanh thu, lợi nhuận nhưng vẫn chịu áp lực dòng tiền nếu chủ đầu tư chậm thanh toán hoặc doanh nghiệp phải ứng trước chi phí thi công.'}
    ],
    stages: [
      {name: 'Trúng thầu', items: ['Ký hợp đồng, hình thành backlog', 'Xác định giá trị hợp đồng', 'Điều khoản thanh toán, cơ chế điều chỉnh giá'], kpi: 'Giá trị hợp đồng ký mới, backlog'},
      {name: 'Huy động', items: ['Nhận tạm ứng nếu hợp đồng quy định', 'Huy động nhân công, máy móc', 'Chuẩn bị vật liệu, tổ chức công trường'], kpi: 'Tạm ứng, nhu cầu vốn lưu động'},
      {name: 'Thi công', items: ['Phát sinh chi phí, thực hiện khối lượng', 'Backlog chuyển thành doanh thu khi đủ điều kiện ghi nhận', 'Hình thành dở dang hoặc phải thu tùy hợp đồng, phương pháp kế toán'], kpi: 'Sản lượng thi công, chi phí, biên lợi nhuận'},
      {name: 'Nghiệm thu', items: ['Xác nhận khối lượng thực hiện', 'Hoàn thiện hồ sơ thanh toán', 'Xác định quyền thu tiền theo hợp đồng'], kpi: 'Khối lượng nghiệm thu, công nợ'},
      {name: 'Thu tiền', items: ['Thu theo tiến độ, thu hồi công nợ', 'Thanh toán nhà cung cấp', 'Giải phóng vốn lưu động; khoản giữ lại bảo hành theo hợp đồng'], kpi: 'CFO, số ngày phải thu, lợi nhuận chuyển thành tiền'}
    ],
    // spans: [cột bắt đầu, cột kết thúc] trên lưới 10 ô (mỗi giai đoạn 2 ô); chỉ là trình tự, không phải thời gian.
    tracks: [
      {id: 'backlog', label: 'Backlog', color: '#1D2678', spans: [[0, 10, 'giảm dần khi thực hiện', 'xf-fade']]},
      {id: 'rev', label: 'Doanh thu', color: '#2938A8', spans: [[4, 8, 'ghi nhận theo tiến độ, nhiều lần']]},
      {id: 'cost', label: 'Chi phí', color: '#c0392b', spans: [[2, 8, 'vật liệu, nhân công, máy, thầu phụ']]},
      {id: 'cash', label: 'Dòng tiền', color: '#2a9fa3', spans: [[2, 3, 'tạm ứng'], [6, 10, 'thanh toán, thu nợ, bảo hành']]}
    ],
    wc: [3, 8, 'Vốn lưu động bị chiếm dụng: chi phí đã chi trước khi tiền về'],
    lifeNote: 'Sơ đồ định tính về trình tự và sự chồng lấn; độ dài thanh không thể hiện số tháng hay giá trị. Doanh thu, nghiệm thu, thanh toán diễn ra nhiều lần trong quá trình thi công.',
    backlogEq: [['', 'Backlog đầu kỳ'], ['+', 'hợp đồng ký mới'], ['−', 'giá trị đã thực hiện'], ['±', 'điều chỉnh'], ['=', 'backlog cuối kỳ']],
    tree: [
      {items: [['backlog', '', 'Backlog'], ['progress', '', 'Tiến độ'], ['done', '', 'Giá trị thực hiện']], arrow: true},
      {cls: 'xf-key', items: [['rev', '', 'Doanh thu xây dựng']], arrow: true},
      {cls: 'xf-cost', items: [['mat', '−', 'Vật liệu'], ['labor', '−', 'Nhân công'], ['mach', '−', 'Máy, thầu phụ'], ['ovh', '−', 'Chi phí chung']], arrow: true},
      {cls: 'xf-key', items: [['gross', '=', 'Lãi gộp công trình']], arrow: true},
      {cls: 'xf-cost', items: [['opex', '−', 'Chi phí quản lý, hoạt động'], ['fin', '−', 'Chi phí tài trợ vốn']], arrow: true},
      {cls: 'xf-end', items: [['pbt', '=', 'Lợi nhuận trước thuế lõi']]}
    ],
    treeNote: 'Sơ đồ giản lược, không phải đối chiếu đầy đủ BCTC; lãi vay đã vốn hóa hoặc nằm trong giá vốn không trừ thêm lần nữa.',
    transmission: [
      {id: 'disb', label: 'Giải ngân đầu tư công tăng', stages: [3, 4], tree: ['rev'], steps: ['Tiến độ thanh toán công trình có thể cải thiện', 'Nhà thầu có điều kiện đẩy nhanh thi công nếu không vướng mặt bằng, vật liệu', 'Doanh thu, CFO hoặc vốn lưu động có thể cải thiện'], who: {infra: 'nhà thầu hạ tầng có hợp đồng vốn ngân sách', civil: 'ít trực tiếp với tổng thầu dân dụng'}},
      {id: 'starts', label: 'Dự án tư nhân khởi công tăng', stages: [0], tree: ['backlog'], steps: ['Nhiều gói thầu tổng thầu được mời', 'Hợp đồng ký mới và backlog có thể tăng', 'Doanh thu tăng theo tiến độ ở các kỳ sau'], who: {civil: 'tổng thầu dân dụng, nhà xưởng', infra: 'ít trực tiếp với nhà thầu hạ tầng'}},
      {id: 'stone', label: 'Giá đá, cát tăng', stages: [2], tree: ['mat', 'gross'], steps: ['Chi phí vật liệu tăng', 'Giá thành công trình tăng', 'Biên gộp chịu áp lực nếu hợp đồng không được điều chỉnh giá'], who: {infra: 'nhà thầu cầu đường dùng nhiều đá, cát', civil: 'tổng thầu dân dụng (bê tông, vữa)'}, link: ['Rổ giá vật liệu nhà thầu đường', '?section=infra&g=infra-cost#mt2']},
      {id: 'steel', label: 'Giá thép tăng', stages: [2], tree: ['mat', 'gross'], steps: ['Chi phí vật liệu tăng', 'Giá thành công trình tăng', 'Biên gộp chịu áp lực nếu không được điều chỉnh giá'], who: {all: 'cả hai nhóm; mức tác động tùy cơ cấu công trình và điều khoản hợp đồng'}},
      {id: 'asphalt', label: 'Giá nhựa đường tăng', stages: [2], tree: ['mat', 'gross'], steps: ['Chi phí lớp mặt đường tăng', 'Giá thành công trình đường tăng', 'Biên gộp chịu áp lực nếu không được điều chỉnh giá'], who: {infra: 'nhà thầu làm đường', civil: 'ít liên quan'}, link: ['Rổ giá vật liệu nhà thầu đường', '?section=infra&g=infra-cost#mt2']},
      {id: 'rate', label: 'Lãi suất tăng', stages: [1, 4], tree: ['fin'], steps: ['Chi phí vay vốn lưu động tăng', 'Chi phí tài trợ vốn tăng', 'Lợi nhuận trước thuế giảm nếu nợ vay lớn; chủ đầu tư tư nhân cũng chậm triển khai dự án mới'], who: {all: 'doanh nghiệp vay ngắn hạn nhiều để ứng trước chi phí thi công'}},
      {id: 'late', label: 'Chủ đầu tư chậm thanh toán', stages: [3, 4], tree: ['fin'], steps: ['Phải thu tăng', 'Vốn lưu động bị chiếm dụng', 'Nhu cầu vay ngắn hạn tăng', 'Chi phí lãi vay và rủi ro thu hồi công nợ tăng'], who: {civil: 'tổng thầu dân dụng phụ thuộc chủ đầu tư tư nhân', infra: 'nhà thầu hạ tầng khi giải ngân chậm'}, link: ['Phải thu, ứng trước', '?fin=fin&g=cash#mt14']}
    ],
    compare: [
      ['Nguồn cầu', 'Đầu tư công, hạ tầng', 'BĐS, KCN, nhà máy'],
      ['Động lực doanh thu', 'Backlog, tiến độ', 'Hợp đồng mới, tiến độ'],
      ['Động lực biên', 'Vật liệu, máy thi công', 'Giá thầu, nhân công, thầu phụ'],
      ['Rủi ro triển khai', 'Mặt bằng, vật liệu', 'Pháp lý, vốn chủ đầu tư'],
      ['Động lực dòng tiền', 'Nghiệm thu, giải ngân', 'Thanh toán của chủ đầu tư'],
      ['Chỉ tiêu trọng tâm', 'Backlog, biên gộp, CFO', 'Backlog, phải thu, CFO']
    ]
  }
};
// Vai trò từng mã (ghép với nhóm ở data/construction-financials: companies[].note).
const T = window.XD_FLOW_CFG.tickers, add = (codes, o) => codes.forEach(c => { T[c] = {...o, ...(o.per?.[c] || {})}; delete T[c].per; });
add(['VCG', 'FCN', 'DPG', 'C4G', 'LCG'], {lanes: ['pub'], color: COL.pub, href: '?fin=companies&m=infra#mt14', role: 'Nhà thầu hạ tầng: nhận thanh toán từ chủ đầu tư công theo nghiệm thu.', drivers: ['Hợp đồng ký mới, backlog', 'Giá đá, nhựa đường, xi măng, thép so đơn giá hợp đồng', 'Tạm ứng, nghiệm thu, công nợ chủ đầu tư'],
  per: {VCG: {name: 'Vinaconex', note: 'Kèm bất động sản, đầu tư: số hợp nhất gồm mảng khác.'}, FCN: {name: 'Fecon', role: 'Nhà thầu nền móng, công trình ngầm, hạ tầng.'}, DPG: {name: 'Đạt Phương', note: 'Kèm thủy điện, bất động sản: số hợp nhất gồm mảng khác.'}, C4G: {name: 'Cienco4'}, LCG: {name: 'Lizen', note: 'Kèm bất động sản, năng lượng: số hợp nhất gồm mảng khác.'}}});
add(['CTD', 'HBC'], {lanes: ['priv'], color: COL.priv, href: '?fin=companies&m=civil#mt14', role: 'Tổng thầu dân dụng, nhà xưởng: ký hợp đồng với chủ đầu tư tư nhân, nhận thanh toán theo tiến độ.', drivers: ['Dự án khởi công mới, hợp đồng ký mới', 'Giá trúng thầu so chi phí vật liệu, nhân công, thầu phụ', 'Năng lực thanh toán của chủ đầu tư'],
  per: {CTD: {name: 'Coteccons', note: 'Năm tài chính 1/7–30/6.'}, HBC: {name: 'Hòa Bình'}}});
add(['HHV', 'CII', 'HUT'], {lanes: ['bot'], color: COL.bot, role: 'Nhà đầu tư dự án BOT: thu phí trong giai đoạn khai thác để trả nợ vay dự án.', drivers: ['Lưu lượng xe, mức phí', 'Lãi vay trên nợ dự án', 'Thời gian thu phí còn lại'],
  per: {HHV: {name: 'Đèo Cả', role: 'Vừa là nhà đầu tư BOT vừa thi công hầm, cao tốc; thu phí 9T/2026 chiếm 61% doanh thu (bản tin IR Q3/2026).', drivers: ['Lưu lượng xe, mức phí', 'Hợp đồng xây lắp ký mới', 'Lãi vay nợ dự án']}, CII: {name: 'Hạ tầng Kỹ thuật TP.HCM', note: 'Kèm bất động sản, nước, xây lắp.'}, HUT: {name: 'Tasco', note: 'Kèm thu phí không dừng, bất động sản, phân phối ô tô.'}}});
add(['HT1', 'BCC'], {lanes: ['pub', 'priv', 'bot'], color: COL.sup, href: '?fin=companies&m=materials#mt14', role: 'Nhà sản xuất xi măng: bán cho nhà thầu, đại lý; một phần xuất khẩu.', drivers: ['Sản lượng tiêu thụ, giá bán', 'Giá than, điện, clinker']});
add(['VLB', 'KSB', 'DHA'], {lanes: ['pub', 'priv', 'bot'], color: COL.sup, href: '?fin=companies&m=materials#mt14', role: 'Khai thác đá xây dựng: bán cho nhà thầu, trạm trộn.', drivers: ['Giá bán đá', 'Trữ lượng, giấy phép mỏ, phí cấp quyền khai thác']});
add(['PLC'], {lanes: ['pub', 'bot'], color: COL.sup, href: '?fin=companies&m=materials#mt14', role: 'Phân phối nhựa đường (kèm hóa chất, dầu nhờn): bán cho nhà thầu làm đường.', drivers: ['Giá nhựa đường quốc tế', 'Khối lượng thi công đường']});
add(['VGC'], {lanes: ['priv'], color: COL.sup, href: '?fin=companies&m=materials#mt14', role: 'Kính, gạch, sứ cho công trình dân dụng; kèm khu công nghiệp.', drivers: ['Sản lượng nhà ở, công trình dân dụng', 'Giá khí, điện'], note: 'Số hợp nhất gồm mảng khu công nghiệp.'});

window.XdFlow = {capitalMap, modelView};
})();
