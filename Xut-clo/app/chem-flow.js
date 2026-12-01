/* ChemFlow — sơ đồ chuyển hóa hóa chất dùng chung (30/11/2026, dựng cho P4 – Xút – Clo; dùng lại được cho ngành có nhiều công đoạn chuyển hóa).
   Không ảnh, không thư viện ngoài: lưới CSS (cột = công đoạn, hàng = vị trí trong tuyến) + lớp SVG vẽ đường nối góc vuông có mũi tên.

   ChemFlow.mount(host, cfg) → api {setMode, highlight(ids, cls), clear(), redraw(), node(id)}
   cfg = {
     cols: ['Nguyên liệu', …],                         // nhãn cột
     lanes: [{id, label, row, color}],                  // dải tiêu đề tuyến, chiếm cả hàng `row`
     nodes: [{id, col, row, span?, kind, label, formula?, sub?, kpi?, tickers?: [{t, st}], modes?: ['all','p4',…], data?}],
             kind: input | aux | tech | core | product | integ | market   (quyết định cỡ, màu)
     edges: [{from, to, type: main|aux|integ, status: op|plan, lane?}],   // plan → nét đứt
     mode: 'all',
     onNode(node, el), onHover(node|null)
   }
   Đường nối: nguồn bên trái đích → ra cạnh phải nguồn, gấp góc ở khe cột, vào cạnh trái đích; cùng cột → vòng bên phải.
   Hover một node: sáng các node phía trước và phía sau theo đường nối, mờ phần còn lại. */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

