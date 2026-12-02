/* Ô tô – Xe máy · Tổng quan › Bản đồ ngành › "Chuỗi giá trị ngành ô tô – xe máy Việt Nam" (#chAutoChain, thẻ oto-01).
   02/12/2026, người dùng yêu cầu tái cấu trúc: bỏ bảng chữ dưới 5 công đoạn và chế độ Biến số lợi nhuận; sơ đồ 3 tầng
   - Tầng 1: LINH KIỆN → SẢN XUẤT & NHẬP KHẨU (hai tuyến độc lập: CKD nội địa, nhập CBU) → PHÂN PHỐI → ĐẠI LÝ → NGƯỜI MUA CUỐI;
     mã niêm yết là chip trong nút; tuyến "bán trực tiếp của hãng" vòng qua rãnh trên, bỏ qua cột phân phối.
   - Tầng 2: dải "Hậu mãi và vòng đời phương tiện" (vàng trầm), nối xuống từ linh kiện (thị trường thay thế), đại lý (xưởng dịch vụ),
     người mua (xe bán ra bổ sung số lưu hành).
   - Tầng 3: sở hữu vốn VEA (burgundy; lãi liên doanh ≠ cổ tức tiền, không cộng) cạnh hệ sinh thái hỗ trợ (hàng icon nhỏ).
   Một sơ đồ, ba chế độ: Chuỗi giá trị (hàng hóa, trái → phải) · Dòng tiền (cùng đường, mũi tên ngược, nhãn bên trả/bên nhận) ·
   Sở hữu vốn (làm nổi quan hệ sở hữu đã xác nhận). Bộ lọc phân khúc đổi nút, sản phẩm, đường nối và mã.
   Nút là HTML trong lưới 9 cột (5 công đoạn + 4 rãnh), đường nối SVG phủ lên, tính lại theo vị trí thật (ResizeObserver). Dưới 940px cuộn ngang.
   Dữ liệu sơ đồ: app/auto-chain-data.js. Số: window.AUTO_MODEL (scripts/build_auto_model.py); thiếu số thì bỏ khối, không ước. */
