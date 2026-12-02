/* Nông nghiệp · Bức tranh ngành › 07 Chính sách (02/12/2026), theo flow tab Chính sách ngành Điện (Dien/app/power-policy.js).
   Nhóm theo chỗ chính sách đánh vào chuỗi giá trị (đầu vào: đất, vốn, vùng lúa → đầu ra: xuất khẩu gạo → rào cản thị trường EU).
   Mỗi module: số + câu hỏi · 1 dòng nhận định có số · 1 hình (SVG tự vẽ theo bề rộng khung, vừa màn 390px) · chip hướng tác động,
   kênh tài chính, mã niêm yết · "Giải thích & căn cứ" gập. Nội dung lấy từ data/agri-policy.js (window.AGRI_POLICY), sửa ở
   data/agri/policy.json rồi chạy scripts/build_agri_policy.py. Nhóm/module đang mở lưu ở ?policy=&m= (vd ?sub=policy&policy=rice&m=2.1#mt2). */
(() => {
'use strict';
const P = window.AGRI_POLICY, root = document.getElementById('agri-policy');
if (!P || !root) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '–' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), 0) + '%';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mid = s => s.replace(/\./g, '-');
const GROUPS = P.groups || [], MODS = P.modules || {};
const ST = {Draft: 'Dự thảo', Issued: 'Đã ban hành', Effective: 'Có hiệu lực', Expired: 'Hết hiệu lực', Superseded: 'Đã bị thay thế'};
const KIND = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
const ARROW = {up: '▲', down: '▼', flat: '◄►'};
const DIRL = {up: 'có lợi', down: 'bất lợi', flat: 'trung tính'};
// Bề rộng chữ ước lượng (Inter 12px) để chia cột nhãn của SVG.
const tw = (s, px = 12) => String(s).length * px * 0.56;
const svg = (W, H, body, aria) => `<svg class="ap-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
const txt = (x, y, s, cls = 'lb', a = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${a}"${extra}>${esc(s)}</text>`;
const fy = y => { const yy = Math.floor(y + 1e-6), m = Math.round((y - yy) * 12) + 1; return (m > 1 ? String(Math.min(12, m)).padStart(2, '0') + '/' : '') + yy; };

