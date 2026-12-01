/* ChevronChain (30/11/2026): sơ đồ chuỗi giá trị dạng chevron ngang, dùng chung cho các ngành.
   ChevronChain.mount(host, spec, ctx)
   - spec: dữ liệu thuần (xem O-to-xe-may/app/auto-chain-data.js): segments, modes, tickers, stages, edges, matrixRows, after, eco, sens.
   - ctx: phần số liệu và hành động do trang cấp: ownership {holder, sub, children[{name, pct, seg, note}], acc, cash, note},
     facts(id, seg) → [{k, v, u, s}], onModel(key), detail (false = không dựng bảng chi tiết).
   Bố cục: thanh chọn phân khúc + chế độ → (Biến số lợi nhuận: ma trận độ nhạy) → hàng chevron → hàng mũi tên → hàng mã niêm yết
   → ma trận kinh tế thẳng cột → hậu mãi · sở hữu vốn · hệ sinh thái → bảng chi tiết công đoạn đang chọn.
   Rộng < 760px: mỗi công đoạn là một mục accordion (chevron hướng xuống), bảng chi tiết nằm trong mục.
   Chế độ không dời vị trí công đoạn: chỉ đổi mũi tên, màu và phần được làm sáng. Không vẽ số: số do ctx cấp từ dữ liệu thật. */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const ICON = {
  parts: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M8 10l-1 2h3l-1 2"/>',
  factory: '<path d="M3 21V11l5 3v-3l5 3V5h3v16zM3 21h18M17 9h3v12"/>',
  truck: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7M5.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>',
  store: '<path d="M3 9l2-5h14l2 5M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v8h14v-8M10 21v-5h4v5"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  pie: '<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  bank: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3M7 7h4"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>'
};
const icon = (k, cls = 'cc-ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.parts}</svg>`;
const bySeg = (o, seg) => o == null ? o : (o[seg] ?? o.all);

function mount(host, spec, ctx = {}) {
  const S = {seg: 'all', mode: 'chain', pin: null, tk: null, v: spec.sens?.vars?.[0]?.k, wide: null};
  const DETAIL = ctx.detail !== false; // ctx.detail = false: không dựng bảng chi tiết công đoạn (bấm công đoạn chỉ làm sáng).
  const TK = spec.tickers || {};
  const stage = id => spec.stages.find(s => s.id === id);
  const lv = k => spec.sens?.levels?.[k] || [k, ''];
  const sensVar = () => spec.sens?.vars?.find(v => v.k === S.v);
  const isWide = () => (host.clientWidth || innerWidth - 40) >= 760;
  host.classList.add('cc'); host.setAttribute('role', 'group'); host.setAttribute('aria-label', spec.aria || 'Chuỗi giá trị');

  /* ---------- nội dung theo phân khúc ---------- */
  const tks = id => id === 'after' ? (bySeg(spec.after?.tickers, S.seg) || []) : id === 'own' ? Object.keys(TK).filter(t => TK[t].eq) : (bySeg(stage(id)?.tickers, S.seg) || []);
  const mrow = st => ({...(st.m?.all || {}), ...(st.m?.[S.seg] || {})});
  const chip = (t, extra = '') => `<button type="button" class="cc-tk${TK[t]?.part ? ' part' : ''}${TK[t]?.eq ? ' eq' : ''}${extra}" data-tk="${esc(t)}" aria-pressed="${S.tk === t}" title="${esc(TK[t]?.role || '')}">${esc(t)}</button>`;
  // Công đoạn liên quan tới mã đang chọn (để làm sáng).
  const tkCols = t => { const out = spec.stages.filter(s => tks(s.id).includes(t)).map(s => s.id); if (tks('after').includes(t)) out.push('after'); if (TK[t]?.eq) out.push('own'); return out; };
  // Mức tác động của biến số đang chọn lên một cột (công đoạn, hậu mãi, sở hữu vốn).
  const impact = col => { const v = sensVar(); if (!v) return null; const k = col === 'after' ? 'after' : col === 'own' ? 'own' : stage(col)?.sens; return k ? v.cells[k] || null : null; };

  /* ---------- khung ---------- */
  function render() {
    S.wide = isWide();
    host.innerHTML = '';
    host.classList.toggle('cc-narrow', !S.wide);
    host.dataset.mode = S.mode;
    host.append(controls());
    if (S.mode === 'driver' && spec.sens) host.append(sensPanel());
    host.append(S.wide ? chainWide() : chainNarrow());
    host.append(lowBand());
    if (S.wide && DETAIL) { const d = make('div', 'cc-detail'); d.setAttribute('aria-live', 'polite'); host.append(d); }
    apply();
  }
  function controls() {
    const bar = make('div', 'cc-bar');
    const grp = (k, label, list) => `<div class="cc-ctl"><span class="cc-ctl-l">${label}</span><div class="cc-seg" data-k="${k}" role="group" aria-label="${label}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${S[k] === v}">${esc(t)}</button>`).join('')}</div></div>`;
    bar.innerHTML = grp('seg', 'Phân khúc', spec.segments) + grp('mode', 'Hiển thị', spec.modes);
    return bar;
  }

  /* ---------- ma trận độ nhạy (chế độ Biến số lợi nhuận) ---------- */
  function sensPanel() {
    const P = spec.sens, box = make('div', 'cc-sens');
    const head = `<tr><th scope="col">Biến số</th>${P.cols.map(c => `<th scope="col">${esc(c.t)}</th>`).join('')}</tr>`;
    const rows = P.vars.map(v => `<tr data-v="${v.k}" class="${v.k === S.v ? 'on' : ''}"><th scope="row"><button type="button" data-v="${v.k}" aria-pressed="${v.k === S.v}">${esc(v.t)}</button></th>${P.cols.map(c => { const [l, why] = v.cells[c.k] || ['low', '']; const [lt, sym] = lv(l); return `<td class="lv-${l}" title="${esc(c.t + ': ' + lt + (why ? ' · ' + why : ''))}"><b aria-hidden="true">${sym}</b><span>${esc(lt)}</span></td>`; }).join('')}</tr>`).join('');
    const legend = Object.entries(P.levels).map(([k, [t, s]]) => `<span class="lv-${k}"><b aria-hidden="true">${s}</b>${esc(t)}</span>`).join('');
    box.innerHTML = `<div class="cc-sens-h"><b>Ma trận độ nhạy ngành</b><span>bấm một biến số: công đoạn, doanh nghiệp chịu tác động sáng lên trên chuỗi</span></div>
      <div class="cc-sens-wrap"><table class="cc-sens-t"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
      <div class="cc-legend">${legend}<em>Đánh giá định tính theo cơ chế kinh tế, chiều tác động khi biến số tăng; không phải điểm số.</em></div>
      <div class="cc-tx" aria-live="polite"></div>`;
    return box;
  }
  function txHtml() {
    const v = sensVar(); if (!v) return '';
    const hit = [...new Set(spec.sens.cols.filter(c => (v.cells[c.k]?.[0] || 'low') !== 'low').flatMap(c => c.tickers))];
    return `<div class="cc-tx-steps">${v.chain.map((s, i) => `${i ? '<span class="ar" aria-hidden="true">→</span>' : ''}<span class="st${i ? '' : ' s0'}">${esc(s)}</span>`).join('')}</div>
      ${hit.length ? `<div class="cc-tx-tk"><small>Doanh nghiệp chịu tác động</small>${hit.map(t => chip(t)).join('')}</div>` : ''}`;
  }

  /* ---------- chuỗi: bản rộng (lưới 1 cột nhãn + 5 cột công đoạn) ---------- */
  function chevHtml(st, i) {
    const ic = bySeg(st.icons, S.seg) || st.icon;
    return `<span class="cc-chev-h"><span class="no">${st.no}</span>${icon(ic)}</span><b>${esc(st.t)}</b><small>${esc(bySeg(st.sub, S.seg) || '')}</small>`;
  }
  function chainWide() {
    const g = make('div', 'cc-grid'); const n = spec.stages.length;
    g.style.setProperty('--cc-n', n);
    let h = '<div class="cc-rl" style="grid-row:1">Công đoạn</div>';
    spec.stages.forEach((st, i) => { h += `<button type="button" class="cc-chev${i ? '' : ' first'}" data-col="${st.id}" style="grid-column:${i + 2};grid-row:1" aria-label="${esc(st.no + ' ' + st.t)}: xem chi tiết">${chevHtml(st, i)}</button>`; });
    h += '<div class="cc-rl cc-edge-l" style="grid-row:2"></div>';
    for (let i = 0; i < n - 1; i++) h += `<div class="cc-edge" data-i="${i}" style="grid-column:${i + 2} / span 2;grid-row:2"><em></em><i class="ln"></i></div>`;
    spec.stages.forEach((st, i) => { h += `<div class="cc-own-cell" data-col="${st.id}" style="grid-column:${i + 2};grid-row:2"></div>`; });
    h += '<div class="cc-rl" style="grid-row:3">Doanh nghiệp niêm yết</div>';
    spec.stages.forEach((st, i) => { h += `<div class="cc-tks" data-col="${st.id}" style="grid-column:${i + 2};grid-row:3">${tks(st.id).map(t => chip(t)).join('')}</div>`; });
    spec.matrixRows.forEach(([k, t], r) => {
      h += `<div class="cc-rl cc-mx-l" style="grid-row:${r + 4}">${esc(t)}</div>`;
      spec.stages.forEach((st, i) => { const lab = st.labels?.[k]; h += `<div class="cc-mx${r === spec.matrixRows.length - 1 ? ' last' : ''}" data-col="${st.id}" style="grid-column:${i + 2};grid-row:${r + 4}">${lab ? `<i>${esc(lab)}</i>` : ''}${esc(mrow(st)[k] || '')}</div>`; });
    });
    g.innerHTML = h;
    return g;
  }
  /* ---------- chuỗi: bản hẹp (accordion dọc) ---------- */
  function chainNarrow() {
    const w = make('div', 'cc-stack');
    spec.stages.forEach((st, i) => {
      if (i) w.append(make('div', 'cc-vedge', `<i class="ln"></i><em></em>`));
      const d = make('details', 'cc-acc'); d.dataset.col = st.id; if (S.pin === st.id) d.open = true;
      d.innerHTML = `<summary class="cc-chev cc-chev-v" data-col="${st.id}">${chevHtml(st, i)}<span class="cc-imp"></span><span class="cc-own-cell" data-col="${st.id}"></span><span class="cc-tks">${tks(st.id).map(t => chip(t)).join('')}</span></summary><div class="cc-acc-b">${matrixDl(st)}${DETAIL ? detailZones(st.id, true) : ''}</div>`;
      w.append(d);
    });
    return w;
  }
  const matrixDl = st => `<dl class="cc-mdl">${spec.matrixRows.map(([k, t]) => `<div><dt>${esc(st.labels?.[k] || t)}</dt><dd>${esc(mrow(st)[k] || '')}</dd></div>`).join('')}</dl>`;

  /* ---------- hậu mãi · sở hữu vốn · hệ sinh thái ---------- */
  function lowBand() {
    const b = make('div', 'cc-low');
    // Hậu mãi: vòng 3 nút.
    const A = spec.after; const nodes = bySeg(A.nodes, S.seg) || [];
    const af = make('div', 'cc-box cc-after'); af.dataset.col = 'after'; af.tabIndex = 0; af.setAttribute('role', 'button'); af.setAttribute('aria-label', A.t + ': xem chi tiết');
    const P = [[110, 26], [196, 128], [24, 128]];
    let s = `<defs><marker id="cc-ah-${host.id || 'x'}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10z" class="cc-ah"/></marker></defs>`;
    const mk = `url(#cc-ah-${host.id || 'x'})`;
    const arcs = [['M140,34 Q190,52 196,96'], ['M168,140 Q110,166 52,140'], ['M24,96 Q30,52 80,34']];
    arcs.forEach(([d], i) => { s += `<path d="${d}" class="cc-arc a${i}" marker-end="${mk}"/>`; });
    nodes.forEach(([t, sub], i) => { const [x, y] = P[i]; s += `<g class="cc-an"><circle cx="${x}" cy="${y}" r="7"/><text x="${x}" y="${y + (i ? 22 : -12)}" text-anchor="middle" class="t">${esc(t)}</text>${i ? `<text x="${x}" y="${y + 34}" text-anchor="middle">${esc(sub)}</text>` : ''}</g>`; });
    const money = A.money || [];
    s += `<text class="cc-mlab m0" x="196" y="62" text-anchor="start">${esc(money[0] || '')}</text><text class="cc-mlab m1" x="110" y="176" text-anchor="middle">${esc(money[1] || '')}</text>`;
    af.innerHTML = `<div class="cc-box-h">${icon('wrench')}<b>${esc(A.t)}</b><span class="cc-imp"></span></div><div class="cc-loop"><svg viewBox="-48 0 310 186" role="img" aria-label="Vòng hậu mãi: ${esc(nodes.map(n => n[0]).join(' → '))}">${s}</svg></div><div class="cc-tks">${tks('after').map(t => chip(t)).join('')}</div>${S.wide || !DETAIL ? '' : `<details class="cc-more"><summary>Chi tiết hậu mãi</summary>${detailZones('after', true)}</details>`}`;
    // Sở hữu vốn.
    const O = ctx.ownership; let ow = null;
    if (O) {
      ow = make('div', 'cc-box cc-own'); ow.dataset.col = 'own'; ow.tabIndex = 0; ow.setAttribute('role', 'button'); ow.setAttribute('aria-label', 'Sở hữu vốn ' + O.holder + ': xem chi tiết');
      const kids = O.children.map(c => { const on = S.seg === 'all' || c.seg.includes(S.seg); return `<div class="cc-kid${on ? '' : ' off'}"><span class="pct">${esc(String(c.pct).replace('.', ','))}%</span><b>${esc(c.name)}</b><small>${esc(c.note || '')}</small></div>`; }).join('');
      ow.innerHTML = `<div class="cc-box-h">${icon('pie')}<b>Sở hữu vốn · ${esc(O.holder)}</b><span class="cc-imp"></span></div>
        <div class="cc-tree"><div class="cc-root">${chip(O.holder)}<small>${esc(O.sub || '')}</small></div><div class="cc-kids">${kids}</div></div>
        <div class="cc-two"><div class="acc"><small>${esc(O.acc.label)}</small><b>${esc(O.acc.value)}</b><em>kế toán · phương pháp vốn chủ sở hữu</em></div><div class="neq" aria-hidden="true">≠</div><div class="cash"><small>${esc(O.cash.label)}</small><b>${esc(O.cash.value)}</b><em>tiền thực nhận</em></div></div>
        ${S.wide || !DETAIL ? '' : `<details class="cc-more"><summary>Chi tiết sở hữu vốn</summary>${detailZones('own', true)}</details>`}`;
    }
    // Hệ sinh thái.
    const eco = make('div', 'cc-box cc-eco');
    eco.innerHTML = `<div class="cc-box-h"><b>Hệ sinh thái hỗ trợ</b></div><div class="cc-eco-g">${spec.eco.map(e => `<div class="cc-eco-i" data-eco="${e.id}" title="${esc(e.tip || '')}">${icon(e.icon)}<span>${esc(e.t)}</span></div>`).join('')}</div>`;
    b.append(af); if (ow) b.append(ow); b.append(eco);
    return b;
  }

  /* ---------- bảng chi tiết (3 vùng) ---------- */
  function info(id) {
    if (id?.startsWith('tk:')) { const t = id.slice(3); return {title: t, sub: TK[t]?.part ? 'chỉ một phần doanh thu gắn với xe' : TK[t]?.eq ? 'sở hữu vốn' : 'tham gia trực tiếp', items: [TK[t]?.role || ''], econ: '', tks: [t], facts: ctx.facts?.(id, S.seg) || []}; }
    if (id === 'after') { const A = spec.after; return {title: A.t, sub: 'doanh thu lặp lại suốt vòng đời xe', items: bySeg(A.items, S.seg) || [], econ: bySeg(A.econ, S.seg), flow: [['Thu tiền từ', 'chủ xe đang lưu hành'], ['Bán cho', 'chủ xe: dịch vụ, phụ tùng']], tks: tks('after'), facts: ctx.facts?.('after', S.seg) || []}; }
    if (id === 'own') { const O = ctx.ownership || {}; return {title: 'Sở hữu vốn · ' + (O.holder || ''), sub: 'lãi liên doanh và cổ tức là hai dòng khác nhau', items: (O.children || []).map(c => `${c.name}: ${String(c.pct).replace('.', ',')}% · ${c.note || ''}`), econ: O.note || '', tks: tks('own'), facts: ctx.facts?.('own', S.seg) || []}; }
    const st = stage(id); if (!st) return null;
    const i = spec.stages.indexOf(st), E = bySeg(spec.edges.chain, S.seg), M = bySeg(spec.edges.cash, S.seg);
    const flow = [];
    if (i > 0) flow.push(['Nhận', `${E[i - 1]} từ ${spec.stages[i - 1].t.toLowerCase()}`], ['Trả', `${M[i - 1]} cho ${spec.stages[i - 1].t.toLowerCase()}`]);
    if (i < spec.stages.length - 1) flow.push(['Giao', `${E[i]} cho ${spec.stages[i + 1].t.toLowerCase()}`], ['Thu', `${M[i]} từ ${spec.stages[i + 1].t.toLowerCase()}`]);
    return {title: `${st.no} · ${st.t}`, sub: spec.segments.find(s => s[0] === S.seg)?.[1], items: bySeg(st.items, S.seg) || [], econ: bySeg(st.econ, S.seg), flow, tks: tks(id), facts: ctx.facts?.(id, S.seg) || []};
  }
  function detailZones(id, compact) {
    const x = info(id); if (!x) return '';
    const z1 = `<ul class="cc-ul">${x.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${x.flow?.length ? `<dl class="cc-flow">${x.flow.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}`;
    const z2 = `${x.econ ? `<p>${esc(x.econ)}</p>` : ''}${x.facts.length ? `<div class="cc-facts">${x.facts.map(f => `<div class="cc-fact"><small>${esc(f.k)}</small><b>${esc(f.v)}<u>${esc(f.u || '')}</u></b>${f.s ? `<em>${esc(f.s)}</em>` : ''}</div>`).join('')}</div>` : ''}`;
    const z3 = x.tks.length ? x.tks.map(t => `<div class="cc-tkrow">${chip(t)}<span>${esc(TK[t]?.role || '')}${TK[t]?.model && ctx.onModel ? ` <a href="?sub=model#mt1" data-model="${TK[t].model}">Mô hình kiếm tiền →</a>` : ''}</span></div>`).join('') : '';
    const zones = [['Công đoạn làm gì', z1], ['Kinh tế học & số liệu', z2], ['Doanh nghiệp niêm yết', z3]].filter(z => z[1]);
    if (compact) return zones.map(([t, b], k) => `<details class="cc-dz"${k ? '' : ' open'}><summary>${t}</summary><div>${b}</div></details>`).join('');
    return `<div class="cc-detail-h"><b>${esc(x.title)}</b><small>${esc(x.sub || '')}</small></div><div class="cc-zones">${zones.map(([t, b]) => `<section class="cc-zone"><h6>${t}</h6>${b}</section>`).join('')}</div>`;
  }

  /* ---------- áp trạng thái (màu, mũi tên, làm sáng) không dựng lại khung ---------- */
  function apply() {
    host.dataset.mode = S.mode;
    const cols = host.querySelectorAll('[data-col]');
    const tkHit = S.tk ? tkCols(S.tk) : null;
    const ownCols = ['own', ...spec.stages.filter(s => tks(s.id).some(t => TK[t]?.eq)).map(s => s.id)];
    cols.forEach(el => {
      const c = el.dataset.col;
      let dim = false, hit = false;
      if (tkHit) { hit = tkHit.includes(c); dim = !hit; }
      else if (S.mode === 'own') { hit = ownCols.includes(c); dim = !hit; }
      el.classList.toggle('dim', dim); el.classList.toggle('hit', hit);
      el.classList.toggle('pinned', S.pin === c);
      ['pos', 'neg', 'mix', 'low'].forEach(k => el.classList.remove('lv-' + k));
      const imp = S.mode === 'driver' ? impact(c) : null;
      if (imp && (el.matches('.cc-chev,.cc-box'))) el.classList.add('lv-' + imp[0]);
      if (S.mode === 'driver' && !imp && el.matches('.cc-chev')) el.classList.add('lv-low');
    });
    // Ô tác động (bản hẹp trong chevron; hậu mãi, sở hữu vốn ở tiêu đề hộp).
    host.querySelectorAll('.cc-imp').forEach(el => {
      const c = el.closest('[data-col]')?.dataset.col, imp = S.mode === 'driver' ? impact(c) : null;
      el.className = 'cc-imp' + (imp ? ' lv-' + imp[0] : ''); el.innerHTML = imp ? `<b aria-hidden="true">${lv(imp[0])[1]}</b>${esc(lv(imp[0])[0])}` : '';
      el.title = imp ? imp[1] : '';
    });
    // Hàng mũi tên (bản rộng) và mũi tên dọc (bản hẹp).
    const E = bySeg(spec.edges.chain, S.seg), M = bySeg(spec.edges.cash, S.seg);
    host.querySelectorAll('.cc-edge').forEach(el => {
      const i = +el.dataset.i, m = S.mode;
      el.className = 'cc-edge ' + (m === 'cash' ? 'l money' : m === 'chain' ? 'r' : 'mute');
      el.querySelector('em').textContent = m === 'cash' ? M[i] : m === 'chain' ? E[i] : '';
    });
    host.querySelectorAll('.cc-vedge').forEach((el, i) => {
      const m = S.mode; el.className = 'cc-vedge ' + (m === 'cash' ? 'up money' : m === 'chain' ? 'down' : 'mute');
      el.querySelector('em').textContent = m === 'cash' ? M[i] : m === 'chain' ? E[i] : '';
    });
    const el = host.querySelector('.cc-edge-l'); if (el) el.textContent = S.mode === 'cash' ? 'Dòng tiền' : S.mode === 'chain' ? 'Dòng hàng' : S.mode === 'own' ? 'Sở hữu vốn' : 'Tác động';
    // Ô dưới chevron: chế độ sở hữu vốn ghi liên doanh ở công đoạn có mã sở hữu vốn; chế độ biến số ghi mức tác động.
    host.querySelectorAll('.cc-own-cell').forEach(cell => {
      const c = cell.dataset.col; let h = '';
      if (S.mode === 'own' && ctx.ownership && tks(c).some(t => TK[t]?.eq)) h = `<span class="cc-ownl">${esc(ctx.ownership.holder)} sở hữu: ${ctx.ownership.children.filter(k => S.seg === 'all' || k.seg.includes(S.seg)).map(k => `${esc(k.short || k.name)} ${String(k.pct).replace('.', ',')}%`).join(' · ')}</span>`;
      if (S.mode === 'driver' && S.wide) { const imp = impact(c); if (imp) h = `<span class="cc-imp lv-${imp[0]}" title="${esc(imp[1])}"><b aria-hidden="true">${lv(imp[0])[1]}</b>${esc(lv(imp[0])[0])}</span><span class="cc-why">${esc(imp[1])}</span>`; }
      cell.innerHTML = h;
    });
    // Mã niêm yết.
    const v = S.mode === 'driver' ? sensVar() : null;
    const vHit = v ? new Set(spec.sens.cols.filter(c => (v.cells[c.k]?.[0] || 'low') !== 'low').flatMap(c => c.tickers)) : null;
    host.querySelectorAll('.cc-tk').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.tk === S.tk)); b.classList.toggle('dim', !!vHit && !vHit.has(b.dataset.tk) && !b.closest('.cc-tx')); });
    // Hệ sinh thái: làm sáng theo phân khúc và biến số.
    host.querySelectorAll('.cc-eco-i').forEach(e => { const it = spec.eco.find(x => x.id === e.dataset.eco); const on = (it.seg || []).includes(S.seg) || (v?.eco || []).includes(it.id); e.classList.toggle('hit', on); });
    // Bảng độ nhạy.
    host.querySelectorAll('.cc-sens tbody tr').forEach(tr => { const on = tr.dataset.v === S.v; tr.classList.toggle('on', on); tr.querySelector('button').setAttribute('aria-pressed', String(on)); });
    const tx = host.querySelector('.cc-tx'); if (tx) tx.innerHTML = txHtml();
    // Bảng chi tiết.
    const d = host.querySelector('.cc-detail');
    if (d) { const id = S.tk ? 'tk:' + S.tk : (S.pin || spec.stages[Math.min(3, spec.stages.length - 1)].id); d.innerHTML = detailZones(id, false); }
  }

  /* ---------- tương tác ---------- */
  const setHover = c => host.querySelectorAll('[data-col]').forEach(el => el.classList.toggle('hcol', !!c && el.dataset.col === c));
  host.addEventListener('click', e => {
    const a = e.target.closest('a[data-model]'); if (a) { e.preventDefault(); ctx.onModel?.(a.dataset.model); return; }
    const tk = e.target.closest('.cc-tk'); if (tk) { e.preventDefault(); e.stopPropagation(); S.tk = S.tk === tk.dataset.tk ? null : tk.dataset.tk; apply(); return; }
    const sb = e.target.closest('.cc-seg button'); if (sb) { const k = sb.parentElement.dataset.k; if (S[k] === sb.dataset.v) return; S[k] = sb.dataset.v; S.tk = null; render(); return; }
    const sv = e.target.closest('.cc-sens [data-v]'); if (sv) { S.v = sv.dataset.v; S.tk = null; apply(); return; }
    if (e.target.closest('.cc-more, .cc-dz')) return;
    const col = e.target.closest('.cc-chev, .cc-box[data-col]');
    if (col) {
      if (col.matches('summary')) { S.pin = col.dataset.col; S.tk = null; setTimeout(apply); return; }
      S.pin = col.dataset.col; S.tk = null; apply();
      const d = host.querySelector('.cc-detail'); if (d) { const r = d.getBoundingClientRect(); if (r.top > innerHeight - 80) d.scrollIntoView({behavior: 'smooth', block: 'nearest'}); }
    }
  });
  host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.cc-box[data-col]')) { e.preventDefault(); e.target.click(); } });
  host.addEventListener('pointerover', e => { if (e.pointerType === 'touch' || !S.wide) return; const c = e.target.closest('.cc-grid [data-col], .cc-box[data-col]'); setHover(c ? c.dataset.col : null); });
  host.addEventListener('pointerleave', () => setHover(null));
  let rt; const re = () => { clearTimeout(rt); rt = setTimeout(() => { if (host.clientWidth && isWide() !== S.wide) render(); }, 120); };
  new ResizeObserver(re).observe(host); addEventListener('resize', re, {passive: true});
  render();
  return {get state() { return {...S}; }, set: (k, v) => { S[k] = v; render(); }};
}
window.ChevronChain = {mount, icon};
})();