(() => {
'use strict';
if (document.body.dataset.pkg !== 'auto') return;
const AM = window.AUTO_MODEL || {}, F = AM.fin || {}, DOC = AM.doc || {}, FS = AM.fs || {};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const link = ([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n);
const FSRC = ['BCTC hợp nhất (VNDirect finfo)', FS.url || 'https://dstock.vndirect.com.vn/'];
const bySeg = (o, seg) => o == null || typeof o !== 'object' || Array.isArray(o) ? o : (o[seg] ?? o.all);
const pct = p => String(p).replace('.', ',') + '%';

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
const icon = (k, cls = 'avc-ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.parts}</svg>`;
const COL = {new: '#2938A8', after: '#9a7000', link: '#9a7000', cash: '#14866f', mute: '#c3cad6', own: '#861C52'};

/* ======================= Số sở hữu vốn VEA (data/auto-model.js) ======================= */
function ownership() {
  const v25 = F.VEA?.['2025'] || {}, dv = DOC.vea?.dividends_by_jv;
  const dy = dv ? Object.keys(dv.rows).filter(k => /^\d{4}$/.test(k)).sort().at(-1) : null;
  const dsum = dy ? dv.rows[dy].reduce((a, b) => a + (b || 0), 0) : null;
  const jv = DOC.vea?.jv || [];
  if (!jv.length || !fin(v25.assoc) || !fin(dsum)) return null;
  return {
    children: jv.map(j => ({name: j.name, short: j.short, pct: j.pct, seg: j.seg, note: j.note.split(' · ')[0], tip: j.note})),
    acc: {label: 'Lãi liên doanh ghi nhận 2025', value: nf(v25.assoc) + ' tỷ đồng'},
    cash: {label: `Cổ tức tiền nhận ${dy}`, value: nf(dsum) + ' tỷ đồng'},
    gap: dv.conflict ? `Cổ tức ${dy} theo ${dv.source?.[0] || 'bài báo'} (thuyết minh BCTC công ty mẹ); chưa đối chiếu BCTC kiểm toán.` : '',
    gapTip: dv.conflict || '',
    note: 'Lãi liên doanh = lợi nhuận sau thuế liên doanh × tỷ lệ sở hữu, ghi vào lợi nhuận hợp nhất VEA (phương pháp vốn chủ sở hữu); doanh thu bán xe của liên doanh không vào doanh thu VEA. Tiền chỉ về khi liên doanh chia cổ tức. Hai số khác bản chất (kế toán và tiền), không cộng.'
  };
}

/* ======================= Sơ đồ ======================= */
function mount(host, spec, O) {
  const S = {seg: 'all', mode: 'chain', focus: null, pin: null};
  const TK = spec.tickers || {};
  host.className = 'avc-host'; host.innerHTML = '';
  host.setAttribute('role', 'group'); host.setAttribute('aria-label', 'Chuỗi giá trị ngành ô tô – xe máy Việt Nam');

  const gcol = (c, span = 1) => `${2 * c - 1} / span ${2 * span - 1}`;
  const chip = t => `<span class="avc-tk${S_rep(t) ? ' rep' : ''}" data-tk="${esc(t)}" tabindex="0" title="${esc(TK[t] || t)}${S_rep(t) ? ' · viền nét đứt: chủ yếu bán thị trường thay thế' : ''}">${esc(t)}</span>`;
  let repCtx = false; const S_rep = t => repCtx && (spec.rep || []).includes(t);
  const tks = list => (list || []).length ? `<div class="avc-tks">${list.map(chip).join('')}</div>` : '';
  const tip = n => { const t = bySeg(n.tip, S.seg); return t ? ` title="${esc(t)}"` : ''; };

  /* ---------- thanh chọn + chú giải ---------- */
  function controls() {
    const grp = (k, label, list) => `<div class="avc-ctl"><span class="avc-ctl-l">${label}</span><div class="avc-seg" data-k="${k}" role="group" aria-label="${label}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${S[k] === v}">${esc(t)}</button>`).join('')}</div></div>`;
    const ln = (c, t, d) => `<span><i class="avc-ln${d ? ' d' : ''}" style="--c:${c}"></i>${t}</span>`;
    const leg = S.mode === 'cash'
      ? ln(COL.cash, 'Dòng tiền: mũi tên chỉ về bên nhận tiền') + ln(COL.mute, 'Không phát sinh thanh toán riêng')
      : S.mode === 'own'
        ? ln(COL.own, 'Quan hệ sở hữu vốn đã xác nhận') + '<span><span class="avc-tk">VEA</span>Không phải khâu trong luồng hàng</span>'
        : ln(COL.new, 'Bán xe mới') + ln(COL.new, 'Bán trực tiếp của hãng', true) + ln(COL.after, 'Hậu mãi') + '<span><span class="avc-tk">HAX</span>Mã niêm yết</span><span><span class="avc-tk rep">SRC</span>Chủ yếu bán thay thế</span>';
    return `<div class="avc-bar">${grp('seg', 'Phân khúc', spec.segments)}${grp('mode', 'Hiển thị', spec.modes)}</div>
      <div class="avc-leg">${leg}<em>Rê chuột vào công đoạn hoặc mã để làm nổi các khâu liên quan · sơ đồ không biểu thị tỷ trọng</em></div>`;
  }

  /* ---------- tầng 1 + tầng 2 (lưới chung) ---------- */
  const veaKids = () => (O?.children || []).filter(k => S.seg === 'all' || k.seg.includes(S.seg));
  function gridHtml() {
    const icons = spec.headIcons?.[S.seg] || {};
    let h = '<svg class="avc-svg" aria-hidden="true"></svg>';
    spec.heads.forEach(([id, no, ic, t], i) => {
      h += `<div class="avc-h${i ? '' : ' first'}" data-col="${id}" style="grid-column:${2 * i + 1} / span ${i < 4 ? 2 : 1};grid-row:1"><span class="no">${no}</span>${icon(icons[id] || ic)}<b>${esc(t)}</b></div>`;
    });
    // Cột 2 có hai tuyến xếp dọc; các cột còn lại một nhóm.
    const cols = {};
    spec.nodes.forEach(n => (cols[n.col] ||= []).push(n));
    Object.entries(cols).forEach(([c, list]) => {
      h += `<div class="avc-col" style="grid-column:${gcol(+c)};grid-row:2">`;
      list.forEach(n => {
        repCtx = n.id === 'parts';
        if (n.g) {
          const rows = bySeg(n.rows, S.seg) || [];
          h += `<div class="avc-n avc-g" data-id="${n.id}" tabindex="0"${tip(n)}>${rows.map(([id, t, s, tk]) => `<div class="avc-r" data-id="${id}" data-p="${n.id}"><div class="avc-t">${esc(t)}</div>${s ? `<div class="avc-s">${esc(s)}</div>` : ''}${tks(tk)}<div class="avc-own" data-at="${id}"></div></div>`).join('')}${n.cash ? `<div class="avc-cashnote">${esc(n.cash)}</div>` : ''}</div>`;
        } else {
          const tags = bySeg(n.tags, S.seg) || [];
          h += `<div class="avc-n avc-lane avc-${n.id}" data-id="${n.id}" tabindex="0"${tip(n)}><div class="avc-k">${esc(n.kick)}</div><div class="avc-t">${esc(n.t)}</div><div class="avc-s">${esc(bySeg(n.s, S.seg))}</div>${tags.length ? `<div class="avc-tags">${tags.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${tks(bySeg(n.tk, S.seg))}<div class="avc-own" data-at="${n.id}"></div></div>`;
        }
      });
      h += '</div>';
    });
    repCtx = false;
    // Tầng 2: dải hậu mãi.
    h += '<div class="avc-band" style="grid-column:1 / -1;grid-row:4 / span 2" aria-hidden="true"></div>';
    h += `<div class="avc-band-h" style="grid-column:3 / span 3;grid-row:4">${icon('wrench')}<b>Hậu mãi và vòng đời phương tiện</b></div>`;
    spec.after.forEach(n => {
      h += `<div class="avc-n avc-a" data-id="${n.id}" tabindex="0" style="grid-column:${gcol(n.col, n.span || 1)};grid-row:5"${tip(n)}><div class="avc-t">${esc(bySeg(n.t, S.seg))}</div><div class="avc-s">${esc(bySeg(n.s, S.seg))}</div>${tks(bySeg(n.tk, S.seg))}</div>`;
    });
    return `<div class="avc-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị; có thể cuộn ngang trên màn hình nhỏ"><div class="avc" data-mode="${S.mode}">${h}</div></div>`;
  }

  /* ---------- tầng 3: sở hữu vốn VEA + hệ sinh thái ---------- */
  function lowHtml() {
    let own = '';
    if (O) {
      const kids = O.children.map(c => { const on = S.seg === 'all' || c.seg.includes(S.seg); return `<div class="avc-kid${on ? '' : ' off'}" title="${esc(c.name + ': ' + c.tip)}"><span class="pct">${pct(c.pct)}</span><b>${esc(c.name)}</b><small>${esc(c.note)}</small></div>`; }).join('');
      own = `<section class="avc-box avc-own-box" data-id="own" title="${esc(O.note)}">
        <div class="avc-box-h">${icon('pie')}<b>Sở hữu vốn</b><span class="avc-tk" data-tk="VEA" tabindex="0" title="${esc(TK.VEA)}">VEA</span></div>
        <div class="avc-tree"><div class="avc-root">Tổng Công ty Máy động lực và Máy nông nghiệp Việt Nam</div><div class="avc-kids">${kids}</div></div>
        <div class="avc-two"><div class="acc"><small>${esc(O.acc.label)}</small><b>${esc(O.acc.value)}</b><em>kế toán · phương pháp vốn chủ sở hữu</em></div><div class="neq" title="Hai chỉ tiêu khác bản chất, không cộng">≠</div><div class="cash"><small>${esc(O.cash.label)}</small><b>${esc(O.cash.value)}</b><em>tiền thực nhận</em></div></div>
        ${O.gap ? `<div class="avc-gap" title="${esc(O.gapTip)}"><span class="note-icon" aria-hidden="true">ⓘ</span>${esc(O.gap)}</div>` : ''}
      </section>`;
    }
    const eco = `<section class="avc-box avc-eco"><div class="avc-box-h"><b>Hệ sinh thái hỗ trợ</b></div>${spec.eco.map(e => { const off = e.seg && !e.seg.includes(S.seg); return `<div class="avc-eco-i${off ? ' off' : ''}" data-eco="${e.id}" tabindex="0">${icon(e.icon)}<b>${esc(e.t)}</b><span>${esc(S.mode === 'cash' ? e.cash : e.s)}</span></div>`; }).join('')}</section>`;
    return `<div class="avc-low">${own}${eco}</div>`;
  }

  /* ---------- đường nối ---------- */
  let wrap, svg, labels;
  const edges = () => spec.edges.filter(e => (!e.seg || e.seg.includes(S.seg)) && wrap.querySelector(`[data-id="${e.a}"]`) && wrap.querySelector(`[data-id="${e.b}"]`));
  function draw() {
    if (!wrap) return;
    const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
    const o = wrap.getBoundingClientRect();
    const rect = id => { const el = wrap.querySelector(`[data-id="${id}"]`), b = el.getBoundingClientRect(), p = el.dataset.p ? wrap.querySelector(`[data-id="${el.dataset.p}"]`).getBoundingClientRect() : b;
      return {l: p.left - o.left, r: p.right - o.left, t: b.top - o.top, b: b.bottom - o.top, cy: (b.top + b.bottom) / 2 - o.top, gt: p.top - o.top, gb: p.bottom - o.top}; };
    const cash = S.mode === 'cash', own = S.mode === 'own';
    const hdr = wrap.querySelector('.avc-h').getBoundingClientRect(), chanY = (hdr.bottom - o.top + Math.min(...[...wrap.querySelectorAll('.avc-col')].map(c => c.getBoundingClientRect().top - o.top))) / 2;
    let p = `<defs>${Object.entries(COL).map(([k, c]) => `<marker id="avc-a-${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="${c}"/></marker>`).join('')}</defs>`;
    let lab = '';
    edges().forEach(e => {
      const A = rect(e.a), B = rect(e.b);
      let lt = bySeg(cash ? e.l.cash : e.l.chain, S.seg) || '';
      const kind = own ? 'mute' : cash ? (lt ? 'cash' : 'mute') : e.t;
      if (own) lt = '';
      let d, lx, ly, lc = 'h', lw = 0;
      if (e.k === 'v') {
        const x = (Math.max(A.l, B.l) + Math.min(A.r, B.r)) / 2;
        d = `M${x} ${A.gb} L${x} ${B.t - 2}`; lx = x + 7; ly = (A.gb + B.t) / 2; lc = 'v'; lw = Math.max(60, Math.min(A.r, B.r) - x - 10);
      } else if (e.k === 'top') {
        // Vòng qua rãnh trên: ra khỏi tuyến CKD ở rãnh 2, chạy trên cột phân phối, xuống ở rãnh 3 vào dòng "bán trực tiếp".
        const M = rect('dist'), y1 = A.t + 12, xa = (A.r + M.l) / 2, xb = (M.r + B.l) / 2, y2 = B.cy;
        d = orth([[A.r, y1], [xa, y1], [xa, chanY], [xb, chanY], [xb, y2], [B.l - 2, y2]]); lx = (xa + xb) / 2; ly = chanY; lc = 'on';
      } else {
        const lo = Math.max(A.gt, B.gt) + 10, hi = Math.min(A.gb, B.gb) - 10;
        let y1, y2;
        if (B.cy >= A.gt + 10 && B.cy <= A.gb - 10) y1 = y2 = B.cy;
        else if (lo <= hi) y1 = y2 = (lo + hi) / 2;
        else { y1 = (A.gt + A.gb) / 2; y2 = B.cy; }
        const x1 = A.r, x2 = B.l - 2, m = (x1 + x2) / 2;
        d = Math.abs(y1 - y2) < 1.5 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${m} ${y1},${m} ${y2},${x2} ${y2}`;
        lx = m; ly = (y1 + y2) / 2;
      }
      const mk = `url(#avc-a-${kind})`;
      p += `<path class="avc-e avc-e-${kind}" data-a="${e.a}" data-b="${e.b}" d="${d}" stroke="${COL[kind]}"${e.dash ? ' stroke-dasharray="6 4"' : ''} ${cash && kind === 'cash' ? `marker-start="${mk}"` : kind === 'mute' && cash ? '' : `marker-end="${mk}"`}/>`;
      if (lt) lab += `<span class="avc-el avc-el-${lc} avc-el-${kind}" data-a="${e.a}" data-b="${e.b}" style="left:${lx}px;top:${ly}px${lw ? `;max-width:${lw}px` : ''}">${esc(lt)}</span>`;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = p;
    labels.innerHTML = lab;
    applyFocus();
  }
  function orth(pts, r = 7) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(r, l1 / 2, l2 / 2);
      if (!k) { d += ` L${x1} ${y1}`; continue; }
      d += ` L${x1 - (x1 - x0) / l1 * k} ${y1 - (y1 - y0) / l1 * k} Q${x1} ${y1} ${x1 + (x2 - x1) / l2 * k} ${y1 + (y2 - y1) / l2 * k}`;
    }
    const [x, y] = pts.at(-1); return d + ` L${x} ${y}`;
  }

  /* ---------- làm nổi: công đoạn → thượng nguồn + hạ nguồn cùng tầng, cộng nút nối trực tiếp sang tầng khác ---------- */
  const grp = id => wrap.querySelector(`[data-id="${id}"]`)?.dataset.p || id;
  function related(id) {
    const E = edges().map(e => [grp(e.a), grp(e.b), e.t]);
    const g = grp(id), U = new Set([g]);
    const walk = (dir) => { const st = [g]; while (st.length) { const x = st.pop(); E.forEach(([a, b, t]) => { if (t === 'link') return; const [f, to] = dir ? [a, b] : [b, a]; if (f === x && !U.has(to)) { U.add(to); st.push(to); } }); } };
    walk(true); walk(false);
    E.forEach(([a, b, t]) => { if (t === 'link' && (a === g || b === g)) { U.add(a); U.add(b); } });
    return U;
  }
  function applyFocus() {
    if (!wrap) return;
    const f = S.focus || S.pin, all = host.querySelectorAll('.avc-n, .avc-r, .avc-box[data-id], .avc-h');
    all.forEach(el => el.classList.remove('on', 'dim'));
    host.querySelectorAll('.avc-e, .avc-el').forEach(el => el.classList.remove('on', 'dim'));
    host.querySelectorAll('.avc-tk').forEach(el => el.classList.toggle('sel', !!f && f === 'tk:' + el.dataset.tk));
    wrap.classList.toggle('is-focus', !!f);
    if (!f) return;
    let U;
    if (f.startsWith('tk:')) {
      const t = f.slice(3); U = new Set();
      host.querySelectorAll(`.avc-tk[data-tk="${t}"]`).forEach(c => { const r = c.closest('.avc-r, .avc-n, .avc-box[data-id]'); if (r) { U.add(r.dataset.id); if (r.dataset.p) U.add(r.dataset.p); } });
    } else if (f.startsWith('eco:')) U = new Set(spec.eco.find(e => e.id === f.slice(4))?.hit || []);
    else if (f.startsWith('col:')) { const c = f.slice(4), n = spec.nodes.filter(x => x.id === c || (c === 'mfg' && x.col === 2)).map(x => x.id); U = new Set(); n.forEach(id => related(id).forEach(x => U.add(x))); }
    else { U = related(f); if (wrap.querySelector(`[data-id="${f}"]`)?.dataset.p) U.add(f); }
    host.querySelectorAll('.avc-n, .avc-box[data-id]').forEach(el => el.classList.toggle(U.has(el.dataset.id) ? 'on' : 'dim', true));
    host.querySelectorAll('.avc-r').forEach(el => { const self = f === el.dataset.id || (f.startsWith('tk:') && U.has(el.dataset.id)); el.classList.toggle('on', self); });
    host.querySelectorAll('.avc-h').forEach(el => { const c = el.dataset.col, ids = c === 'mfg' ? ['ckd', 'cbu'] : [c]; el.classList.toggle(ids.some(i => U.has(i)) ? 'on' : 'dim', true); });
    const tk = f.startsWith('tk:') || f.startsWith('eco:');
    host.querySelectorAll('.avc-e, .avc-el').forEach(el => { const on = !tk && U.has(grp(el.dataset.a)) && U.has(grp(el.dataset.b)); el.classList.toggle(on ? 'on' : 'dim', true); });
  }

  /* ---------- chế độ sở hữu vốn: nhãn quan hệ sở hữu trên nút ---------- */
  function ownTags() {
    host.querySelectorAll('.avc-own').forEach(el => { el.innerHTML = ''; });
    host.classList.toggle('avc-m-own', S.mode === 'own');
    if (S.mode !== 'own') return;
    const kids = veaKids(), at = host.querySelector('.avc-own[data-at="ckd"]');
    if (at && kids.length) { at.innerHTML = `<span class="avc-tk" data-tk="VEA" tabindex="0" title="${esc(TK.VEA)}">VEA</span> sở hữu vốn liên doanh: ${kids.map(k => `${esc(k.short || k.name)} ${pct(k.pct)}`).join(' · ')}`; at.closest('.avc-n').classList.add('own-hit'); }
    (spec.ownTags || []).filter(x => x.seg.includes(S.seg)).forEach(x => { const el = host.querySelector(`.avc-own[data-at="${x.at}"]`); if (el) { el.textContent = x.t; el.closest('.avc-r, .avc-n').classList.add('own-hit'); } });
  }

  /* ---------- dựng ---------- */
  function render() {
    host.dataset.mode = S.mode;
    host.innerHTML = controls() + gridHtml() + lowHtml();
    wrap = host.querySelector('.avc'); svg = wrap.querySelector('.avc-svg');
    labels = make('div', 'avc-labels'); wrap.append(labels);
    ownTags();
    host.querySelector('.avc-own-box')?.classList.toggle('own-hit', S.mode === 'own');
    draw();
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('.avc-seg button');
    if (b) { const k = b.parentElement.dataset.k; if (S[k] !== b.dataset.v) { S[k] = b.dataset.v; S.focus = S.pin = null; render(); } return; }
    const t = e.target.closest('.avc-tk[data-tk]'), n = e.target.closest('.avc-r, .avc-n, .avc-eco-i');
    const id = t ? 'tk:' + t.dataset.tk : n ? (n.dataset.eco ? 'eco:' + n.dataset.eco : n.dataset.id) : null;
    if (!id) return;
    S.pin = S.pin === id ? null : id; S.focus = null; applyFocus();  // chạm trên màn hình cảm ứng: giữ / bỏ giữ
  });
  const over = e => {
    const t = e.target.closest('.avc-tk[data-tk]'), n = e.target.closest('.avc-r, .avc-n, .avc-eco-i, .avc-h');
    const id = t ? 'tk:' + t.dataset.tk : n ? (n.dataset.eco ? 'eco:' + n.dataset.eco : n.dataset.col ? 'col:' + n.dataset.col : n.dataset.id) : null;
    if (id !== S.focus) { S.focus = id; applyFocus(); }
  };
  host.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') over(e); });
  host.addEventListener('focusin', over);
  host.addEventListener('pointerleave', () => { S.focus = null; applyFocus(); });
  host.addEventListener('focusout', e => { if (!host.contains(e.relatedTarget)) { S.focus = null; applyFocus(); } });
  host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.avc-n, .avc-tk, .avc-eco-i')) { e.preventDefault(); e.target.click(); } });
  let tm = 0; const redraw = () => { clearTimeout(tm); tm = setTimeout(draw, 30); };  // setTimeout thay rAF: rAF đứng khi tab chạy nền
  new ResizeObserver(redraw).observe(host);
  document.fonts?.ready?.then(redraw);
  render();
}