/* ---------- hình (SVG vẽ theo bề rộng khung) ---------- */
// Nhãn dòng: màn rộng đặt bên trái, màn hẹp đặt trên thanh.
function layout(rows, W, o = {}) {
  const narrow = W < (o.narrow || 560), lw = narrow ? 0 : clamp(Math.max(...rows.map(r => tw(r.label))) + 14, 90, W * 0.4);
  return {narrow, lw, rh: narrow ? (o.rhN || 42) : (o.rh || 30), lx: narrow ? 0 : lw - 10};
}
const R = {
  windows(v, W) {
    const rows = v.rows, L = layout(rows, W), x0 = L.lw, x1 = W - 12, [a, b] = v.axis, X = y => x0 + (x1 - x0) * (y - a) / (b - a);
    const top = 22, H = top + rows.length * L.rh + 8;
    let g = '';
    for (let y = Math.ceil(a / 5) * 5; y <= b; y += 5) g += `<line x1="${X(y)}" x2="${X(y)}" y1="${top - 6}" y2="${H - 4}" class="gl"/>` + txt(X(y), top - 10, String(y), 'ax', 'middle');
    if (v.now) g += `<line x1="${X(v.now)}" x2="${X(v.now)}" y1="${top - 6}" y2="${H - 4}" class="now"/>`;
    rows.forEach((r, i) => {
      const y = top + i * L.rh + (L.narrow ? 16 : 6), bx = X(r.from), bw = X(r.to + 1) - X(r.from), cur = r.state === 'current';
      const span = r.from === r.to ? String(r.from) : `${r.from}–${r.to}`;
      g += L.narrow ? txt(0, y - 4, r.label, 'lb b') : txt(L.lx, y + 13, r.label, 'lb b', 'end');
      g += `<rect x="${bx.toFixed(1)}" y="${y}" width="${Math.max(3, bw).toFixed(1)}" height="18" rx="4" class="${cur ? 'f-navy' : 'f-sky'}"><title>${esc(r.label)}: ${esc(r.note || span)}</title></rect>`;
      const inside = bw > tw(span, 11) + 12;
      g += inside ? txt(bx + bw / 2, y + 13, span, 'vl in', 'middle') : txt(bx + bw + 5, y + 13, span, 'vl');
    });
    let out = svg(W, H, g, v.title);
    if (v.bars?.length) out += `<div class="ap-sub2">${esc(v.bars_title || '')} · ${esc(v.bars_unit || '')}</div>` + R.hbars({rows: v.bars, unit: v.bars_unit}, W, true);
    return out;
  },
  hbars(v, W, inner) {
    const rows = v.rows, L = layout(rows, W, {rh: 30, rhN: 40}), top = 4, H = top + rows.length * L.rh + 4;
    const max = Math.max(...rows.map(r => r.value)) || 1, vw = Math.max(...rows.map(r => tw(r.text || nf(r.value), 11.5))) + 10, X = val => L.lw + (W - L.lw - vw) * val / max;
    let g = '';
    rows.forEach((r, i) => {
      const y = top + i * L.rh + (L.narrow ? 16 : 6);
      g += L.narrow ? txt(0, y - 4, r.label, 'lb') : txt(L.lx, y + 13, r.label, 'lb', 'end');
      g += `<rect x="${L.lw}" y="${y}" width="${Math.max(2, X(r.value) - L.lw).toFixed(1)}" height="18" rx="4" class="${r.hl ? 'f-navy' : 'f-sky'}"><title>${esc(r.label)}: ${esc(r.text || nf(r.value))} ${esc(v.unit || '')}</title></rect>`;
      g += txt(X(r.value) + 6, y + 13, r.text || nf(r.value), 'vl' + (r.hl ? ' hl' : ''));
    });
    return svg(W, H, g, v.title || (inner ? 'thanh' : ''));
  },
  dumbbell(v, W) {
    const rows = v.rows, L = layout(rows, W, {rh: 40, rhN: 50}), t = v.ticks, lo = Math.log(t[0] * 0.75), hi = Math.log(t.at(-1) * 2.6);
    const x0 = L.lw + (L.narrow ? 6 : 70), x1 = W - 10, X = val => x0 + (x1 - x0) * (Math.log(val) - lo) / (hi - lo), top = 20, H = top + rows.length * L.rh + 6;
    const lab = val => val >= 1000 ? nf(val / 1000, val % 1000 ? 1 : 0) + ' tỷ' : nf(val) + ' tr';
    let g = '';
    t.forEach(k => { g += `<line x1="${X(k)}" x2="${X(k)}" y1="${top - 4}" y2="${H - 2}" class="gl"/>` + (W < 480 && [500, 2000].includes(k) ? '' : txt(X(k), top - 8, lab(k), 'ax', 'middle')); });
    rows.forEach((r, i) => {
      const y = top + i * L.rh + (L.narrow ? 24 : 14), [a, b] = r.old, xa = X(a), xb = X(b), xn = X(r.new);
      const mult = a === b ? `×${nf(r.new / a, 1)}` : `×${nf(r.new / b, 1)}–${nf(r.new / a, 1)}`;
      g += L.narrow ? txt(0, y - 12, r.label, 'lb b') : txt(L.lx, y + 4, r.label, 'lb b', 'end');
      g += `<line x1="${xb}" x2="${xn - 7}" y1="${y}" y2="${y}" class="ap-arrow-l" marker-end="url(#ap-arr)"/>`;
      g += a === b ? `<circle cx="${xa}" cy="${y}" r="6" class="f-old"/>` : `<rect x="${xa - 6}" y="${y - 6}" width="${xb - xa + 12}" height="12" rx="6" class="f-old"/>`;
      g += `<circle cx="${xn}" cy="${y}" r="7" class="f-navy"><title>${esc(r.label)}: ${lab(a)}${a !== b ? '–' + lab(b) : ''} → ${lab(r.new)}</title></circle>`;
      g += txt(xa - 10, y + 4, a === b ? lab(a) : `${lab(a).replace(/ (tr|tỷ)$/, '')}–${lab(b)}`, 'vl mut', 'end');
      g += txt(Math.min(xn + 12, W - 4), y + 4, `${lab(r.new)} · ${mult}`, 'vl hl', xn + 12 + tw(`${lab(r.new)} · ${mult}`, 11.5) > W ? 'end' : 'start', xn + 12 + tw(`${lab(r.new)} · ${mult}`, 11.5) > W ? ` dy="-12"` : '');
    });
    const defs = '<defs><marker id="ap-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="f-teal"/></marker></defs>';
    return svg(W, H, defs + g, v.title);
  },
  progress(v, W) {
    const rows = v.rows, L = layout(rows, W, {rh: 32, rhN: 42}), top = 6, H = top + rows.length * L.rh + 4;
    const max = Math.max(...rows.map(r => r.value)), vw = 60, X = val => L.lw + (W - L.lw - vw) * val / max;
    const CLS = {target: 'f-target', actual: 'f-teal', plan: 'f-sky', draft: 'f-draft'};
    let g = '';
    rows.forEach((r, i) => {
      const y = top + i * L.rh + (L.narrow ? 16 : 7);
      g += L.narrow ? txt(0, y - 4, r.label, 'lb') : txt(L.lx, y + 13, r.label, 'lb', 'end');
      g += `<rect x="${L.lw}" y="${y}" width="${Math.max(2, X(r.value) - L.lw).toFixed(1)}" height="18" rx="4" class="${CLS[r.kind] || 'f-sky'}"><title>${esc(r.label)}: ${esc(r.text)} ${esc(v.unit)}</title></rect>`;
      g += txt(X(r.value) + 6, y + 13, r.text, 'vl' + (r.kind === 'actual' ? ' teal' : ''));
    });
    // vạch mục tiêu 2030 cắt qua mọi thanh
    const t30 = rows.find(r => r.kind === 'target' && r.value === Math.max(...rows.filter(q => q.kind === 'target').map(q => q.value)));
    if (t30) g += `<line x1="${X(t30.value)}" x2="${X(t30.value)}" y1="${top}" y2="${H - 2}" class="tgt"/>`;
    let out = svg(W, H, g, v.title) + `<div class="ap-key"><span><i class="k-teal"></i>đã đạt</span><span><i class="k-target"></i>mục tiêu</span><span><i class="k-sky"></i>đăng ký</span><span><i class="k-draft"></i>đề xuất, chưa duyệt</span></div>`;
    if (v.effects?.length) {
      const E = v.effects, L2 = layout(E, W, {rh: 28, rhN: 38}), lo = Math.min(0, ...E.map(e => e.value)) * 1.15, hi = Math.max(0, ...E.map(e => e.value)) * 1.6 || 10;
      const Z = val => L2.lw + 34 + (W - L2.lw - 70) * (val - lo) / (hi - lo), H2 = 6 + E.length * L2.rh;
      let h = `<line x1="${Z(0)}" x2="${Z(0)}" y1="2" y2="${H2}" class="zero"/>`;
      E.forEach((e, i) => {
        const y = 4 + i * L2.rh + (L2.narrow ? 15 : 5), xa = Math.min(Z(0), Z(e.value)), w = Math.abs(Z(e.value) - Z(0));
        h += L2.narrow ? txt(0, y - 3, e.label, 'lb') : txt(L2.lx, y + 12, e.label, 'lb', 'end');
        h += `<rect x="${xa.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="16" rx="3" class="${e.value < 0 ? 'f-teal' : 'f-navy'}"/>`;
        h += e.value < 0 ? txt(xa - 5, y + 12, pct(e.value), 'vl teal', 'end') : txt(xa + w + 5, y + 12, pct(e.value), 'vl hl');
      });
      out += `<div class="ap-sub2">${esc(v.effects_title)}</div>` + svg(W, H2 + 4, h, v.effects_title);
    }
    return out;
  },
  step(v, W) {
    const narrow = W < 560, l = 38, r = 12, top = 18, ph = narrow ? 150 : 170, H = top + ph + 26, X = t => l + (W - l - r) * (t - v.from) / (v.to - v.from);
    const ymax = 40, Y = val => top + ph * (1 - val / ymax);
    let g = '';
    [0, 10, 20, 30, 40].forEach(k => { g += `<line x1="${l}" x2="${W - r}" y1="${Y(k)}" y2="${Y(k)}" class="gl"/>` + txt(l - 6, Y(k) + 4, k + '%', 'ax', 'end'); });
    for (let y = Math.ceil(v.from); y <= v.to; y++) g += txt(X(y), H - 8, String(y), 'ax', 'middle') + `<line x1="${X(y)}" x2="${X(y)}" y1="${top + ph}" y2="${top + ph + 5}" class="axl"/>`;
    (v.bands || []).forEach(b => { g += `<rect x="${X(b.from)}" y="${top}" width="${X(b.to) - X(b.from)}" height="${ph}" class="band"><title>${esc(b.label)}</title></rect>` + txt((X(b.from) + X(b.to)) / 2, top + 12, b.label, 'vl neg', 'middle'); });
    let d = '', area = '';
    v.steps.forEach((s, i) => { d += `${i ? 'L' : 'M'}${X(s.from)} ${Y(s.v)}L${X(s.to)} ${Y(s.v)}`; });
    area = d + `L${X(v.steps.at(-1).to)} ${Y(0)}L${X(v.steps[0].from)} ${Y(0)}Z`;
    g += `<path d="${area}" class="area"/><path d="${d}" class="stepl"/>`;
    v.steps.forEach(s => { g += txt(Math.min((X(s.from) + X(s.to)) / 2, W - r - 30), Y(s.v) - 7, s.v + '%', 'vl hl', 'middle'); });
    if (v.now) g += `<line x1="${X(v.now)}" x2="${X(v.now)}" y1="${top}" y2="${top + ph}" class="now"/>`;
    const lvl = t => v.steps.find(s => t >= s.from && t <= s.to)?.v ?? 0;
    (v.marks || []).forEach((m, i) => { const cx = X(m.at), cy = Y(lvl(m.at)); g += `<circle cx="${cx}" cy="${cy}" r="9" class="mk"><title>${esc(m.label)}</title></circle>` + txt(cx, cy + 4, String(i + 1), 'mkn', 'middle'); });
    let out = svg(W, H, g, v.title);
    out += `<div class="ap-tl">${(v.marks || []).map((m, i) => { const k = m.label.indexOf(':'); return `<div class="ap-tl-i"><b><span>${i + 1}</span>${esc(m.label.slice(0, k))}</b>${esc(m.label.slice(k + 1).trim())}</div>`; }).join('')}</div>`;
    if (v.pairs?.length) out += `<div class="ap-sub2">${esc(v.pairs_title)} · ${esc(v.pairs_unit)}</div>` + R.pairs({rows: v.pairs, a: v.pairs_a, b: v.pairs_b, unit: v.pairs_unit, title: v.pairs_title}, W);
    return out;
  },
  pairs(v, W) {
    const rows = v.rows, narrow = W < 560, lw = narrow ? 0 : clamp(Math.max(...rows.map(r => tw(r.label))) + 14, 90, W * 0.36), bh = 13, gap = 3;
    const rh = narrow ? 2 * bh + gap + 26 : 2 * bh + gap + 14, top = 4, H = top + rows.length * rh + 2, vw = 96;
    const max = Math.max(...rows.flatMap(r => [r.a, r.b])), X = val => lw + (W - lw - vw) * val / max;
    let g = '';
    rows.forEach((r, i) => {
      const y = top + i * rh + (narrow ? 16 : 4), ch = (r.b - r.a) / r.a * 100;
      g += narrow ? txt(0, y - 4, r.label, 'lb b') : txt(lw - 10, y + bh + 4, r.label, 'lb b', 'end');
      g += `<rect x="${lw}" y="${y}" width="${Math.max(2, X(r.a) - lw).toFixed(1)}" height="${bh}" rx="3" class="f-sky"><title>${esc(r.label)} ${esc(v.a)}: ${nf(r.a, 2)} ${esc(v.unit)}</title></rect>` + txt(X(r.a) + 5, y + bh - 2, nf(r.a, 2), 'vl mut');
      g += `<rect x="${lw}" y="${y + bh + gap}" width="${Math.max(2, X(r.b) - lw).toFixed(1)}" height="${bh}" rx="3" class="f-navy"><title>${esc(r.label)} ${esc(v.b)}: ${nf(r.b, 2)} ${esc(v.unit)}</title></rect>`;
      g += txt(X(r.b) + 5, y + 2 * bh + gap - 2, `${nf(r.b, 2)} · ${pct(ch)}`, 'vl ' + (ch >= 0 ? 'pos' : 'neg'));
    });
    return svg(W, H, g, v.title) + `<div class="ap-key"><span><i class="k-sky"></i>${esc(v.a)}</span><span><i class="k-navy"></i>${esc(v.b)}</span><span>${esc(v.unit)}</span></div>`;
  },
  milestones(v, W) {
    const rows = v.rows, L = layout(rows, W, {rh: 44, rhN: 54}), x0 = L.lw + 16, x1 = W - 34, X = t => x0 + (x1 - x0) * (t - v.from) / (v.to - v.from), top = 20, H = top + rows.length * L.rh + 6;
    let g = '';
    for (let y = Math.ceil(v.from); y <= v.to; y++) g += `<line x1="${X(y)}" x2="${X(y)}" y1="${top - 4}" y2="${H - 2}" class="gl"/>` + txt(X(y), top - 8, String(y), 'ax', 'middle');
    if (v.now) g += `<line x1="${X(v.now)}" x2="${X(v.now)}" y1="${top - 4}" y2="${H - 2}" class="now"/>`;
    rows.forEach((r, i) => {
      const y = top + i * L.rh + (L.narrow ? 32 : 24), cur = r.state === 'current', cls = cur ? '' : ' past';
      g += L.narrow ? txt(0, y - 18, r.label + (cur ? ' · hiện hành' : ''), 'lb b' + cls) : txt(L.lx, y + 4, r.label, 'lb b' + cls, 'end');
      const xs = r.points.map(p => X(p.at));
      g += `<line x1="${Math.min(...xs)}" x2="${Math.max(...xs)}" y1="${y}" y2="${y}" class="msl${cls}"/>`;
      r.points.forEach((p, k) => {
        const cx = X(p.at);
        g += p.kind === 'large' ? `<path d="M${cx} ${y - 7}l7 7-7 7-7-7z" class="${cur ? 'f-navy' : 'f-old'}"><title>${esc(r.label)}: ${esc(p.label)} (doanh nghiệp lớn, vừa)</title></path>` : `<circle cx="${cx}" cy="${y}" r="6" class="${cur ? 'f-ring' : 'f-ring past'}"><title>${esc(r.label)}: ${esc(p.label)} (doanh nghiệp nhỏ, siêu nhỏ)</title></circle>`;
        g += txt(cx, k % 2 ? y + 20 : y - 11, p.label, 'vl' + (cur ? ' hl' : ' mut'), 'middle');
      });
    });
    let out = svg(W, H, g, v.title);
    const S = v.share;
    if (S) {
      const total = S.part / S.pct * 100, rest = total - S.part;
      out += `<div class="ap-sub2">${esc(v.share_title)} · ${esc(S.unit)}</div><div class="ap-share" role="img" aria-label="${esc(v.share_title)}"><i class="s-eu" style="flex:${S.part}"><b>${esc(S.part_label)}</b><span>${nf(S.part, 2)}</span></i><i class="s-rest" style="flex:${rest}"><b>${esc(S.total_label)}</b><span>≈ ${nf(rest, 2)}</span></i></div>`;
    }
    return out;
  }
};