function mount(host, cfg) {
  const root = document.createElement('div'); root.className = 'cf';
  const scroll = document.createElement('div'); scroll.className = 'cf-scroll';
  const grid = document.createElement('div'); grid.className = 'cf-grid';
  grid.style.setProperty('--cf-cols', cfg.cols.length);
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'cf-svg'); svg.setAttribute('aria-hidden', 'true');
  grid.append(svg);
  // cfg.heads = [{label, span}] (02/12/2026): tiêu đề nhóm cột trải nhiều cột lưới (Nguyên liệu → Sản xuất → Thành phẩm → Hạ nguồn).
  if (cfg.heads) { let c0 = 1; cfg.heads.forEach(hd => { const h = document.createElement('div'); h.className = 'cf-colh'; h.style.gridColumn = `${c0} / span ${hd.span || 1}`; h.textContent = hd.label; grid.append(h); c0 += hd.span || 1; }); }
  else cfg.cols.forEach((c, i) => { const h = document.createElement('div'); h.className = 'cf-colh'; h.style.gridColumn = i + 1; h.textContent = c; grid.append(h); });
  (cfg.lanes || []).forEach(l => {
    const h = document.createElement('div'); h.className = 'cf-lane'; h.dataset.lane = l.id; h.style.gridRow = l.row; h.style.gridColumn = `1 / span ${cfg.cols.length}`;
    h.style.setProperty('--cf-c', l.color || '#1D2678'); h.innerHTML = `<span>${esc(l.label)}</span>`; if (l.modes) h.dataset.modes = l.modes.join(' ');
    grid.append(h);
  });
  const N = new Map();
  cfg.nodes.forEach(n => {
    const e = document.createElement('div'); e.className = `cf-node cf-${n.kind}`; e.dataset.id = n.id;
    e.style.gridColumn = n.col; e.style.gridRow = n.span ? `${n.row} / span ${n.span}` : n.row;
    if (n.color) e.style.setProperty('--cf-c', n.color);
    e.tabIndex = 0; e.setAttribute('role', 'button');
    const tk = (n.tickers || []).map(x => `<i class="cf-tk ${x.st === 'proj' ? 'proj' : x.st === 'test' ? 'test' : ''}" data-t="${esc(x.t)}" title="${esc(x.note || '')}">${esc(x.t)}${x.st === 'proj' ? '*' : ''}</i>`).join('');
    e.innerHTML = (n.formula ? `<b class="cf-f">${n.formula}</b>` : '') + `<span class="cf-l">${esc(n.label)}</span>`
      + (n.sub ? `<small class="cf-s">${esc(n.sub)}</small>` : '') + (n.kpi ? `<em class="cf-k">${n.kpi}</em>` : '') + (n.list ? `<ul class="cf-list">${n.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '') + (tk ? `<span class="cf-tks">${tk}</span>` : '');
    grid.append(e); N.set(n.id, {n, e});
  });
  scroll.append(grid); root.append(scroll); host.append(root);

  // Đầu mũi tên theo màu.
  const defs = document.createElementNS(NS, 'defs'); svg.append(defs);
  const markers = new Map();
  const marker = col => {
    if (markers.has(col)) return markers.get(col);
    const id = 'cfm' + Math.random().toString(36).slice(2, 8);
    const m = document.createElementNS(NS, 'marker'); m.setAttribute('id', id); m.setAttribute('viewBox', '0 0 8 8'); m.setAttribute('refX', '7'); m.setAttribute('refY', '4');
    m.setAttribute('markerWidth', '7'); m.setAttribute('markerHeight', '7'); m.setAttribute('orient', 'auto-start-reverse');
    m.innerHTML = `<path d="M0 0 8 4 0 8z" fill="${col}"/>`; defs.append(m); markers.set(col, id); return id;
  };
  const colorOf = ed => ed.type === 'aux' ? '#9aa1b2' : ed.type === 'integ' ? '#c98a00' : (ed.color || '#2938A8');
  let mode = cfg.mode || 'all';
  const visible = id => { const x = N.get(id); return x && !x.e.hidden; };

  function draw() {
    [...svg.querySelectorAll('path.cf-e')].forEach(p => p.remove());
    const g = grid.getBoundingClientRect();
    svg.setAttribute('width', g.width); svg.setAttribute('height', g.height); svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
    const R = id => { const r = N.get(id).e.getBoundingClientRect(); return {l: r.left - g.left, r: r.right - g.left, t: r.top - g.top, b: r.bottom - g.top, cx: (r.left + r.right) / 2 - g.left, cy: (r.top + r.bottom) / 2 - g.top}; };
    if (cfg.route === 'lanes') {
    // 02/12/2026 (chép từ Phan-bon/app/chem-flow.js, bật bằng cfg.route = 'lanes'): tách đường nối —
    // mỗi đường vào/ra ở một điểm riêng trên cạnh node (xếp theo thứ tự dọc của đầu kia), mỗi đường gấp góc ở một làn riêng
    // trong khe cột; cùng cột thì đi thẳng xuống (node dưới) thay vì vòng bên phải.
    const E = cfg.edges.filter(ed => visible(ed.from) && visible(ed.to)).map(ed => ({ed, a: R(ed.from), b: R(ed.to), A: N.get(ed.from).n, B: N.get(ed.to).n}));
    const fwd = E.filter(x => x.B.col > x.A.col);
    const port = (list, key, other, box) => {   // chia đều điểm nối trên cạnh node theo thứ tự cy của đầu kia
      const by = new Map(); list.forEach(x => { const k = x.ed[key]; if (!by.has(k)) by.set(k, []); by.get(k).push(x); });
      by.forEach(arr => { arr.sort((u, v) => u[other].cy - v[other].cy); const r = arr[0][box], h = r.b - r.t, n = arr.length, pad = Math.min(10, h / 4);
        arr.forEach((x, i) => { x[box + 'y'] = n === 1 ? null : r.t + pad + (h - 2 * pad) * (i + 0.5) / n; }); });
    };
    // Tỏa nhánh (một nguồn → ≥3 đích ở cột kế bên): dùng thân chung ở giữa node nguồn rồi rẽ nhánh, không chia cổng ra.
    const fan = new Set(); { const by = new Map(); fwd.forEach(x => { if (!by.has(x.ed.from)) by.set(x.ed.from, []); by.get(x.ed.from).push(x); });
      by.forEach(arr => { if (arr.length >= 3 && arr.every(x => x.B.col === arr[0].B.col)) arr.forEach(x => fan.add(x)); }); }
    port(fwd.filter(x => !fan.has(x)), 'from', 'b', 'a'); port(fwd, 'to', 'a', 'b');
    fwd.forEach(x => { x.sy = fan.has(x) ? x.a.cy : (x.ay ?? x.a.cy); x.ty = x.by ?? (fan.has(x) ? x.b.cy : Math.max(x.b.t + 8, Math.min(x.b.b - 8, x.sy))); });
    // Làn gấp góc nằm trong khe ngay trước cột đích (đoạn ngang đi ở cao độ của nguồn, không cắt node giữa đường);
    // mỗi node đích một làn, các đường cùng đích dùng chung làn vì điểm vào đã tách.
    const cg = parseFloat(getComputedStyle(grid).columnGap) || 30, lanes = new Map();
    fwd.filter(x => Math.abs(x.ty - x.sy) >= 1 && !fan.has(x)).forEach(x => { const k = x.B.col; if (!lanes.has(k)) lanes.set(k, []); lanes.get(k).push(x); });
    fan.forEach(x => { x.mx = x.a.r + Math.max(10, x.b.l - x.a.r) / 2; });
    lanes.forEach(arr => {
      arr.sort((u, v) => u.ty - v.ty);
      const order = [...new Set(arr.map(x => x.ed.to))], n = order.length;
      arr.forEach(x => { const lo = Math.max(x.a.r, x.b.l - cg); x.mx = lo + (x.b.l - lo) * (order.indexOf(x.ed.to) + 1) / (n + 1); });
    });
    E.forEach(x => {
      const {ed, a, b, A, B} = x; let d;
      if (B.col > A.col) d = Math.abs(x.ty - x.sy) < 1 ? `M${a.r} ${x.sy} H${b.l - 1}` : `M${a.r} ${x.sy} H${x.mx} V${x.ty} H${b.l - 1}`;
      else if (B.col === A.col) d = b.t >= a.b ? `M${a.cx} ${a.b} V${b.t - 1}` : `M${a.r} ${a.cy} H${Math.max(a.r, b.r) + 10} V${b.cy} H${b.r + 1}`;
      else { const y = Math.max(a.b, b.b) + 10; d = `M${a.cx} ${a.b} V${y} H${b.cx} V${b.b + 1}`; }
      const p = document.createElementNS(NS, 'path'); const col = colorOf(ed);
      p.setAttribute('d', d); p.setAttribute('class', `cf-e cf-e-${ed.type || 'main'}${ed.status === 'plan' ? ' plan' : ''}`);
      p.setAttribute('stroke', col); p.setAttribute('marker-end', `url(#${marker(col)})`); p.dataset.from = ed.from; p.dataset.to = ed.to;
      svg.append(p);
    });
      applyHi(); return;
    }
    cfg.edges.forEach(ed => {
      if (!visible(ed.from) || !visible(ed.to)) return;
      const a = R(ed.from), b = R(ed.to), A = N.get(ed.from).n, B = N.get(ed.to).n;
      let d;
      if (B.col > A.col) {
        const gap = b.l - a.r, mx = a.r + Math.min(18, gap / 2);
        const ty = Math.max(b.t + 8, Math.min(b.b - 8, a.cy));            // vào thẳng nếu hai node cùng tầm
        d = Math.abs(ty - a.cy) < 1 ? `M${a.r} ${a.cy} H${b.l - 1}` : `M${a.r} ${a.cy} H${mx} V${ty} H${b.l - 1}`;
      } else if (B.col === A.col) {
        const x = Math.max(a.r, b.r) + 10;
        d = `M${a.r} ${a.cy} H${x} V${b.cy} H${b.r + 1}`;
      } else {
        const y = Math.max(a.b, b.b) + 10;
        d = `M${a.cx} ${a.b} V${y} H${b.cx} V${b.b + 1}`;
      }
      const p = document.createElementNS(NS, 'path'); const col = colorOf(ed);
      p.setAttribute('d', d); p.setAttribute('class', `cf-e cf-e-${ed.type || 'main'}${ed.status === 'plan' ? ' plan' : ''}`);
      p.setAttribute('stroke', col); p.setAttribute('marker-end', `url(#${marker(col)})`); p.dataset.from = ed.from; p.dataset.to = ed.to;
      svg.append(p);
    });
    applyHi();
  }

  // Làm nổi một nhóm node (hover, mã doanh nghiệp, biến số); cls: lớp màu cho node được chọn.
  let hi = null;
  function applyHi() {
    const on = hi ? hi.ids : null;
    N.forEach(({e}, id) => { e.classList.toggle('dim', !!on && !on.has(id)); e.classList.remove('hi-g', 'hi-r', 'hi-a', 'hi-n', 'hi');
      if (on && on.has(id)) e.classList.add(hi.cls && hi.cls[id] ? 'hi-' + hi.cls[id] : 'hi'); });
    svg.querySelectorAll('path.cf-e').forEach(p => p.classList.toggle('dim', !!on && !(on.has(p.dataset.from) && on.has(p.dataset.to))));
  }
  const highlight = (ids, cls) => { hi = ids ? {ids: new Set(ids), cls: cls || null} : null; applyHi(); };
  // Phía trước + phía sau theo đường nối đang hiện.
  const chainOf = id => {
    const out = new Set([id]);
    const walk = (k, dir) => cfg.edges.forEach(ed => { const [s, t] = dir > 0 ? [ed.from, ed.to] : [ed.to, ed.from];
      if (s === k && visible(t) && !out.has(t)) { out.add(t); walk(t, dir); } });
    walk(id, 1); walk(id, -1); return out;
  };
  let pinned = null;
  N.forEach(({n, e}, id) => {
    e.addEventListener('mouseenter', () => { if (!pinned) { highlight([...chainOf(id)]); cfg.onHover && cfg.onHover(n); } });
    e.addEventListener('mouseleave', () => { if (!pinned) { highlight(null); cfg.onHover && cfg.onHover(null); } });
    const pick = () => { pinned = pinned === id ? null : id; highlight(pinned ? [...chainOf(id)] : null); N.forEach(x => x.e.classList.toggle('pin', x.n.id === pinned)); cfg.onNode && cfg.onNode(pinned ? n : null, e); };
    e.addEventListener('click', ev => { if (ev.target.closest('.cf-tk')) return; pick(); });
    e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
  });

  function setMode(m) {
    mode = m; pinned = null; hi = null;
    N.forEach(({n, e}) => { e.hidden = !!(n.modes && !n.modes.includes(m)); e.classList.remove('pin'); });
    grid.querySelectorAll('.cf-lane').forEach(l => { l.hidden = !!(l.dataset.modes && !l.dataset.modes.split(' ').includes(m)); });
    schedule();
  }
  // Vẽ lại một lần ở khung hình kế tiếp; hẹn giờ dự phòng khi tab ẩn (rAF không chạy).
  let queued = false;
  function schedule() {
    if (queued) return; queued = true;
    const run = () => { if (!queued) return; queued = false; draw(); };
    requestAnimationFrame(run); setTimeout(run, 80);
  }
  const ro = window.ResizeObserver ? new ResizeObserver(schedule) : null;
  if (ro) ro.observe(grid); else window.addEventListener('resize', schedule);
  setMode(mode);
  return {setMode, highlight, clear: () => { pinned = null; highlight(null); N.forEach(x => x.e.classList.remove('pin')); }, redraw: draw, node: id => N.get(id), root, chainOf};
}
window.ChemFlow = {mount};
})();
