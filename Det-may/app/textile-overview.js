/* Dệt may · Tổng quan › 00 Bản đồ ngành (02/12/2026, thay 3 thẻ mô tả + sơ đồ chuỗi cũ dm-01 + sơ đồ "dòng tiền").
   0.1 #tovChain   chuỗi giá trị 5 công đoạn (SVG), lane nhập khẩu phía trên, xuất khẩu trung gian phía dưới; rê chuột tô luồng liên quan.
   0.2 #tovTrade   cấu trúc xuất nhập khẩu: nhập gì · xuất gì · đi đâu, cùng kỳ, cùng đơn vị, cùng thang (số Hải quan theo tháng
                   trong window.TEXTILE_PUBLIC, cùng nguồn chart ở Bức tranh ngành).
   0.3 #tovExposure doanh nghiệp niêm yết × công đoạn (trực tiếp / công ty con / công ty liên kết) từ data/textile-overview.js.
   0.4 #tovModels  ma trận trách nhiệm CMT · FOB · ODM · OBM.
   Cấu trúc chữ và doanh nghiệp: data/textile/overview.json → scripts/build_textile_overview.py → window.TEXTILE_OVERVIEW.
   Chỉ mô tả, không nhận định; không điền số thiếu; không dùng chênh lệch xuất − nhập làm giá trị gia tăng. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'textile') return;
const O = window.TEXTILE_OVERVIEW;
if (!O) return;
const NS = 'http://www.w3.org/2000/svg';
const C = {navy: '#2938A8', teal: '#1F9AA0', purple: '#9A7CC9', sub: '#7D8FC9', assoc: '#BFE3E4'};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : '';
const make = (tag, c, html) => { const n = document.createElement(tag); if (c) n.className = c; if (html != null) n.innerHTML = html; return n; };
const svgEl = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; return n; };
const tipOn = (e, t, rows) => typeof showTip === 'function' && showTip(e, t, rows);
const tipMove = e => typeof moveTip === 'function' && moveTip(e);
const tipOff = () => typeof hideTip === 'function' && hideTip();
function hover(node, fn) {
  node.addEventListener('pointerenter', fn); node.addEventListener('pointermove', tipMove); node.addEventListener('pointerleave', tipOff);
  node.addEventListener('focus', () => { const b = node.getBoundingClientRect(); fn({clientX: b.left + b.width / 2, clientY: b.top + 20}); });
  node.addEventListener('blur', tipOff);
}
function seg(label, list, get, set) {
  const g = make('div', 'txf-seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
  list.forEach(([k, t]) => { const b = make('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(get() === k));
    b.addEventListener('click', () => { set(k); g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === k))); });
    g.append(b); });
  return g;
}
function foot(host, html) { const card = host.closest('.card'); if (!card) return; card.append(make('div', 'pw-src', html)); card.dataset.refreshStatus = 'loaded'; }

/* ---------- 0.1 Chuỗi giá trị ---------- */
(function chain() {
  const host = document.getElementById('tovChain'); const CH = O.chain; if (!host || !CH) return;
  const W = 1220, H = 500, X0 = 20, SW = 200, GAP = 45, SY = 128, SH = 254, LH = 17;
  const xs = CH.stages.map((_, i) => X0 + i * (SW + GAP)), at = Object.fromEntries(CH.stages.map((s, i) => [s.k, i]));
  const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, class: 'tov-svg', role: 'img', 'aria-label': 'Chuỗi giá trị ngành dệt may Việt Nam: nguyên liệu, kéo sợi, dệt nhuộm, may mặc, phân phối; luồng nhập khẩu và xuất khẩu trung gian'});
  const defs = svgEl('defs', {});
  [['n', C.navy], ['t', C.teal], ['p', C.purple]].forEach(([k, c]) => {
    const m = svgEl('marker', {id: `tov-ah-${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'});
    m.append(svgEl('path', {d: 'M0,0 L10,5 L0,10 z', fill: c})); defs.append(m);
  });
  svg.append(defs);
  const flows = svgEl('g', {class: 'tov-flows'});
  const line = (x1, y1, x2, y2, k, rel) => flows.append(svgEl('line', {x1, y1, x2, y2, class: `tov-f tov-f-${k}`, 'marker-end': `url(#tov-ah-${k})`, 'data-rel': rel}));
  // Luồng sản xuất trong nước giữa các công đoạn.
  CH.stages.slice(0, -1).forEach((s, i) => line(xs[i] + SW + 2, SY + SH / 2, xs[i + 1] - 3, SY + SH / 2, 'n', `${s.k} ${CH.stages[i + 1].k}`));
  // Lane nhập khẩu (trên) và xuất khẩu trung gian (dưới): ô đặt trên/dưới đúng công đoạn; nhiều ô cùng công đoạn thì chia đều bề ngang.
  const lane = (list, key, y, h, kind) => {
    const by = {}; list.forEach(b => (by[b[key]] ||= []).push(b));
    Object.entries(by).forEach(([sk, bs]) => {
      const i = at[sk]; if (i == null) return;
      const w = (SW - (bs.length - 1) * 8) / bs.length;
      bs.forEach((b, j) => {
        const x = xs[i] + j * (w + 8), cx = x + w / 2, rel = `${sk} ${b.k}`;
        const g = svgEl('g', {class: `tov-box tov-box-${kind}`, 'data-rel': rel});
        g.append(svgEl('rect', {x, y, width: w, height: h, rx: 6}));
        const words = b.t.split(' '), lines = w < 120 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [b.t];
        lines.forEach((t, li) => g.append(svgEl('text', {x: cx, y: y + h / 2 + 4 + (li - (lines.length - 1) / 2) * 14, 'text-anchor': 'middle', class: 'tov-box-t'}, t)));
        flows.append(g);
        if (kind === 'in') line(cx, y + h + 1, cx, SY - 3, 't', rel); else line(cx, SY + SH + 1, cx, y - 3, 'p', rel);
      });
    });
  };
  lane(CH.imports || [], 'to', 32, 50, 'in');
  lane(CH.exports || [], 'from', SY + SH + 46, 46, 'out');
  svg.append(svgEl('text', {x: X0, y: 52, class: 'tov-lane tov-lane-in'}, 'Nguồn cung'));
  svg.append(svgEl('text', {x: X0, y: 68, class: 'tov-lane tov-lane-in'}, 'nhập khẩu'));
  svg.append(svgEl('text', {x: X0, y: SY + SH + 66, class: 'tov-lane tov-lane-out'}, 'Xuất khẩu sản phẩm'));
  svg.append(svgEl('text', {x: X0, y: SY + SH + 82, class: 'tov-lane tov-lane-out'}, 'trung gian'));
  svg.append(flows);
  // Năm công đoạn: cùng cỡ; đầu thẻ số + tên; thân chỉ từ khóa.
  CH.stages.forEach((s, i) => {
    const x = xs[i], g = svgEl('g', {class: 'tov-stage', 'data-k': s.k, tabindex: '0', role: 'button', 'aria-label': `${s.n} ${s.t}`});
    g.append(svgEl('rect', {x, y: SY, width: SW, height: SH, rx: 8, class: 'tov-node'}));
    g.append(svgEl('path', {d: `M${x} ${SY + 8} a8 8 0 0 1 8 -8 h${SW - 16} a8 8 0 0 1 8 8 v26 h-${SW} z`, class: 'tov-hd'}));
    g.append(svgEl('text', {x: x + 12, y: SY + 22, class: 'tov-n'}, s.n));
    g.append(svgEl('text', {x: x + 36, y: SY + 22, class: 'tov-t'}, s.t));
    let y = SY + 54;
    if (s.steps) { g.append(svgEl('text', {x: x + 12, y, class: 'tov-steps'}, s.steps.join(' → '))); y += LH + 6; }
    (s.groups || []).forEach((gr, gi) => {
      if (gi) { g.append(svgEl('line', {x1: x + 12, x2: x + SW - 12, y1: y - 10, y2: y - 10, class: 'tov-div'})); y += 4; }
      g.append(svgEl('text', {x: x + 12, y, class: 'tov-gh'}, gr.h)); y += LH;
      gr.items.forEach(t => { g.append(svgEl('text', {x: x + 12, y, class: 'tov-it'}, t)); y += LH; });
      y += 6;
    });
    if (s.chips) {
      const cw = 40, cg = 6, tw = s.chips.length * cw + (s.chips.length - 1) * cg, cx0 = x + (SW - tw) / 2, cy = SY + SH - 30;
      s.chips.forEach((c, ci) => { g.append(svgEl('rect', {x: cx0 + ci * (cw + cg), y: cy, width: cw, height: 19, rx: 9.5, class: 'tov-chip'}));
        g.append(svgEl('text', {x: cx0 + ci * (cw + cg) + cw / 2, y: cy + 13.5, 'text-anchor': 'middle', class: 'tov-chip-t'}, c)); });
    }
    svg.append(g);
  });
  // Rê chuột / chạm một công đoạn: giữ luồng vào–ra của nó, làm mờ luồng khác.
  const focus = k => { svg.classList.toggle('tov-focus', !!k);
    svg.querySelectorAll('[data-rel]').forEach(n => n.classList.toggle('on', !!k && n.dataset.rel.split(' ').includes(k)));
    svg.querySelectorAll('.tov-stage').forEach(n => n.classList.toggle('on', n.dataset.k === k)); };
  svg.querySelectorAll('.tov-stage').forEach(n => {
    n.addEventListener('pointerenter', () => focus(n.dataset.k)); n.addEventListener('pointerleave', () => focus(null));
    n.addEventListener('focus', () => focus(n.dataset.k)); n.addEventListener('blur', () => focus(null));
  });
  const legend = make('div', 'txf-legend tov-legend', [['Luồng sản xuất trong nước', C.navy], ['Nguyên liệu nhập khẩu', C.teal], ['Sản phẩm xuất khẩu', C.purple]]
    .map(([t, c]) => `<span class="li"><span class="ln" style="background:${c}"></span>${t}</span>`).join(''));
  const wrap = make('div', 'tov-scroll'); wrap.append(svg);
  host.replaceChildren(wrap, legend);
  foot(host, 'Nguồn: FinSuccess tổng hợp');
})();

/* ---------- 0.2 Cấu trúc xuất nhập khẩu ---------- */
(function trade() {
  const host = document.getElementById('tovTrade'); if (!host) return;
  const M = window.TEXTILE_PUBLIC?.blocks?.macro?.series || {};
  const rec = k => M[k]?.records || [];
  const PANELS = [
    {k: 'imp', t: 'Việt Nam nhập khẩu gì?', share: 'tổng các nhóm nhập', rows: [['imp_cotton', 'Bông'], ['imp_yarn', 'Xơ, sợi dệt'], ['imp_fabric', 'Vải'], ['imp_materials', 'Nguyên phụ liệu dệt, may, da, giày']]},
    {k: 'exp', t: 'Việt Nam xuất khẩu gì?', share: 'tổng các nhóm xuất', rows: [['exp_textile', 'Hàng dệt, may'], ['exp_yarn', 'Xơ, sợi dệt']]},
    {k: 'mkt', t: 'Hàng dệt, may xuất khẩu đi đâu?', share: 'tổng xuất khẩu hàng dệt, may', total: 'exp_textile', rows: [['exp_textile_us', 'Hoa Kỳ'], ['exp_textile_jp', 'Nhật Bản'], ['exp_textile_kr', 'Hàn Quốc'], ['exp_textile_cn', 'Trung Quốc']]},
  ];
  const keys = [...new Set(PANELS.flatMap(p => p.rows.map(r => r[0]).concat(p.total || [])))];
  if (keys.some(k => !rec(k).length)) return;
  const map = Object.fromEntries(keys.map(k => [k, Object.fromEntries(rec(k).map(r => [r.date.slice(0, 7), r.value]))]));
  // Tháng chung cuối cùng mà mọi chuỗi đều có số (không lấy tháng chỉ một vài chuỗi có).
  const months = [...new Set(keys.flatMap(k => Object.keys(map[k])))].filter(m => keys.every(k => Number.isFinite(map[k][m]))).sort();
  if (!months.length) return;
  const LAST = months.at(-1), LM = +LAST.slice(5, 7), LY = +LAST.slice(0, 4);
  const has = m => keys.every(k => Number.isFinite(map[k][m]));
  const ym = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  const span = (y, m1, m2) => { const ms = []; for (let m = m1; m <= m2; m++) ms.push(ym(y, m)); return ms.every(has) ? ms : null; };
  // Kỳ hiện tại phải có đủ số ở mọi chuỗi (ba khu vực cùng kỳ); kỳ so sánh xét riêng từng chuỗi: thiếu tháng thì không tính YoY.
  const sum = (k, ms) => ms && ms.every(m => Number.isFinite(map[k][m])) ? ms.reduce((s, m) => s + map[k][m], 0) : null;
  const list = (y, m1, m2) => { const ms = []; for (let m = m1; m <= m2; m++) ms.push(ym(y, m)); return ms; };
  const years = [...new Set(months.map(m => +m.slice(0, 4)))];
  const PERIODS = {
    month: months.slice(-24).reverse().map(m => ({id: m, label: `T${+m.slice(5)}/${m.slice(0, 4)}`, ms: [m], prev: [ym(+m.slice(0, 4) - 1, +m.slice(5))]})),
    ytd: years.filter(y => span(y, 1, LM)).reverse().map(y => ({id: String(y), label: `${LM}T/${y}`, ms: span(y, 1, LM), prev: list(y - 1, 1, LM)})),
    year: years.filter(y => span(y, 1, 12)).reverse().map(y => ({id: String(y), label: `Năm ${y}`, ms: span(y, 1, 12), prev: list(y - 1, 1, 12)})),
  };
  const MODES = [['month', 'Tháng'], ['ytd', 'Lũy kế năm'], ['year', 'Cả năm']].filter(([k]) => PERIODS[k].length);
  const st = {mode: PERIODS.ytd.length ? 'ytd' : MODES[0][0], id: null, view: 'abs'};
  const tools = make('div', 'txm-tools tov-tools');
  const sel = make('select'); sel.setAttribute('aria-label', 'Kỳ thống kê');
  const fill = () => { sel.replaceChildren(...PERIODS[st.mode].map(p => new Option(p.label, p.id))); st.id = PERIODS[st.mode][0].id; sel.value = st.id; };
  sel.addEventListener('change', () => { st.id = sel.value; draw(); });
  tools.append(seg('Loại kỳ', MODES, () => st.mode, k => { st.mode = k; fill(); draw(); }), sel, make('span', 'txf-gap'),
    seg('Hiển thị', [['abs', 'Giá trị'], ['pct', 'Tỷ trọng']], () => st.view, k => { st.view = k; draw(); }));
  const grid = make('div', 'tov-trade');
  const cols = PANELS.map(p => { const box = make('div', 'txm-p'); box.append(make('h4', 'txm-h', esc(p.t))); const list = make('div', 'txm-rows'); list.setAttribute('role', 'list'); box.append(list); grid.append(box); return list; });
  host.replaceChildren(tools, grid);
  const src = M.exp_textile?.url || 'https://www.customs.gov.vn/';
  const footN = make('div', 'pw-src'); host.closest('.card')?.append(footN);
  if (host.closest('.card')) host.closest('.card').dataset.refreshStatus = 'loaded';
  fill();

  function rowsOf(p, P) {
    const out = p.rows.map(([k, t]) => { const v = sum(k, P.ms), pv = P.prev ? sum(k, P.prev) : null;
      return {t, v, yoy: Number.isFinite(pv) && pv ? (v / pv - 1) * 100 : null}; });
    let base = out.reduce((s, r) => s + r.v, 0);
    if (p.total) {
      // "Khác" = tổng xuất khẩu hàng dệt, may − bốn thị trường đang có số tháng; chỉ hiện khi không âm.
      const T = sum(p.total, P.ms), pT = P.prev ? sum(p.total, P.prev) : null, other = T - base;
      const pParts = p.rows.map(([k]) => sum(k, P.prev));
      const pOther = Number.isFinite(pT) && pParts.every(Number.isFinite) ? pT - pParts.reduce((s, v) => s + v, 0) : null;
      if (other >= 0) out.push({t: 'Thị trường khác', v: other, oth: true, yoy: Number.isFinite(pOther) && pOther > 0 ? (other / pOther - 1) * 100 : null});
      base = T;
    }
    out.forEach(r => { r.share = base ? r.v / base * 100 : null; });
    return out.sort((a, b) => (a.oth ? 1 : 0) - (b.oth ? 1 : 0) || b.v - a.v);
  }
  function draw() {
    const P = PERIODS[st.mode].find(x => x.id === st.id) || PERIODS[st.mode][0];
    const all = PANELS.map(p => rowsOf(p, P)), pct = st.view === 'pct';
    const maxAbs = Math.max(...all.flat().map(r => r.v));  // cùng thang cho ba khu vực ở chế độ giá trị
    all.forEach((rows, i) => {
      const maxP = Math.max(...rows.map(r => r.share));
      cols[i].replaceChildren(...rows.map(r => {
        const b = make('div', `txm-row${r.oth ? ' oth' : ''}`); b.setAttribute('role', 'listitem'); b.tabIndex = 0;
        const w = pct ? r.share / maxP * 100 : r.v / maxAbs * 100;
        b.innerHTML = `<span class="txm-name" title="${esc(r.t)}">${esc(r.t)}</span><span class="txm-track"><span class="txm-fill${PANELS[i].k === 'imp' ? ' tov-imp' : ''}" style="width:${w.toFixed(1)}%"></span></span>` +
          `<span class="txm-num">${pct ? nf(r.share, 1) + '%' : nf(r.v / 1000, 2) + ' tỷ'}<s>·</s>${Number.isFinite(r.yoy) ? `<em class="${cls(r.yoy)}">${sg(r.yoy, 1)}%</em>` : '<em>—</em>'}</span>`;
        hover(b, e => { const rows2 = [{label: 'Kim ngạch', value: `${nf(r.v, 1)} triệu USD`}, {label: `Tỷ trọng trong ${PANELS[i].share}`, value: `${nf(r.share, 1)}%`}];
          if (Number.isFinite(r.yoy)) rows2.push({label: 'So với cùng kỳ', value: `${sg(r.yoy, 1)}%`});
          tipOn(e, `${r.t} · ${P.label}`, rows2); });
        return b;
      }));
    });
    footN.innerHTML = `Nguồn: <a href="${esc(src)}" target="_blank" rel="noopener">Hải quan Việt Nam</a> · Kỳ: ${esc(P.label)}, so với cùng kỳ năm trước · tỷ USD`;
  }
  draw();
})();

/* ---------- 0.3 Doanh nghiệp niêm yết × công đoạn ---------- */
(function exposure() {
  const host = document.getElementById('tovExposure'); const E = O.exposure;
  if (!host || !E || !(E.companies || []).length) { host?.closest('section')?.remove(); return; }
  const TYPES = {direct: ['Trực tiếp', C.navy], subsidiary: ['Qua công ty con', C.sub], associate: ['Qua công ty liên kết', C.assoc]};
  const grid = make('div', 'tov-exp'); grid.style.setProperty('--n', E.cols.length);
  grid.append(make('div', 'tov-exp-h tov-exp-co', 'Doanh nghiệp'), ...E.cols.map(c => make('div', 'tov-exp-h', esc(c.t))));
  const info = co => {
    const rows = [{label: 'Sàn', value: `${co.exchange || '—'}${co.status ? ' · ' + co.status : ''}`}];
    const part = E.cols.filter(c => co.stages?.[c.k]).map(c => `${c.t} (${TYPES[co.stages[c.k].type]?.[0].toLowerCase() || ''})`);
    if (part.length) rows.push({label: 'Công đoạn', value: part.join('; ')});
    [['products', 'Sản phẩm chính'], ['capacity', 'Công suất'], ['model', 'Mô hình kinh doanh'], ['revenue_mix', 'Cơ cấu doanh thu'], ['data_year', 'Năm dữ liệu']]
      .forEach(([k, l]) => { if (co[k]) rows.push({label: l, value: String(co[k])}); });
    return rows;
  };
  E.companies.forEach(co => {
    const head = make('div', 'tov-exp-co tov-exp-tk', `<b>${esc(co.ticker)}</b><span>${esc(co.exchange || '')}</span><small>${esc(co.short || co.name || '')}</small>`);
    head.tabIndex = 0; hover(head, e => tipOn(e, `${co.ticker} · ${co.name || ''}`, info(co)));
    grid.append(head);
    E.cols.forEach((c, i) => {
      const s = co.stages?.[c.k], prev = co.stages?.[E.cols[i - 1]?.k], next = co.stages?.[E.cols[i + 1]?.k];
      const cell = make('div', 'tov-exp-c');
      if (s && TYPES[s.type]) {
        const bar = make('span', `tov-band tov-${s.type}${prev && prev.type === s.type ? ' l' : ''}${next && next.type === s.type ? ' r' : ''}`);
        cell.append(bar); cell.tabIndex = 0;
        hover(cell, e => tipOn(e, `${co.ticker} · ${c.t}`, [{label: 'Hình thức', value: TYPES[s.type][0]}].concat(s.note ? [{label: 'Chi tiết', value: s.note}] : [])));
      }
      grid.append(cell);
    });
  });
  const legend = make('div', 'txf-legend tov-legend', Object.values(TYPES).map(([t, c]) => `<span class="li"><span class="dot" style="background:${c}"></span>${t}</span>`).join('') + '<span class="li tov-empty-li"><span class="dot"></span>Không tham gia</span>');
  const wrap = make('div', 'tov-scroll'); wrap.append(grid);
  host.replaceChildren(legend, wrap);
  const n = new Set(E.companies.flatMap(c => c.sources || [])).size;
  foot(host, `Nguồn: báo cáo thường niên, BCTC, website doanh nghiệp (${n} tài liệu, xem từng mã) · kiểm ${esc((E.checked || '').split('-').reverse().join('/'))}`);
})();

/* ---------- 0.4 Mô hình kinh doanh may mặc ---------- */
(function models() {
  const host = document.getElementById('tovModels'); const MD = O.models; if (!host || !MD) return;
  const grid = make('div', 'tov-mx'); grid.style.setProperty('--n', MD.cols.length);
  grid.append(make('div', 'tov-mx-h tov-mx-k', 'Mô hình'), ...MD.cols.map(c => make('div', 'tov-mx-h', esc(c))));
  MD.rows.forEach(r => {
    grid.append(make('div', 'tov-mx-k', `<b>${esc(r.k)}</b><small>${esc(r.d)}</small>`));
    r.on.forEach((v, i) => { const c = make('div', 'tov-mx-c'); if (v) { c.append(make('span', 'tov-mx-on')); c.setAttribute('aria-label', `${r.k}: ${MD.cols[i]}`); } grid.append(c); });
  });
  host.replaceChildren(grid, make('p', 'tov-mx-note', esc(MD.note || '')));
  foot(host, 'Nguồn: FinSuccess tổng hợp');
})();
})();