/* ---------- module ---------- */
const sizeOf = host => Math.round(host.clientWidth || host.closest('.ap-mods')?.clientWidth || 880);
function paint(host) {
  const v = host._viz, W = Math.max(300, sizeOf(host));
  if (host._w && Math.abs(host._w - W) < 8) return;
  host._w = W;
  try { host.innerHTML = R[v.type](v, W); } catch (e) { console.error('agri-policy', v.type, e); }
}
function renderModule(key) {
  const m = MODS[key], host = document.getElementById('ap-m-' + mid(key)); if (!m || !host) return;
  const v = m.viz, d = m.detail || {};
  const badge = m.badge ? `<span class="ap-badge b-soon">${esc(m.badge)}</span>` : m.status === 'Draft' ? '<span class="ap-badge b-draft">Dự thảo</span>' : '';
  const imp = (m.impacts || []).map(i => `<span class="ap-dc d-${i.dir}" title="${esc(DIRL[i.dir])}${i.note ? ': ' + esc(i.note) : ''}"><b aria-hidden="true">${ARROW[i.dir]}</b>${esc(i.seg)}</span>`).join('');
  const ch = (m.channels || []).map(c => `<span class="ap-chan">${esc(c)}</span>`).join('');
  const tk = (m.tickers || []).map(c => `<a class="ap-tk t-${c.k}" href="?sub=listed&amp;tk=${esc(c.t)}#mt14" title="${esc(KIND[c.k])}">${esc(c.t)}</a>`).join('');
  host.innerHTML = `<header class="ap-mh"><span class="ap-code">${esc(key)}</span><h3>${esc(m.title)}</h3>${badge}</header>
    <p class="ap-insight">${esc(m.insight)}</p>
    <div class="viz-block ap-viz"><div class="chart-title">${esc(v.title)}</div>${v.sub ? `<div class="chart-sub">${esc(v.sub)}</div>` : ''}<div class="ap-draw"></div><div class="pw-src">Nguồn: ${esc(v.source)}</div></div>
    <div class="ap-foot"><div class="ap-dcs">${imp}</div><div class="ap-tags">${ch}${tk ? `<span class="ap-sep"></span>${tk}` : ''}${m.draft ? `<span class="ap-draftb" title="${esc(m.draft)}">Đề xuất: ${esc(m.draft.split(' (')[0])}</span>` : ''}</div></div>
    <details class="research-fold ap-detail"><summary>Giải thích &amp; căn cứ</summary><div class="ap-dbody">
      <p>${esc(d.quick)}</p>${d.how ? `<p><b>Cơ chế tác động:</b> ${esc(d.how)}</p>` : ''}
      <p class="ap-who">${(m.impacts || []).map(i => `<span><b class="d-${i.dir}">${ARROW[i.dir]} ${esc(i.seg)}:</b> ${esc(i.note || DIRL[i.dir])}</span>`).join('')}</p>
      <dl class="ap-kv">${(d.legal || []).map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val)}</dd>`).join('')}</dl>
      ${(m.tickers || []).length ? `<p class="ap-note">Mã niêm yết: ${(m.tickers || []).map(c => `${esc(c.t)} (${KIND[c.k].toLowerCase()})`).join(', ')}.</p>` : ''}
      <p class="ap-refs">Văn bản, bài gốc: ${(d.sources || []).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p></div></details>`;
  const draw = host.querySelector('.ap-draw'); draw._viz = v; paint(draw);
  if (window.ResizeObserver) new ResizeObserver(() => paint(draw)).observe(draw);
}

/* ---------- nhóm, mục lục, trạng thái URL ---------- */
const nav = document.getElementById('ap-groups'), panes = [...root.querySelectorAll('.ap-pane')];
function setParam(g, m) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (m) u.searchParams.set('m', m); else u.searchParams.delete('m'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { /* file:// */ }
}
function show(id, o = {}) {
  if (!panes.some(p => p.dataset.group === id)) id = GROUPS[0].id;
  panes.forEach(p => { p.hidden = p.dataset.group !== id; });
  nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  if (o.write !== false) setParam(id, o.mod);
  panes.find(p => p.dataset.group === id)?.querySelectorAll('.ap-draw').forEach(paint);
  if (o.mod) requestAnimationFrame(() => document.getElementById('ap-m-' + mid(o.mod))?.scrollIntoView({block: 'start', behavior: o.smooth ? 'smooth' : 'auto'}));
}
function build() {
  nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Nhóm chính sách');
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}`); b.type = 'button'; b.dataset.go = g.id; b.setAttribute('role', 'tab'); b.id = 'ap-tab-' + g.id;
    const pane = panes.find(p => p.dataset.group === g.id); if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); }
    nav.append(b);
    const toc = pane?.querySelector('.ap-toc');
    if (toc) {
      toc.innerHTML = `<ol>${g.modules.map(k => `<li><a href="#ap-m-${mid(k)}" data-mod="${k}"><span>${k}</span>${esc(MODS[k]?.short || '')}</a></li>`).join('')}</ol>`;
      toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); e.stopPropagation(); document.getElementById('ap-m-' + mid(a.dataset.mod))?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
    }
  });
  nav.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) show(b.dataset.go, {}); });
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...nav.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.click(); n.focus(); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const k = e.target.dataset.mod; e.target.closest('.ap-pane')?.querySelectorAll('.ap-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === k)); }), {rootMargin: '-30% 0px -60% 0px'});
    root.querySelectorAll('.ap-module[data-mod]').forEach(n => io.observe(n));
  }
}
Object.keys(MODS).forEach(k => { try { renderModule(k); } catch (e) { console.error('agri-policy', k, e); } });
build();
const q = new URLSearchParams(location.search), qm = MODS[q.get('m')] ? q.get('m') : '', qg = q.get('policy');
const start = GROUPS.some(g => g.id === qg) ? qg : qm ? GROUPS.find(g => g.modules.includes(qm))?.id : GROUPS[0].id;
show(start, {write: false});
// Link sâu ?m=2.1: cuộn khi tab 07 đã mở (agri.js mở tab con theo ?sub=policy).
if (qm) { const go = () => setTimeout(() => { if (!document.getElementById('nn-pp-policy')?.hidden) document.getElementById('ap-m-' + mid(qm))?.scrollIntoView({block: 'start'}); }, 500); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
// Pane vẽ khi đang ẩn có bề rộng 0: vẽ lại khi mở tab (agri.js phát sự kiện resize khi đổi tab).
addEventListener('resize', () => { clearTimeout(root._t); root._t = setTimeout(() => root.querySelectorAll('.ap-pane:not([hidden]) .ap-draw').forEach(paint), 60); });
window.AgriPolicy = {show, as_of: P.as_of};
})();