function chainMap(host) {
  const spec = window.AUTO_CHAIN_SPEC; if (!spec) return;
  mount(host, spec, ownership());
  const card = host.closest('.card');
  if (card && !card.querySelector(':scope>.pw-src')) {
    const dv = DOC.vea?.dividends_by_jv, mix = Object.values(DOC.dealer_mix || {}).map(m => m.source).filter(Boolean);
    card.append(make('div', 'pw-src', `Nguồn: FinSuccess tổng hợp; ${link(FSRC)} (lãi liên doanh VEA 2025); ${link(DOC.vea?.jv_source || ['VEA · Báo cáo thường niên 2024', ''])} (tỷ lệ sở hữu, ${esc(DOC.vea?.jv_period || '')}); ${dv ? link(dv.source) + ' (cổ tức theo liên doanh)' : ''}${DOC.tmt?.source ? '; ' + link(DOC.tmt.source) : ''}; ${mix.map(link).join('; ')}`));
    card.dataset.refreshStatus = 'loaded';
  }
}

/* ======================= Khởi động ======================= */
function init() {
  const a = document.getElementById('chAutoChain');
  try { if (a && !a.dataset.acDone) { a.dataset.acDone = '1'; chainMap(a); } } catch (e) { console.warn('auto chain', e); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
