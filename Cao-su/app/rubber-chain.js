/* Cao su › Tổng quan › Bản đồ ngành: 3 sơ đồ thay cho sơ đồ ValueChain cũ (02/12/2026, theo yêu cầu người dùng).
   0.1 Chuỗi giá trị cao su tự nhiên (5 công đoạn + dải doanh nghiệp niêm yết)
   0.2 Khai thác giá trị tài sản vườn cây (tái canh · thanh lý · chuyển đổi đất)
   0.3 Hệ sinh thái thị trường cao su (cung · cầu · cao su tổng hợp → giá tham chiếu)
   HTML + CSS, đường nối SVG vuông góc vẽ theo vị trí thật của nút (vẽ lại khi đổi kích thước).
   Chỉ gắn số đã có nguồn trong RUBBER_DATA (FAOSTAT, Hải quan, thuyết minh BCTC, sàn SHFE/INE, World Bank); không có số thì chỉ hiện cấu trúc.
   Doanh nghiệp chỉ gắn vào công đoạn có số xác nhận (data/rubber/ops.json, báo cáo SXKD tháng DPR, hồ sơ doanh nghiệp).
   Bấm mã hoặc công đoạn → lọc bảng Doanh nghiệp niêm yết (sự kiện vc:select, như sơ đồ cũ); bấm lại hoặc vùng trống để bỏ lọc. */
(() => {
'use strict';
const D = window.RUBBER_DATA;
if (!D) return;
const S = D.series || {}, OPS = (D.ops && D.ops.companies) || {}, DM = (D.demand && D.demand.series) || {};
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const recs = k => (S[k] && S[k].records) || [];
const dL = d => d.slice(0, 10).split('-').reverse().join('/');
const mL = ym => `T${+ym.slice(5, 7)}/${ym.slice(0, 4)}`;
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- số đã xác minh ---------- */
const fao = c => { const r = ((DM.fao && DM.fao.records) || []).filter(x => x.country === c && fin(x.area_ha)); return r.at(-1); };
const opsLast = t => { const a = (OPS[t] && OPS[t].annual) || []; return [...a].sort((x, y) => String(x.period) < String(y.period) ? -1 : 1).at(-1); };
const opsVal = (t, k) => { const r = opsLast(t); return r && fin(r[k]) ? {v: r[k], y: r.period} : null; };
function ytdExport() {
  const q = recs('exp_q'); if (!q.length) return null;
  const last = q.at(-1).date, y = last.slice(0, 4), M = +last.slice(5);
  const v = q.filter(r => r.date.startsWith(y) && +r.date.slice(5) <= M).reduce((s, r) => s + r.value, 0);
  return {v, M, y};
}
const COS = {};
(D.fin && D.fin.companies || []).forEach(c => { COS[c.ticker] = c.note || ''; });

/* ---------- tooltip dùng chung ---------- */
let tip;
function showTip(e, html) {
  if (!tip) { tip = el('div', 'rc-tip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip); }
  tip.innerHTML = html; tip.hidden = false;
  const r = (e.currentTarget || e.target).getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
  if (y < 8) y = r.bottom + 8;
  x = Math.max(8, Math.min(x, innerWidth - w - 8));
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const hideTip = () => { if (tip) tip.hidden = true; };

/* ---------- đường nối vuông góc theo vị trí thật ---------- */
// gaps: [{from:[id…], to:[id…], dash?}] ; vẽ: nguồn → thanh dọc giữa khe → đích. Khi xếp chồng (màn hẹp) thì ẩn SVG, CSS vẽ mũi tên dọc.
function wires(box, svg, gaps, opt = {}) {
  const draw = animate => {
    const B = box.getBoundingClientRect();
    svg.setAttribute('width', B.width); svg.setAttribute('height', B.height); svg.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`);
    if (box.offsetWidth < (opt.minWidth || 760)) { svg.innerHTML = ''; return; }
    const R = id => { const n = box.querySelector(`[data-n="${id}"]`); if (!n) return null; const r = n.getBoundingClientRect(); return {l: r.left - B.left, r: r.right - B.left, t: r.top - B.top, b: r.bottom - B.top, cy: r.top - B.top + r.height / 2, cx: r.left - B.left + r.width / 2}; };
    let out = '';
    gaps.forEach((g, gi) => {
      const src = g.from.map(R).filter(Boolean), dst = g.to.map(R).filter(Boolean); if (!src.length || !dst.length) return;
      if (g.down) {  // từ đáy các nút nguồn xuống đỉnh nút đích (sơ đồ 0.3)
        const yb = (Math.max(...src.map(s => s.b)) + Math.min(...dst.map(d => d.t))) / 2;
        src.forEach((s, i) => { out += `<path class="rc-w${g.dash ? ' dash' : ''}" data-a="${g.from[i]}" data-b="${g.to.join(' ')}" d="M${s.cx} ${s.b} V${yb}"/>`; });
        const xs = [...src.map(s => s.cx), ...dst.map(d => d.cx)];
        out += `<path class="rc-w${g.dash ? ' dash' : ''}" data-a="${g.from.join(' ')}" data-b="${g.to.join(' ')}" d="M${Math.min(...xs)} ${yb} H${Math.max(...xs)}"/>`;
        dst.forEach((d, i) => { out += `<path class="rc-w${g.dash ? ' dash' : ''}" data-a="${g.from.join(' ')}" data-b="${g.to[i]}" d="M${d.cx} ${yb} V${d.t - 2}" marker-end="url(#rc-ar-${opt.key})"/>`; });
        return;
      }
      const x0 = Math.max(...src.map(s => s.r)), x1 = Math.min(...dst.map(d => d.l)), xb = (x0 + x1) / 2;
      if (src.length === 1 && dst.length === 1 && Math.abs(src[0].cy - dst[0].cy) < 3) {
        out += `<path class="rc-w" data-a="${g.from[0]}" data-b="${g.to[0]}" d="M${src[0].r} ${src[0].cy} H${dst[0].l - 2}" marker-end="url(#rc-ar-${opt.key})"/>`; return;
      }
      src.forEach((s, i) => { out += `<path class="rc-w" data-a="${g.from[i]}" data-b="${g.to.join(' ')}" d="M${s.r} ${s.cy} H${xb}"/>`; });
      const ys = [...src.map(s => s.cy), ...dst.map(d => d.cy)];
      out += `<path class="rc-w" data-a="${g.from.join(' ')}" data-b="${g.to.join(' ')}" d="M${xb} ${Math.min(...ys)} V${Math.max(...ys)}"/>`;
      dst.forEach((d, i) => { out += `<path class="rc-w" data-a="${g.from.join(' ')}" data-b="${g.to[i]}" d="M${xb} ${d.cy} H${d.l - 2}" marker-end="url(#rc-ar-${opt.key})"/>`; });
    });
    svg.innerHTML = `<defs><marker id="rc-ar-${opt.key}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" class="rc-ar"/></marker></defs>` + out;
    if (animate && !RM) svg.querySelectorAll('.rc-w').forEach((p, i) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.transition = 'none';
      requestAnimationFrame(() => { p.style.transition = `stroke-dashoffset 520ms ease ${Math.min(i * 25, 400)}ms`; p.style.strokeDashoffset = 0; setTimeout(() => { p.style.strokeDasharray = ''; p.style.transition = ''; }, 1000 + Math.min(i * 25, 400)); }); });
  };
  let drawn = false, pend = 0;
  const go = () => { if (!box.offsetWidth) return; draw(!drawn); drawn = true; };
  if ('ResizeObserver' in window) new ResizeObserver(() => { cancelAnimationFrame(pend); pend = requestAnimationFrame(() => { if (drawn) draw(false); }); }).observe(box);
  appear(box.closest('.rc'), go);
  return () => draw(false);
}
// Hiện mờ dần khi cuộn tới (một lần); không có IntersectionObserver thì hiện luôn.
function appear(card, cb) {
  if (!card) return cb();
  if (RM || !('IntersectionObserver' in window)) { card.classList.add('rc-in'); return cb(); }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && e.target.offsetWidth)) { io.disconnect(); card.classList.add('rc-in'); cb(); } }, {threshold: 0.15});
  io.observe(card);
}
function hoverLinks(box, svg) {
  const on = ids => {
    box.classList.add('rc-dim');
    box.querySelectorAll('[data-n]').forEach(n => n.classList.toggle('hl', ids.includes(n.dataset.n)));
    svg.querySelectorAll('.rc-w').forEach(p => { const a = p.dataset.a.split(' '), b = p.dataset.b.split(' '); p.classList.toggle('hl', ids.some(i => a.includes(i) || b.includes(i))); });
  };
  const off = () => { box.classList.remove('rc-dim'); box.querySelectorAll('.hl').forEach(n => n.classList.remove('hl')); };
  return {on, off};
}

/* =========================== 0.1 CHUỖI GIÁ TRỊ =========================== */
const STAGES = [['garden', '01', 'Vườn cây cao su'], ['tap', '02', 'Khai thác mủ'], ['proc', '03', 'Chế biến'], ['dist', '04', 'Phân phối'], ['use', '05', 'Nhu cầu cuối']];
function companyRows() {
  const rows = [];
  const area = t => { const r = opsLast(t); if (!r) return ''; const a = r.area_by_country || {}; const parts = Object.entries(a).filter(([, v]) => fin(v) && v > 0).map(([k, v]) => `${nf(v)} ha (${{VN: 'Việt Nam', Lao: 'Lào', Cambodia: 'Campuchia'}[k] || k})`);
    return parts.length ? parts.join(' · ') : fin(r.area_total_ha) ? nf(r.area_total_ha) + ' ha' : ''; };
  ['GVR', 'PHR', 'TRC', 'DRI'].forEach(t => {
    const r = opsLast(t); if (!r || !fin(r.tapped_t)) return;
    rows.push({tk: t, s: 1, e: 2, tip: `<b>${t}</b> · ${esc(COS[t])}<br>Diện tích ${r.period}: ${area(t) || '—'}<br>Khai thác ${r.period}: ${nf(r.tapped_t)} tấn${t === 'GVR' ? ' (toàn tập đoàn)' : ''}`});
  });
  const dpr = (D.dpr_monthly && D.dpr_monthly.months) || [];
  const dl = [...dpr].sort((x, y) => x.period < y.period ? -1 : 1).at(-1);
  if (dl && fin(dl.processed_t) && fin(dl.sold_export_t) && fin(dl.sold_domestic_t)) {
    const pp = Object.entries(dl.processed_by_product || {}).filter(([, v]) => fin(v) && v > 0).map(([k]) => k.replace(/ \(.*\)/, '')).join(', ');
    rows.push({tk: 'DPR', s: 1, e: 4, tip: `<b>DPR</b> · ${esc(COS.DPR)}<br>${mL(dl.period)}: khai thác ${nf(dl.tapped_t, 1)} tấn, chế biến ${nf(dl.processed_t, 1)} tấn (${esc(pp)})<br>Bán xuất khẩu ${nf(dl.sold_export_t, 1)} tấn · nội địa ${nf(dl.sold_domestic_t, 1)} tấn`});
  }
  ['DRC', 'CSM', 'SRC'].forEach(t => { if (COS[t]) rows.push({tk: t, s: 5, e: 5, tip: `<b>${t}</b> · ${esc(COS[t])}`, tire: true}); });
  // xếp hàng: mã có khoảng công đoạn không chồng nhau dùng chung một hàng
  const lanes = [];
  rows.forEach(r => { let L = lanes.find(l => l.every(x => x.e < r.s || x.s > r.e)); if (!L) { L = []; lanes.push(L); } L.push(r); });
  return {rows, lanes};
}
function chainViz() {
  const fv = {vn: fao('Viet Nam'), kh: fao('Cambodia'), la: fao("Lao People's Democratic Republic")};
  const ex = ytdExport();
  const area = (n, r) => r ? `<li><span>${n}</span><b>${nf(r.area_ha / 1000, 1)}<small> nghìn ha</small></b></li>` : `<li><span>${n}</span></li>`;
  const yr = (fv.vn || fv.kh || fv.la || {}).year;
  const card = el('div', 'card rc rc-vc value-chain-card');
  card.dataset.blockId = 'cs-01'; card.dataset.updateKind = 'static'; card.dataset.cadence = 'rare';
  card.innerHTML = `<div class="rc-head"><h3 class="rc-title">Chuỗi giá trị cao su tự nhiên</h3><div class="rc-status vc-status" hidden></div></div>
  <div class="rc-flow rc-flow5">
    <svg class="rc-svg" aria-hidden="true"></svg>
    <div class="rc-col" data-s="garden"><div class="rc-sh"><i>01</i>Vườn cây cao su</div>
      <div class="rc-node main" data-n="garden"><ul class="rc-kv">${area('Việt Nam', fv.vn)}${area('Campuchia', fv.kh)}${area('Lào', fv.la)}</ul>
        <p class="rc-sub">Doanh nghiệp và hộ tiểu điền</p>${yr ? `<p class="rc-note">Diện tích thu hoạch ${yr} · FAOSTAT</p>` : ''}</div></div>
    <div class="rc-col" data-s="tap"><div class="rc-sh"><i>02</i>Khai thác mủ</div>
      <div class="rc-node main" data-n="tap"><ul class="rc-tags"><li>Mủ nước</li><li>Mủ tạp</li></ul><p class="rc-sub">Cạo mủ trên vườn cây tự quản lý</p></div>
      <div class="rc-node mini" data-n="buy"><b>Thu mua bên ngoài</b><p class="rc-sub">Hộ tiểu điền, đại lý</p></div></div>
    <div class="rc-col" data-s="proc"><div class="rc-sh"><i>03</i>Chế biến</div>
      <div class="rc-node main" data-n="proc"><div class="rc-subnodes">
        <div><b>SVR</b><span>Cao su định chuẩn kỹ thuật</span></div><div><b>RSS</b><span>Cao su tờ xông khói</span></div><div><b>Latex</b><span>Mủ cao su cô đặc</span></div></div></div></div>
    <div class="rc-col" data-s="dist"><div class="rc-sh"><i>04</i>Phân phối</div>
      <div class="rc-node" data-n="exp"><b>Xuất khẩu</b><p class="rc-sub">Trung Quốc, các thị trường khác</p>${ex ? `<p class="rc-fig"><b>${nf(ex.v / 1000, 2)}</b> triệu tấn<span>${ex.M} tháng ${ex.y} · Hải quan, rổ "Cao su"</span></p>` : ''}</div>
      <div class="rc-node" data-n="dom"><b>Tiêu thụ nội địa</b><p class="rc-sub">Doanh nghiệp sản xuất sản phẩm cao su</p></div></div>
    <div class="rc-col" data-s="use"><div class="rc-sh"><i>05</i>Nhu cầu cuối</div>
      <div class="rc-node" data-n="tire"><b>Săm lốp</b></div><div class="rc-node" data-n="glove"><b>Găng tay</b></div>
      <div class="rc-node" data-n="ind"><b>Sản phẩm công nghiệp, tiêu dùng khác</b></div></div>
  </div>
  <div class="rc-band"><div class="rc-band-h">Doanh nghiệp niêm yết</div><div class="rc-lanes"></div></div>
  <div class="pw-src">Nguồn: FAOSTAT; Cục Hải quan; báo cáo thường niên, BCTC, báo cáo SXKD tháng của doanh nghiệp</div>`;
  const flow = card.querySelector('.rc-flow'), svg = card.querySelector('.rc-svg');
  const STG = {garden: ['garden'], tap: ['tap', 'buy'], proc: ['proc'], dist: ['exp', 'dom'], use: ['tire', 'glove', 'ind']};
  const redraw = wires(flow, svg, [{from: ['garden'], to: ['tap']}, {from: ['tap', 'buy'], to: ['proc']}, {from: ['proc'], to: ['exp', 'dom']}, {from: ['exp', 'dom'], to: ['tire', 'glove', 'ind']}], {key: 'vc'});
  const H = hoverLinks(flow, svg);
  // dải doanh nghiệp
  const {rows, lanes} = companyRows(), host = card.querySelector('.rc-lanes');
  lanes.forEach(L => { const ln = el('div', 'rc-lane'); L.forEach(r => {
    const lbl = STAGES.slice(r.s - 1, r.e).map(x => x[2]); const span = r.tire ? 'Săm lốp' : lbl.length > 1 ? `${lbl[0]} → ${lbl.at(-1)}` : lbl[0];
    const b = el('div', 'rc-bar' + (r.s === r.e ? ' one' : '') + (r.tire ? ' tire' : ''), `<button type="button" class="rc-chip" data-tk="${r.tk}" aria-label="${r.tk}: ${span}">${r.tk}</button><span class="rc-span">${span}</span>`);
    b.style.gridColumn = `${r.s} / ${r.e + 1}`; b.dataset.s = r.s; b.dataset.e = r.e; ln.append(b); }); host.append(ln); });
  const stagesOf = r => STAGES.slice(r.s - 1, r.e).map(s => s[0]);
  const codesOf = st => rows.filter(r => stagesOf(r).includes(st)).map(r => r.tk);
  // hover
  card.querySelectorAll('.rc-col').forEach(c => {
    c.addEventListener('mouseenter', () => { H.on(STG[c.dataset.s]); card.querySelectorAll('.rc-chip').forEach(x => x.classList.toggle('hl', codesOf(c.dataset.s).includes(x.dataset.tk))); });
    c.addEventListener('mouseleave', () => { H.off(); card.querySelectorAll('.rc-chip.hl').forEach(x => x.classList.remove('hl')); });
  });
  card.querySelectorAll('.rc-chip').forEach(ch => {
    const r = rows.find(x => x.tk === ch.dataset.tk);
    const enter = e => { H.on(stagesOf(r).flatMap(s => STG[s])); card.querySelectorAll('.rc-col').forEach(c => c.classList.toggle('on', stagesOf(r).includes(c.dataset.s))); showTip(e, r.tip); };
    const leave = () => { H.off(); card.querySelectorAll('.rc-col.on').forEach(c => c.classList.remove('on')); hideTip(); };
    ch.addEventListener('mouseenter', enter); ch.addEventListener('focus', enter); ch.addEventListener('mouseleave', leave); ch.addEventListener('blur', leave);
  });
  // bấm: lọc bảng Doanh nghiệp niêm yết (Tài chính ngành › 02), như sơ đồ cũ
  let sel = null;
  const status = card.querySelector('.rc-status');
  const apply = (key, codes, label) => {
    sel = key; document.dispatchEvent(new CustomEvent('vc:select', {detail: codes ? {codes, label} : {}}));
    card.querySelectorAll('.rc-chip').forEach(x => x.classList.toggle('sel', !!codes && codes.includes(x.dataset.tk)));
    card.querySelectorAll('.rc-col').forEach(c => c.classList.toggle('sel', key === 's:' + c.dataset.s));
    status.hidden = !codes;
    status.innerHTML = codes ? `Đang lọc bảng doanh nghiệp theo <b>${esc(label)}</b> (${codes.join(', ')}) · <button type="button">Xem bảng</button> · <span role="button" tabindex="0" class="rc-reset">Bỏ lọc</span>` : '';
    status.querySelector('.rc-reset')?.addEventListener('click', ev => { ev.stopPropagation(); apply(null); });
  };
  card.addEventListener('click', e => {
    const ch = e.target.closest('.rc-chip'), col = e.target.closest('.rc-col');
    if (e.target.closest('.rc-status')) return;
    if (ch) { const k = 't:' + ch.dataset.tk; return sel === k ? apply(null) : apply(k, [ch.dataset.tk], ch.dataset.tk); }
    if (col) { const k = 's:' + col.dataset.s, codes = codesOf(col.dataset.s), lab = STAGES.find(s => s[0] === col.dataset.s)[2];
      if (!codes.length || sel === k) return apply(null); return apply(k, codes, lab); }
    if (sel) apply(null);
  });
  return {card, redraw};
}

/* =========================== 0.2 TÀI SẢN VƯỜN CÂY =========================== */
function landViz() {
  const list = (k, tks) => tks.map(t => ({t, x: opsVal(t, k)})).filter(o => o.x && o.x.v > 0).sort((a, b) => b.x.v - a.x.v);
  const figs = (k, tks, unit = 'tỷ đồng') => { const L = list(k, tks); if (!L.length) return ''; const y = L[0].x.y;
    return `<p class="rc-fig2">${L.map(o => `<span><i>${o.t}</i>${nf(o.x.v, 1)}</span>`).join('')}<em>${unit} · ${y} · thuyết minh BCTC</em></p>`; };
  const chips = tks => tks.length ? `<div class="rc-chips">${tks.map(t => `<span class="rc-chip sm" data-tk="${t}">${t}</span>`).join('')}</div>` : '';
  const liq = list('liquidation_bvnd', ['GVR', 'PHR', 'DPR', 'TRC', 'DRI']).map(o => o.t);
  const kcn = list('kcn_bvnd', ['GVR', 'PHR', 'DPR', 'TRC', 'DRI']).map(o => o.t), comp = list('land_comp_bvnd', ['GVR', 'PHR', 'DPR', 'TRC', 'DRI']).map(o => o.t);
  // dự án chuyển đổi đất có diện tích (khâu pháp lý), mỗi dự án một dòng
  const proj = []; Object.entries(OPS).forEach(([t, o]) => (o.land_events || []).forEach(e => {
    if (e.stage === 'pháp lý' && fin(e.ha) && e.ha >= 100 && /KCN/.test(e.project || '') && !proj.some(p => p.p === e.project)) proj.push({t, p: e.project.replace(/\s*\(.*\)/, ''), ha: e.ha, y: (e.date || '').slice(0, 4)}); }));
  proj.sort((a, b) => b.ha - a.ha);
  const gvrA = opsVal('GVR', 'area_total_ha');
  const card = el('div', 'card rc rc-land'); card.dataset.blockId = 'cs-02'; card.dataset.updateKind = 'manual'; card.dataset.cadence = 'annual';
  card.innerHTML = `<div class="rc-head"><h3 class="rc-title">Khai thác giá trị tài sản vườn cây</h3></div>
  <div class="rc-flow rc-flowL">
    <svg class="rc-svg" aria-hidden="true"></svg>
    <div class="rc-lc"><div class="rc-node main asset" data-n="asset"><b>Vườn cây cao su</b><p class="rc-sub">Quỹ đất gắn với vườn cây</p>${gvrA ? `<p class="rc-fig"><b>${nf(gvrA.v)}</b> ha<span>GVR toàn tập đoàn · ${gvrA.y}</span></p>` : ''}</div></div>
    <div class="rc-lr" data-r="1"><div class="rc-node br" data-n="b1"><b>Tái canh</b></div><div class="rc-node" data-n="b1a"><b>Vườn cây mới</b><p class="rc-sub">Hết chu kỳ khai thác → trồng lại</p></div><div class="rc-node" data-n="b1b"><b>Khai thác mủ trong tương lai</b></div></div>
    <div class="rc-lr" data-r="2"><div class="rc-node br" data-n="b2"><b>Thanh lý cây</b><p class="rc-sub">Có thể đi cùng tái canh hoặc chuyển đổi đất</p>${chips(liq)}</div><div class="rc-node" data-n="b2a"><b>Gỗ cao su</b></div><div class="rc-node" data-n="b2b"><b>Thu nhập thanh lý</b>${figs('liquidation_bvnd', ['GVR', 'PHR', 'DPR', 'TRC', 'DRI'])}</div></div>
    <div class="rc-lr" data-r="3"><div class="rc-node br" data-n="b3"><b>Chuyển đổi mục đích sử dụng đất</b>${chips([...new Set([...kcn, ...comp])])}</div><div class="rc-node" data-n="b3a"><b>Quy hoạch, thủ tục pháp lý</b></div>
      <div class="rc-stack"><div class="rc-node" data-n="b3x"><b>Phát triển khu công nghiệp</b>${figs('kcn_bvnd', ['GVR', 'PHR', 'DPR', 'TRC', 'DRI'])}${proj.length ? `<ul class="rc-proj">${proj.slice(0, 3).map(p => `<li><i>${p.t}</i>${esc(p.p)}<b>${nf(p.ha)} ha</b></li>`).join('')}</ul>` : ''}</div>
        <div class="rc-node" data-n="b3y"><b>Bồi thường, hỗ trợ khi thu hồi đất</b>${figs('land_comp_bvnd', ['GVR', 'PHR', 'DPR', 'TRC', 'DRI'])}</div>
        <div class="rc-node" data-n="b3z"><b>Khai thác khác theo quy hoạch được duyệt</b></div></div></div>
  </div>
  <div class="pw-src">Nguồn: thuyết minh BCTC hợp nhất, báo cáo thường niên, nghị quyết HĐQT của doanh nghiệp</div>`;
  const flow = card.querySelector('.rc-flow'), svg = card.querySelector('.rc-svg');
  const redraw = wires(flow, svg, [{from: ['asset'], to: ['b1', 'b2', 'b3']}, {from: ['b1'], to: ['b1a']}, {from: ['b1a'], to: ['b1b']}, {from: ['b2'], to: ['b2a']}, {from: ['b2a'], to: ['b2b']},
    {from: ['b3'], to: ['b3a']}, {from: ['b3a'], to: ['b3x', 'b3y', 'b3z']}], {key: 'ld'});
  const H = hoverLinks(flow, svg), ROW = {1: ['asset', 'b1', 'b1a', 'b1b'], 2: ['asset', 'b2', 'b2a', 'b2b'], 3: ['asset', 'b3', 'b3a', 'b3x', 'b3y', 'b3z']};
  card.querySelectorAll('.rc-lr').forEach(r => [...r.querySelectorAll('.rc-node')].forEach(n => { n.addEventListener('mouseenter', () => H.on(ROW[r.dataset.r])); n.addEventListener('mouseleave', H.off); }));
  card.querySelectorAll('.rc-chip').forEach(ch => {
    const t = ch.dataset.tk, n = [['liquidation_bvnd', 'Thanh lý'], ['kcn_bvnd', 'KCN'], ['land_comp_bvnd', 'Bồi thường']].map(([k, l]) => { const x = opsVal(t, k); return x && x.v > 0 ? `${l} ${x.y}: ${nf(x.v, 1)} tỷ đồng` : ''; }).filter(Boolean);
    ch.addEventListener('mouseenter', e => showTip(e, `<b>${t}</b> · ${esc(COS[t] || '')}<br>${n.join('<br>')}`)); ch.addEventListener('mouseleave', hideTip);
  });
  return {card, redraw};
}

/* =========================== 0.3 HỆ SINH THÁI THỊ TRƯỜNG =========================== */
function marketViz() {
  const last = k => recs(k).at(-1), ago = (k, n) => { const r = recs(k); return r.length > n ? r[r.length - 1 - n] : null; };
  const vn = fao('Viet Nam'), tire = (DM.cn_tire_output && DM.cn_tire_output.records || []).filter(r => fin(r.value) && !String(r.date).includes('_')).at(-1);
  const imp = (DM.cn_nr_sr_import && DM.cn_nr_sr_import.records || []).filter(r => fin(r.value)).at(-1), br = last('shfe_br');
  const item = (t, fig) => `<li><span>${t}</span>${fig ? `<em>${fig}</em>` : ''}</li>`;
  const px = [];
  const t20 = last('wb_tsr20');
  if (t20) { const p = recs('wb_tsr20').at(-13); px.push({k: 'wb_tsr20', n: 'TSR 20', c: 'SGX/SICOM · World Bank, bình quân tháng', v: nf(t20.value, 2), u: 'USD/kg', d: mL(t20.date), ch: p ? (t20.value / p.value - 1) * 100 : null, chl: 'so cùng kỳ', sp: recs('wb_tsr20').slice(-24).map(r => r.value)}); }
  [['shfe_ru', 'SHFE RU', 'Cao su tự nhiên · HĐ liên tục, giá thanh toán'], ['ine_nr', 'INE NR', 'TSR 20 · HĐ liên tục, giá thanh toán']].forEach(([k, n, c]) => {
    const r = last(k); if (!r) return; const p = ago(k, 20);
    px.push({k, n, c, v: nf(r.value), u: 'CNY/tấn', d: dL(r.date), ch: p ? (r.value / p.value - 1) * 100 : null, chl: 'so 20 phiên trước', sp: recs(k).slice(-120).map(x => x.value)}); });
  const card = el('div', 'card rc rc-mkt'); card.dataset.blockId = 'cs-03'; card.dataset.updateKind = 'public'; card.dataset.cadence = 'daily';
  card.innerHTML = `<div class="rc-head"><h3 class="rc-title">Hệ sinh thái thị trường cao su</h3></div>
  <div class="rc-flow rc-flowM">
    <svg class="rc-svg" aria-hidden="true"></svg>
    <div class="rc-grp" data-n="sup"><div class="rc-gh">Nguồn cung cao su tự nhiên</div><ul class="rc-list">
      ${item('Diện tích khai thác', vn ? `Việt Nam ${nf(vn.area_ha / 1000, 1)} nghìn ha (${vn.year})` : '')}${item('Năng suất vườn cây', vn && fin(vn.yield_kg_ha) ? `Việt Nam ${nf(vn.yield_kg_ha)} kg/ha (${vn.year})` : '')}
      ${item('Mùa vụ, thời tiết')}${item('Sản lượng các nước sản xuất lớn', vn && fin(vn.production_t) ? `Việt Nam ${nf(vn.production_t / 1e6, 2)} triệu tấn (${vn.year})` : '')}</ul></div>
    <div class="rc-grp" data-n="dem"><div class="rc-gh">Nhu cầu tiêu thụ</div><ul class="rc-list">
      ${item('Sản xuất ô tô')}${item('Sản xuất săm lốp', tire ? `Lốp ô tô Trung Quốc ${mL(tire.date)}: ${nf(tire.value, 0)} vạn chiếc${fin(tire.yoy_pub) ? ` (${sg(tire.yoy_pub)}%)` : ''}` : '')}
      ${item('Nhu cầu thay thế lốp xe')}${item('Nhập khẩu cao su của Trung Quốc', imp ? `${mL(imp.date)}: ${nf(imp.value)} vạn tấn${fin(imp.yoy_pub) ? ` (${sg(imp.yoy_pub)}%)` : ''}, gồm cả tổng hợp` : '')}</ul></div>
    <div class="rc-grp" data-n="syn"><div class="rc-gh">Cao su tổng hợp</div>
      <div class="rc-mini"><span>Nguyên liệu hóa dầu</span><i aria-hidden="true">→</i><span>Butadiene, Styrene</span><i aria-hidden="true">→</i><span>Cao su tổng hợp</span></div>
      <p class="rc-sub">Thay thế một phần hoặc phối trộn với cao su tự nhiên trong một số ứng dụng</p>
      ${br ? `<p class="rc-fig"><b>${nf(br.value)}</b> CNY/tấn<span>SHFE BR (butadiene) · ${dL(br.date)}</span></p>` : ''}</div>
    <div class="rc-price" data-n="price"><div class="rc-gh">Giá cao su thế giới · hợp đồng tham chiếu</div><div class="rc-px">
      ${px.map(p => `<div class="rc-pxi"><div class="rc-pxh"><b>${p.n}</b><span>${esc(p.c)}</span></div><div class="rc-pxv">${p.v}<small> ${p.u}</small></div>
        <div class="rc-pxd">${p.d}${fin(p.ch) ? ` · <span class="${p.ch >= 0 ? 'up' : 'dn'}">${sg(p.ch)}%</span> ${p.chl}` : ''}</div><div class="rc-spark" data-k="${p.k}"></div></div>`).join('')}</div></div>
  </div>
  <div class="pw-src">Nguồn: World Bank; SHFE, INE qua Sina Finance; FAOSTAT; Cục Thống kê, Hải quan Trung Quốc</div>`;
  const flow = card.querySelector('.rc-flow'), svg = card.querySelector('.rc-svg');
  const redraw = wires(flow, svg, [{from: ['sup', 'dem', 'syn'], to: ['price'], down: true, dash: true}], {key: 'mk', minWidth: 700});
  const H = hoverLinks(flow, svg);
  card.querySelectorAll('.rc-grp').forEach(g => { g.addEventListener('mouseenter', () => H.on([g.dataset.n, 'price'])); g.addEventListener('mouseleave', H.off); });
  appear(card, () => { if (window.ChartTypes) px.forEach(p => ChartTypes.spark(card.querySelector(`.rc-spark[data-k="${p.k}"]`), p.sp, p.k === 'wb_tsr20' ? '#427A5B' : '#52789C')); });
  return {card, redraw};
}

/* ---------- gắn vào trang ---------- */
function build(pane) {
  const out = [];
  [['0.1', 'Cao su đi từ vườn cây nào, qua khâu nào, tới ai?', chainViz], ['0.2', 'Vườn cây tạo thêm giá trị từ đâu ngoài mủ?', landViz],
    ['0.3', 'Những yếu tố nào hình thành giá cao su thế giới?', marketViz]].forEach(([num, q, fn]) => {
    let v; try { v = fn(); } catch (e) { console.error('rubber-chain', num, e); return; }
    const s = el('section', 'ov-sec rc-sec', `<header class="ov-sh"><span class="ov-num">${num}</span><div><h3>${esc(q)}</h3></div></header>`);
    s.dataset.chain = num; s.append(v.card); pane.append(s); out.push(v);
  });
  // Vẽ lại đường nối khi sub-tab Bản đồ ngành hiện ra (lúc dựng có thể đang ẩn).
  addEventListener('resize', () => out.forEach(v => v.redraw()));
  document.addEventListener('click', e => { if (e.target.closest('.ov-tab, .majortabbtn')) setTimeout(() => out.forEach(v => v.redraw()), 60); });
  return out;
}
window.RubberChain = {build};
})();
