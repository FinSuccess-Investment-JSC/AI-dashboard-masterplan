/* Policy Monitor: tab Chính sách & thuế dựng từ database chính sách (01/12/2026, mẫu đầu tiên ở Bán lẻ).
   window.PolicyMonitor.mount(root, DB, opts) — DB do scripts/build_retail_policy.py sinh từ data/<ngành>/policy/*.json:
     groups · subsectors · documents · policies · parameters · milestones · exposure · visuals · indicators.
   Sáu module: 6.1 Bản đồ chính sách (thẻ nhóm, bấm để lọc) · 6.2 Thay đổi cơ chế · 6.3 Phạm vi áp dụng · 6.4 Lộ trình hiệu lực
   · 6.5 Dữ liệu theo dõi · 6.6 Văn bản pháp luật. Mọi số đọc từ DB; không có dữ liệu thì không dựng khối.
   Không nhận định, không chấm điểm, không màu tốt/xấu. Biểu đồ SVG tự vẽ theo bề rộng thật của khung (ResizeObserver).
   02/12/2026 (bản chép cho Bia/Sữa): opts.prefix đánh số mục theo vị trí sub-tab (Bia 7.x, Sữa 5.x); lộ trình thuế vẽ năm liên tục,
   năm không có mốc mới giữ mức đang hiệu lực (effective_to); thêm khối 'bars' (cột trước → sau hoặc theo chuỗi, đọc từ parameters). */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d ?? (v % 1 ? 1 : 0), maximumFractionDigits: d ?? 2}) : String(v ?? '');
const dmy = d => d ? (d.length === 4 ? d : d.length === 7 ? `${d.slice(5, 7)}/${d.slice(0, 4)}` : `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`) : '';
const TODAY = new Date().toISOString().slice(0, 10);
const NAVY = '#1D2678', NAVY2 = '#4A57B8', NAVY3 = '#8D96D6', NAVY4 = '#C9CDEB', GREY = '#9AA3B5', LGREY = '#E4E7EF';
const SERIES = ['#1D2678', '#59C5C8', '#861C52', '#c29100', '#6171c5', '#9AA3B5'];
const STATUS = {in_force: 'Đang hiệu lực', issued: 'Đã ban hành, chưa hiệu lực', expired: 'Hết hiệu lực', amended: 'Đã sửa đổi hoặc thay thế', draft: 'Dự thảo'};
const SCOPE = {direct: 'Áp dụng trực tiếp', conditional: 'Áp dụng có điều kiện', none: 'Không thuộc phạm vi', unknown: 'Chưa xác định'};
const MTYPE = {issue: 'Ban hành', effective: 'Có hiệu lực', apply: 'Bắt đầu áp dụng', change: 'Thay đổi thông số', expire: 'Hết hiệu lực', end_incentive: 'Kết thúc ưu đãi', step: 'Mốc lộ trình'};
const ICON = {
  wallet: '<path d="M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-4v4"/><circle cx="16" cy="13.5" r="1.3"/>',
  percent: '<path d="M5 19L19 5"/><circle cx="7" cy="7" r="2.3"/><circle cx="17" cy="17" r="2.3"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  cart: '<path d="M3 4h2l2.4 11h10.2L20 8H7"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 11a2.5 2.5 0 1 0 0-5M18 20c0-2.4-1-4.4-2.6-5.4"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  megaphone: '<path d="M3 10v4h4l8 5V5L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  leaf: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l8-8"/>',
  ship: '<path d="M3 15l2 5h14l2-5z"/><path d="M6 15V9h12v6M12 4v5"/>',
  drop: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/>',
};
const svgIcon = k => `<svg viewBox="0 0 24 24" class="pm-ico" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ICON.box}</svg>`;

function mount(root, DB, opts = {}) {
  if (!root || !DB || root.dataset.pmMounted) return;
  root.dataset.pmMounted = '1';
  const by = (arr, k) => Object.fromEntries((arr || []).map(x => [x[k], x]));
  const G = DB.groups || [], SUB = DB.subsectors || [], DOC = by(DB.documents, 'document_id'), POL = by(DB.policies, 'policy_id');
  const PAR = DB.parameters || [], MIL = DB.milestones || [], EXP = DB.exposure || [], VIS = DB.visuals || [], IND = DB.indicators || [];
  const series = opts.series || (() => []);
  const P = String(opts.prefix || '6'); // số thứ tự sub-tab trong Bức tranh ngành (Bán lẻ 6, Sữa 5, Bia 7)
  const state = {group: null, ticker: '', sub: '', range: 'near', cell: null};
  try { const s = JSON.parse(sessionStorage.getItem('pm:' + location.pathname) || '{}'); if (s.group && G.some(g => g.id === s.group)) state.group = s.group; if (s.range) state.range = s.range; } catch (_) {}
  const save = () => { try { sessionStorage.setItem('pm:' + location.pathname, JSON.stringify({group: state.group, range: state.range})); } catch (_) {} };

  const status = p => {
    if (p.legal_status === 'draft') return 'draft';
    if (p.legal_status === 'amended') return 'amended';
    if (p.expiry_date && p.expiry_date < TODAY) return 'expired';
    if (p.effective_date && p.effective_date > TODAY) return 'issued';
    return 'in_force';
  };
  const docStatus = d => d.legal_status === 'draft' ? 'draft' : d.legal_status === 'amended' ? 'amended' : d.expiry_date && d.expiry_date < TODAY ? 'expired' : d.effective_date && d.effective_date > TODAY ? 'issued' : 'in_force';
  const inGroup = (p, g) => !g || p.mechanism_group === g || (p.mechanism_tags || []).includes(g);
  const polsOf = g => (DB.policies || []).filter(p => inGroup(p, g));
  const docLink = id => { const d = DOC[id]; if (!d) return ''; return d.source_url ? `<a href="${esc(d.source_url)}" target="_blank" rel="noopener">${esc(d.document_number)}</a>` : esc(d.document_number); };
  const docsOf = ids => [...new Set(ids || [])].filter(id => DOC[id]).map(docLink).join(' · ');
  const val = (v, u) => v == null || v === '' ? '' : (fin(v) ? nf(v) : esc(v)) + (u && fin(v) ? `<small> ${esc(u)}</small>` : '');
  const param = id => PAR.find(x => x.parameter_id === id);
  const paramsOf = (pid, f = {}) => PAR.filter(x => x.policy_id === pid && Object.entries(f).every(([k, v]) => x[k] === v));
  const srcLine = (txt) => `<div class="pm-src">Nguồn: ${txt}</div>`;
  const draws = [];
  let seq = 0;
  const chartBox = (cls, draw) => { const id = 'pm-c' + (++seq); draws.push([id, draw]); return `<div class="pm-chart ${cls || ''}" id="${id}"></div>`; };

  /* ---------- khung ---------- */
  const MODS = [['map', P + '.1', 'Bản đồ chính sách'], ['change', P + '.2', 'Thay đổi cơ chế'], ['scope', P + '.3', 'Phạm vi áp dụng'], ['road', P + '.4', 'Lộ trình hiệu lực'], ['data', P + '.5', 'Dữ liệu theo dõi'], ['docs', P + '.6', 'Văn bản pháp luật']];
  root.classList.add('pm-root'); root.dataset.noFold = '';
  root.innerHTML = `<div class="pm-filterbar" role="status"></div>` + MODS.map(([k, n, t]) => `<section class="pp-panel pm-mod" id="pm-${k}"><header class="pp-ph"><span class="pp-num">${n}</span><div><h3>${t}</h3></div></header><div class="pm-body"></div></section>`).join('')
    + `<div class="pm-tip" role="tooltip" hidden></div>`;
  const body = k => root.querySelector(`#pm-${k} .pm-body`);
  const tipEl = root.querySelector('.pm-tip');
  root.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (!t || !root.contains(t)) { tipEl.hidden = true; return; } tipEl.innerHTML = t.dataset.tip; tipEl.hidden = false; place(e); });
  root.addEventListener('mousemove', e => { if (!tipEl.hidden) place(e); });
  root.addEventListener('mouseleave', () => { tipEl.hidden = true; });
  function place(e) { const r = root.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight; let x = e.clientX - r.left + 14, y = e.clientY - r.top + 14; if (x + w > r.width) x = Math.max(0, e.clientX - r.left - w - 10); if (e.clientY + h + 20 > window.innerHeight) y = e.clientY - r.top - h - 10; tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px'; }

  /* ---------- 6.1 Bản đồ chính sách ---------- */
  function renderMap() {
    const next = g => {
      const ids = new Set(polsOf(g).map(p => p.policy_id));
      const ms = MIL.filter(m => ids.has(m.policy_id) && m.legal_status !== 'draft').sort((a, b) => a.milestone_date < b.milestone_date ? -1 : 1);
      const up = ms.find(m => m.milestone_date > TODAY), last = ms.filter(m => m.milestone_date <= TODAY).at(-1);
      return up ? ['Mốc kế tiếp', up] : last ? ['Mốc gần nhất', last] : null;
    };
    body('map').innerHTML = `<div class="pm-cards">${G.map(g => {
      const n = polsOf(g.id).length, nx = next(g.id);
      const hl = (g.highlights || []).map(h => {
        if (h.text) return `<li><span>${esc(h.label)}</span><b>${esc(h.text)}</b></li>`;
        const p = param(h.parameter_id); if (!p) return '';
        const ch = p.previous_value != null && p.previous_value !== '' ? `${val(p.previous_value)} → ${val(p.new_value)}` : val(p.new_value);
        return `<li><span>${esc(h.label || p.parameter_name)}</span><b>${ch}${p.unit ? `<small> ${esc(p.unit)}</small>` : ''}</b></li>`;
      }).filter(Boolean).slice(0, 3).join('');
      return `<button type="button" class="pm-card${state.group === g.id ? ' on' : ''}" data-g="${esc(g.id)}" aria-pressed="${state.group === g.id}">
        <span class="pm-card-h">${svgIcon(g.icon)}<span><em>${esc(g.no)}</em>${esc(g.name)}</span><i>${n} chính sách</i></span>
        ${hl ? `<ul>${hl}</ul>` : ''}
        ${nx ? `<span class="pm-card-m"><small>${nx[0]}</small>${dmy(nx[1].milestone_date)} · ${esc(nx[1].milestone_label)}</span>` : ''}</button>`;
    }).join('')}</div>`;
    body('map').querySelectorAll('.pm-card').forEach(b => b.addEventListener('click', () => { state.group = state.group === b.dataset.g ? null : b.dataset.g; state.cell = null; save(); renderAll(); }));
    const fb = root.querySelector('.pm-filterbar'), g = G.find(x => x.id === state.group);
    fb.innerHTML = g ? `<span>Đang lọc: <b>${esc(g.no)} ${esc(g.name)}</b> · ${P}.2–${P}.6 chỉ hiện chính sách thuộc nhóm này</span><button type="button" class="pm-all">Xem tất cả</button>` : '';
    fb.hidden = !g;
    fb.querySelector('.pm-all')?.addEventListener('click', () => { state.group = null; save(); renderAll(); });
  }

  /* ---------- biểu đồ SVG ---------- */
  const T = (x, y, s, a = {}) => `<text x="${x}" y="${y}"${Object.entries(a).map(([k, v]) => ` ${k}="${v}"`).join('')}>${esc(s)}</text>`;
  const niceMax = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
  const tsOf = d => Date.parse(d.length === 7 ? d + '-01' : d.length === 4 ? d + '-01-01' : d);
  // Chuỗi thời gian (đường hoặc bậc) + mốc chính sách (vạch dọc). series: [{name, color, pts:[[date,value,tip]], step, dash}]
  function timeChart(w, {series: S, unit, digits = 1, markers = [], height = 250, zero = false, from, to, endOpen = false}) {
    const pts = S.flatMap(s => s.pts); if (!pts.length) return '';
    const m = {l: 46, r: endOpen ? 60 : 16, t: 14, b: 30}, W = Math.max(280, w), H = height, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const x0 = from ? tsOf(from) : Math.min(...pts.map(p => tsOf(p[0]))), x1 = to ? tsOf(to) : Math.max(...pts.map(p => tsOf(p[0])), ...markers.map(k => tsOf(k.date)));
    const vs = pts.map(p => p[1]); let lo = Math.min(...vs), hi = Math.max(...vs); if (zero) lo = Math.min(0, lo); const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.1 || 1; hi = hi + pad; lo = zero ? lo : lo - pad;
    const X = t => m.l + (x1 === x0 ? iw / 2 : (t - x0) / (x1 - x0) * iw), Y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
    const ticks = 4, step = (hi - lo) / ticks; let g = '';
    for (let i = 0; i <= ticks; i++) { const v = lo + step * i; g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" class="pm-grid"/>` + T(m.l - 6, Y(v) + 4, nf(v, Math.abs(step) < 1 ? 1 : 0), {'text-anchor': 'end', class: 'pm-ax'}); }
    const y0 = new Date(x0).getUTCFullYear(), y1 = new Date(x1).getUTCFullYear(), ys = Math.max(1, Math.ceil((y1 - y0 + 1) / Math.max(2, Math.floor(iw / 70))));
    for (let y = y0; y <= y1 + 1; y += ys) { const t = Date.UTC(y, 0, 1); if (t < x0 || t > x1) continue; g += `<line x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${m.t + ih}" class="pm-grid v"/>` + T(X(t), H - 10, String(y), {'text-anchor': 'middle', class: 'pm-ax'}); }
    markers.forEach(k => { const t = tsOf(k.date); if (t < x0 || t > x1) return; g += `<g class="pm-mk${k.draft ? ' draft' : ''}" data-tip="${esc(`<b>${esc(k.label)}</b><br>${dmy(k.date)}${k.doc ? ' · ' + esc(k.doc) : ''}`)}"><line x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${m.t + ih}"/><rect x="${X(t) - 5}" y="${m.t}" width="10" height="${ih}" fill="transparent"/><circle cx="${X(t)}" cy="${m.t + 3}" r="3.5"/></g>`; });
    if (TODAY >= dmyIso(x0) && TODAY <= dmyIso(x1)) g += `<line x1="${X(Date.parse(TODAY))}" x2="${X(Date.parse(TODAY))}" y1="${m.t}" y2="${m.t + ih}" class="pm-today"/>`;
    S.forEach(s => {
      const p = s.pts.slice().sort((a, b) => tsOf(a[0]) - tsOf(b[0])); let d = '';
      p.forEach((q, i) => { const x = X(tsOf(q[0])), y = Y(q[1]); if (!i) d += `M${x},${y}`; else d += s.step ? `H${x}V${y}` : `L${x},${y}`; });
      if (s.step && endOpen && p.length) d += `H${W - m.r + 40}`;
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2"${s.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
      p.forEach(q => { g += `<circle cx="${X(tsOf(q[0]))}" cy="${Y(q[1])}" r="${p.length > 40 ? 6 : 4}" fill="${p.length > 40 ? 'transparent' : s.color}" class="pm-pt" data-tip="${esc(q[2] || `<b>${esc(s.name)}</b><br>${dmy(q[0])}: ${nf(q[1], digits)} ${esc(unit || '')}`)}"/>`; });
      if (s.step && endOpen && p.length) g += T(W - m.r + 4, Y(p.at(-1)[1]) - 6, nf(p.at(-1)[1], digits), {class: 'pm-lab', fill: s.color});
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">${g}</svg>${legend(S)}`;
  }
  const dmyIso = t => new Date(t).toISOString().slice(0, 10);
  const legend = S => S.length > 1 ? `<div class="pm-legend">${S.map(s => `<span><i style="background:${s.color}${s.dash ? ';opacity:.6' : ''}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';

  // Lộ trình thuế suất theo năm (bậc, không nội suy): rows = [{name, color, steps:[{year, value, tip, future}]}]
  function stepYears(w, rows, unit) {
    const ys0 = rows.flatMap(r => r.steps.map(s => s.year)); if (!ys0.length) return '';
    const years = []; for (let y = Math.min(...ys0); y <= Math.max(...ys0); y++) years.push(y); // năm liên tục; năm không có mốc mới giữ mức đang hiệu lực
    const bw0 = (Math.max(300, w) - 40 - Math.min(230, Math.max(150, w * 0.2))) / years.length;
    const labs = [], m = {l: 40, r: Math.min(230, Math.max(150, w * 0.2)), t: 14, b: 28}, W = Math.max(300, w), H = 270, iw = W - m.l - m.r, ih = H - m.t - m.b, bw = iw / years.length;
    const hi = niceMax(Math.max(...rows.flatMap(r => r.steps.map(s => s.value))));
    const X = i => m.l + i * bw, Y = v => m.t + ih - v / hi * ih; let g = '';
    for (let i = 0; i <= 4; i++) { const v = hi / 4 * i; g += `<line x1="${m.l}" x2="${m.l + iw}" y1="${Y(v)}" y2="${Y(v)}" class="pm-grid"/>` + T(m.l - 6, Y(v) + 4, nf(v, 0), {'text-anchor': 'end', class: 'pm-ax'}); }
    years.forEach((y, i) => { if (bw0 < 30 && i % 2 && i !== years.length - 1) return; g += T(X(i) + bw / 2, H - 9, y, {'text-anchor': 'middle', class: 'pm-ax' + (String(y) === TODAY.slice(0, 4) ? ' cur' : '')}); });
    const ty = years.indexOf(Number(TODAY.slice(0, 4))); if (ty >= 0) g += `<rect x="${X(ty)}" y="${m.t}" width="${bw}" height="${ih}" class="pm-curyear"/>`;
    rows.forEach(r => {
      const st = years.map(y => r.steps.find(s => s.year === y) || r.steps.filter(s => s.year < y && (s.to == null || s.to >= y)).at(-1));
      st.forEach((s, i) => { if (!s) return; const x = X(i), y = Y(s.value), prev = st[i - 1];
        if (prev && prev.value !== s.value) g += `<line x1="${x}" x2="${x}" y1="${Y(prev.value)}" y2="${y}" stroke="${r.color}" stroke-width="2"${s.future ? ' stroke-dasharray="4 3"' : ''}/>`;
        g += `<line x1="${x}" x2="${x + bw}" y1="${y}" y2="${y}" stroke="${r.color}" stroke-width="${s.future ? 2 : 3}"${s.future ? ' stroke-dasharray="5 4"' : ''}/>`
          + `<rect x="${x}" y="${y - 7}" width="${bw}" height="14" fill="transparent" data-tip="${esc(s.tip)}"/>`; });
      const last = st.filter(Boolean).at(-1); if (last) labs.push([Y(last.value) + 4, `${r.name} ${nf(last.value)}${unit}`, r.color]);
    });
    labs.sort((a, b) => a[0] - b[0]).forEach((l, i, a) => { if (i && l[0] - a[i - 1][0] < 14) l[0] = a[i - 1][0] + 14; g += T(m.l + iw + 6, l[0], l[1], {class: 'pm-lab', fill: l[2]}); });
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">${g}</svg><div class="pm-legend"><span><i class="solid"></i>đang áp dụng / đã áp dụng</span><span><i class="dash"></i>đã ban hành, áp dụng các năm sau</span></div>`;
  }

  // Cột nhóm: cats = ['Vùng I',...], sets = [{name,color,values,tips}]
  function groupBars(w, cats, sets, unit, digits = 2) {
    const two = cats.some(c => String(c).includes(' · ')), m = {l: 44, r: 10, t: 20, b: two ? 40 : 28}, W = Math.max(280, w), H = two ? 252 : 240, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const hi = niceMax(Math.max(...sets.flatMap(s => s.values).filter(fin))), cw = iw / cats.length, bw = Math.min(42, cw * 0.8 / sets.length);
    const Y = v => m.t + ih - v / hi * ih; let g = '';
    for (let i = 0; i <= 4; i++) { const v = hi / 4 * i; g += `<line x1="${m.l}" x2="${m.l + iw}" y1="${Y(v)}" y2="${Y(v)}" class="pm-grid"/>` + T(m.l - 6, Y(v) + 4, nf(v, 0), {'text-anchor': 'end', class: 'pm-ax'}); }
    cats.forEach((c, i) => {
      const cx = m.l + cw * i + cw / 2, x0 = cx - bw * sets.length / 2;
      sets.forEach((s, j) => { const v = s.values[i]; if (!fin(v)) return; g += `<rect x="${x0 + j * bw + 1}" y="${Y(v)}" width="${bw - 2}" height="${m.t + ih - Y(v)}" fill="${s.color}" rx="2" data-tip="${esc(s.tips?.[i] || `${c} · ${s.name}: ${nf(v, digits)} ${unit}`)}"/>` + (cw > 70 ? T(x0 + j * bw + bw / 2, Y(v) - 4, nf(v, digits), {'text-anchor': 'middle', class: 'pm-val'}) : ''); });
      if (two) String(c).split(' · ').slice(0, 2).forEach((t, k) => { g += T(cx, H - 22 + k * 13, t, {'text-anchor': 'middle', class: 'pm-ax'}); });
      else g += T(cx, H - 9, c, {'text-anchor': 'middle', class: 'pm-ax'});
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">${g}</svg>${legend(sets)}`;
  }

  /* ---------- 6.2 Thay đổi cơ chế ---------- */
  const V = {
    before_after(v) { // VAT: thuế suất trước → sau, nhóm áp dụng / loại trừ, lịch sử các đợt
      const p = POL[v.policy_ids[0]]; if (!p) return '';
      const rate = paramsOf(p.policy_id, {parameter_name: v.rate_param || 'Thuế suất'})[0];
      const hist = paramsOf(p.policy_id, {parameter_name: v.period_param || 'Đợt áp dụng'}).sort((a, b) => a.effective_from < b.effective_from ? -1 : 1);
      const L = a => (a || []).map(x => `<li>${esc(x)}</li>`).join('');
      const tl = hist.length ? chartBox('pm-vat-hist', w => {
        const x0 = tsOf(hist[0].effective_from), x1 = Math.max(...hist.map(h => tsOf(h.effective_to || TODAY)), Date.parse(TODAY));
        const m = {l: 8, r: 8, t: 8, b: 24}, W = Math.max(280, w), rowH = 22, H = m.t + m.b + rowH * hist.length, iw = W - m.l - m.r, X = t => m.l + (t - x0) / (x1 - x0) * iw; let g = '';
        for (let y = new Date(x0).getUTCFullYear() + 1; y <= new Date(x1).getUTCFullYear(); y++) { const t = Date.UTC(y, 0, 1); g += `<line x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${H - m.b}" class="pm-grid v"/>` + T(X(t), H - 8, String(y), {'text-anchor': 'middle', class: 'pm-ax'}); }
        hist.forEach((h, i) => { const a = X(tsOf(h.effective_from)), b = X(tsOf(h.effective_to || TODAY)), y = m.t + i * rowH; const d = DOC[h.legal_document_id];
          g += `<rect x="${a}" y="${y + 3}" width="${Math.max(3, b - a)}" height="${rowH - 7}" rx="3" fill="${h.effective_from > TODAY ? NAVY3 : NAVY}" data-tip="${esc(`<b>${esc(d?.document_number || '')}</b><br>${dmy(h.effective_from)} – ${dmy(h.effective_to)}${h.legal_clause ? '<br>' + esc(h.legal_clause) : ''}`)}"/>`
            + (b - a > 90 ? T(a + 6, y + rowH / 2 + 3, d?.document_number || '', {class: 'pm-inbar'}) : T(b + 4, y + rowH / 2 + 3, d?.document_number || '', {class: 'pm-ax'})); });
        if (Date.parse(TODAY) <= x1) g += `<line x1="${X(Date.parse(TODAY))}" x2="${X(Date.parse(TODAY))}" y1="${m.t}" y2="${H - m.b}" class="pm-today"/>`;
        return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">${g}</svg>`;
      }) : '';
      return `<div class="pm-ba">
        <div class="pm-ba-big"><span>Thuế suất thông thường</span><b>${val(rate?.previous_value)}<small>${esc(rate?.unit || '')}</small></b><em>→</em><span>Thuế suất giảm</span><b class="new">${val(rate?.new_value)}<small>${esc(rate?.unit || '')}</small></b>
          <dl><dt>Áp dụng</dt><dd>${dmy(p.effective_date)} – ${dmy(p.expiry_date) || 'chưa có ngày kết thúc'}</dd><dt>Văn bản</dt><dd>${docsOf(p.document_ids.slice(0, v.doc_count || 2))}</dd><dt>Trạng thái</dt><dd>${STATUS[status(p)]}</dd></dl></div>
        <div class="pm-ba-list"><h5>Được giảm</h5><ul>${L(p.applicable_subjects)}</ul></div>
        <div class="pm-ba-list ex"><h5>Không được giảm</h5><ul>${L(p.exemptions)}</ul></div>
      </div>${hist.length ? `<h5 class="pm-h5">Các đợt giảm 2% VAT</h5>${tl}` : ''}`;
    },
    step(v) { // TTĐB: lộ trình thuế suất theo năm
      const p = POL[v.policy_ids[0]]; if (!p) return '';
      const ps = paramsOf(p.policy_id).filter(x => fin(x.new_value) && x.product_category);
      const cats = v.order || [...new Set(ps.map(x => x.product_category))];
      const rows = cats.map((c, i) => ({name: c, color: SERIES[i % SERIES.length], steps: ps.filter(x => x.product_category === c).map(x => ({year: Number(x.effective_from.slice(0, 4)), to: x.effective_to ? Number(x.effective_to.slice(0, 4)) : null, value: x.new_value, future: x.effective_from > TODAY,
        tip: `<b>${esc(c)}</b><br>${esc(x.parameter_name)}: ${nf(x.new_value)}${esc(x.unit)}<br>Từ ${dmy(x.effective_from)}${x.effective_to ? ' đến ' + dmy(x.effective_to) : ''}<br>${esc(DOC[x.legal_document_id]?.document_number || '')}${x.legal_clause ? ' · ' + esc(x.legal_clause) : ''}`}))})).filter(r => r.steps.length);
      if (!rows.length) return '';
      const sig = r => r.steps.map(x => x.year + ':' + x.value).join('|'), merged = [];
      rows.forEach(r => { const m = merged.find(x => sig(x) === sig(r)); if (m) { m.name += ', ' + r.name.toLowerCase(); m.steps.forEach((x, i) => { x.tip = x.tip.replace('<b>', `<b>${esc(r.name)} · `); }); } else merged.push(r); });
      rows.length = 0; rows.push(...merged.map((r, i) => ({...r, color: SERIES[i % SERIES.length]})));
      const cond = (p.applicable_conditions || []).map(x => `<li>${esc(x)}</li>`).join(''), ex = (p.exemptions || []).map(x => `<li>${esc(x)}</li>`).join('');
      return chartBox('', w => stepYears(w, rows, '%')) + (cond || ex ? `<div class="pm-notes">${cond ? `<div><h5>Đối tượng, điều kiện</h5><ul>${cond}</ul></div>` : ''}${ex ? `<div><h5>Không chịu thuế / loại trừ</h5><ul>${ex}</ul></div>` : ''}</div>` : '');
    },
    wage(v) { // Lương tối thiểu vùng: lần điều chỉnh gần nhất đã ban hành; lương cơ sở để riêng
      const p = POL[v.policy_ids[0]]; if (!p) return '';
      const all = paramsOf(p.policy_id).filter(x => fin(x.new_value) && x.parameter_name === (v.param || 'Lương tối thiểu tháng'));
      const lastFrom = all.filter(x => !x.draft).map(x => x.effective_from).sort().at(-1); const cur = all.filter(x => x.effective_from === lastFrom);
      const zones = v.zones || [...new Set(cur.map(x => x.subject_category))];
      const rowsZ = zones.map(z => cur.find(x => x.subject_category === z)).filter(Boolean); if (!rowsZ.length) return '';
      const u = rowsZ[0].unit, k = v.scale || 1e6, uu = v.scale_unit || 'triệu đồng/tháng';
      const doc = DOC[rowsZ[0].legal_document_id];
      const tbl = `<table class="pm-tbl num"><thead><tr><th></th>${rowsZ.map(x => `<th>${esc(x.subject_category)}</th>`).join('')}</tr></thead><tbody>
        <tr><th>Trước điều chỉnh</th>${rowsZ.map(x => `<td>${nf(x.previous_value, 0)}</td>`).join('')}</tr>
        <tr><th>Sau điều chỉnh</th>${rowsZ.map(x => `<td><b>${nf(x.new_value, 0)}</b></td>`).join('')}</tr>
        <tr><th>Chênh lệch</th>${rowsZ.map(x => `<td>+${nf(x.new_value - x.previous_value, 0)}</td>`).join('')}</tr>
        <tr><th>Tăng</th>${rowsZ.map(x => `<td>+${nf((x.new_value / x.previous_value - 1) * 100, 1)}%</td>`).join('')}</tr></tbody></table>
        <p class="pm-cap">${esc(u)} · hiệu lực ${dmy(lastFrom)} · ${docLink(rowsZ[0].legal_document_id)}${doc ? '' : ''}</p>`;
      const bars = chartBox('', w => groupBars(w, rowsZ.map(x => x.subject_category), [
        {name: 'Trước điều chỉnh', color: NAVY4, values: rowsZ.map(x => x.previous_value / k)},
        {name: `Từ ${dmy(lastFrom)}`, color: NAVY, values: rowsZ.map(x => x.new_value / k)}], uu));
      return `${bars}<details class="dtable"><summary>Chi tiết dữ liệu</summary>${tbl}</details>`;
    },
    base_salary(v) {
      const p = POL[v.policy_ids[0]]; if (!p) return '';
      const ps = paramsOf(p.policy_id).filter(x => fin(x.new_value)).sort((a, b) => a.effective_from < b.effective_from ? -1 : 1); if (!ps.length) return '';
      const last = ps.at(-1), k = v.scale || 1e6;
      const pts = [[ps[0].effective_from, ps[0].previous_value / k, `Trước ${dmy(ps[0].effective_from)}: ${nf(ps[0].previous_value / k, 2)} triệu đồng`]].filter(x => fin(x[1])).concat(ps.map(x => [x.effective_from, x.new_value / k, `<b>${esc(DOC[x.legal_document_id]?.document_number || '')}</b><br>Từ ${dmy(x.effective_from)}: ${nf(x.new_value / k, 2)} triệu đồng/tháng`]));
      const from = String(Number(ps[0].effective_from.slice(0, 4)) - 1) + ps[0].effective_from.slice(4);
      return `<div class="pm-two"><div class="pm-kpi"><span>Lương cơ sở hiện hành</span><b>${nf(last.new_value / k, 2)}<small> triệu đồng/tháng</small></b><span>từ ${dmy(last.effective_from)} · ${docLink(last.legal_document_id)}</span><span>Trước đó ${nf(last.previous_value / k, 2)} triệu đồng (+${nf((last.new_value / last.previous_value - 1) * 100, 1)}%)</span><span class="pm-cap">${esc(p.applicable_subjects?.join('; ') || '')}</span></div>`
        + chartBox('', w => timeChart(w, {series: [{name: 'Lương cơ sở', color: NAVY, pts: pts.map((x, i) => i ? x : [from, x[1], x[2]]), step: true}], unit: 'triệu đồng', digits: 2, endOpen: true, height: 200})) + '</div>';
    },
    pit(v) { // Giảm trừ gia cảnh + biểu thuế lũy tiến cũ/mới + bảng tính minh họa
      const ded = paramsOf(v.policy_ids[0]).filter(x => fin(x.new_value));
      const br = v.policy_ids[1] ? paramsOf(v.policy_ids[1]).filter(x => x.parameter_name === 'Thuế suất bậc') : [];
      const sched = k => br.filter(x => x.subject_category === k).sort((a, b) => a.lower - b.lower);
      const oldS = sched('Biểu cũ'), newS = sched('Biểu mới');
      const dedT = ded.length ? `<table class="pm-tbl num"><thead><tr><th>Giảm trừ gia cảnh</th><th>Trước</th><th>Sau</th><th>Hiệu lực</th></tr></thead><tbody>${ded.map(x => `<tr><th>${esc(x.parameter_name)}</th><td>${nf(x.previous_value)}</td><td><b>${nf(x.new_value)}</b></td><td>${dmy(x.effective_from)}</td></tr>`).join('')}</tbody></table><p class="pm-cap">${esc(ded[0].unit)} · ${docsOf(ded.map(x => x.legal_document_id))}</p>` : '';
      const rng = s => s.map((x, i) => `<tr><td>${i + 1}</td><td>${x.upper == null ? `trên ${nf(x.lower)}` : `${i ? nf(x.lower) : '0'} – ${nf(x.upper)}`}</td><td><b>${nf(x.new_value)}%</b></td></tr>`).join('');
      const schT = oldS.length && newS.length ? `<div class="pm-two"><div><h5 class="pm-h5">Biểu cũ · ${oldS.length} bậc</h5><table class="pm-tbl num"><thead><tr><th>Bậc</th><th>Thu nhập tính thuế (triệu đồng/tháng)</th><th>Thuế suất</th></tr></thead><tbody>${rng(oldS)}</tbody></table></div>
        <div><h5 class="pm-h5">Biểu mới · ${newS.length} bậc · từ ${dmy(newS[0].effective_from)}</h5><table class="pm-tbl num"><thead><tr><th>Bậc</th><th>Thu nhập tính thuế (triệu đồng/tháng)</th><th>Thuế suất</th></tr></thead><tbody>${rng(newS)}</tbody></table></div></div><p class="pm-cap">${docsOf(br.map(x => x.legal_document_id))}</p>` : '';
      // Tính minh họa: thu nhập chịu thuế tháng (đã trừ bảo hiểm bắt buộc), một người nộp thuế, không người phụ thuộc.
      let calc = '';
      const dSelf = ded.find(x => /bản thân/.test(x.parameter_name)), dDep = ded.find(x => /phụ thuộc/.test(x.parameter_name));
      if (oldS.length && newS.length && dSelf && v.calc_incomes) {
        const tax = (ti, s) => s.reduce((a, b) => { const top = b.upper == null ? Infinity : b.upper; return a + Math.max(0, Math.min(ti, top) - b.lower) * b.new_value / 100; }, 0);
        const rows = v.calc_incomes.map(I => { const deps = v.calc_dependants || 0;
          const tOld = tax(Math.max(0, I - dSelf.previous_value - deps * (dDep?.previous_value || 0)), oldS), tNew = tax(Math.max(0, I - dSelf.new_value - deps * (dDep?.new_value || 0)), newS);
          return `<tr><td>${nf(I)}</td><td>${nf(tOld, 2)}</td><td><b>${nf(tNew, 2)}</b></td><td>${nf(I - tOld, 2)}</td><td><b>${nf(I - tNew, 2)}</b></td></tr>`; }).join('');
        const tx = v.calc_incomes.map(I => { const deps = v.calc_dependants || 0; return [tax(Math.max(0, I - dSelf.previous_value - deps * (dDep?.previous_value || 0)), oldS), tax(Math.max(0, I - dSelf.new_value - deps * (dDep?.new_value || 0)), newS)]; });
        const bars = chartBox('', w => groupBars(w, v.calc_incomes.map(I => nf(I) + ' tr'), [{name: 'Giảm trừ cũ + biểu cũ', color: NAVY4, values: tx.map(x => x[0])}, {name: 'Giảm trừ mới + biểu mới', color: NAVY, values: tx.map(x => x[1])}], 'triệu đồng/tháng', 2));
        calc = `<h5 class="pm-h5">Thuế phải nộp mỗi tháng theo thu nhập chịu thuế (FinSuccess tự tính)</h5>${bars}<table class="pm-tbl num"><thead><tr><th>Thu nhập chịu thuế/tháng</th><th>Thuế: giảm trừ cũ + biểu cũ</th><th>Thuế: giảm trừ mới + biểu mới</th><th>Còn lại (cũ)</th><th>Còn lại (mới)</th></tr></thead><tbody>${rows}</tbody></table>
          <p class="pm-cap">triệu đồng/tháng · giả định: thu nhập từ tiền lương đã trừ bảo hiểm bắt buộc, ${v.calc_dependants ? v.calc_dependants + ' người phụ thuộc' : 'không có người phụ thuộc'}, không khoản giảm trừ khác · số tính theo biểu và mức giảm trừ ở trên, không phải số quy định trong văn bản</p>`;
      }
      return dedT + schT + calc;
    },
    threshold(v) { // Thuế hộ kinh doanh: ngưỡng doanh thu → nghĩa vụ
      const p = POL[v.policy_ids[0]]; if (!p) return '';
      const ps = paramsOf(p.policy_id).filter(x => x.subject_category);
      const bands = v.bands || [...new Set(ps.map(x => x.subject_category))], items = v.items || [...new Set(ps.map(x => x.parameter_name))];
      const cell = (b, it) => { const x = ps.find(q => q.subject_category === b && q.parameter_name === it); return x ? `<td data-tip="${esc(`<b>${esc(b)} · ${esc(it)}</b><br>${esc(x.new_value)}${x.legal_clause ? '<br>' + esc(x.legal_clause) : ''}<br>${esc(DOC[x.legal_document_id]?.document_number || '')}`)}">${esc(x.new_value)}</td>` : '<td class="na">—</td>'; };
      const tree = `<div class="pm-tree"><span>Hộ, cá nhân kinh doanh</span><i>→</i><span>Doanh thu năm</span><i>→</i><div class="pm-bands">${bands.map(b => `<b>${esc(b)}</b>`).join('')}</div></div>`;
      const tbl = `<div class="pm-scroll"><table class="pm-tbl pm-band"><thead><tr><th>Nghĩa vụ</th>${bands.map(b => `<th>${esc(b)}</th>`).join('')}</tr></thead><tbody>${items.map(it => `<tr><th>${esc(it)}</th>${bands.map(b => cell(b, it)).join('')}</tr>`).join('')}</tbody></table></div>`;
      const chain = (v.chain || []).map((c, i) => `<span class="pm-chain-s" data-tip="${esc(`<b>${esc(c.label)}</b>${c.date ? '<br>' + esc(c.date) : ''}${c.doc ? '<br>' + esc(DOC[c.doc]?.document_number || '') : ''}`)}"><em>${i + 1}</em>${esc(c.label)}${c.date ? `<small>${esc(c.date)}</small>` : ''}</span>`).join('<i>→</i>');
      return tree + tbl + `<p class="pm-cap">${docsOf(ps.map(x => x.legal_document_id))}</p>` + (chain ? `<h5 class="pm-h5">Chuyển đổi cơ chế quản lý</h5><div class="pm-chain">${chain}</div>` : '');
    },
    compare2(v) { // Vàng: hai cột trước – sau theo từng hàng so sánh
      const p = POL[v.policy_ids[0]]; if (!p) return '';
      const ps = paramsOf(p.policy_id).filter(x => x.data_type === 'text');
      const rows = (v.rows || [...new Set(ps.map(x => x.parameter_name))]).map(r => ps.filter(x => x.parameter_name === r)).filter(a => a.length);
      const lab = v.labels || ['Trước sửa đổi', 'Theo văn bản hiện hành'];
      return `<div class="pm-scroll"><table class="pm-tbl pm-cmp"><thead><tr><th></th><th>${esc(lab[0])}</th><th>${esc(lab[1])}</th></tr></thead><tbody>${rows.map(a => a.map((x, i) => `<tr>${i ? '' : `<th rowspan="${a.length}">${esc(x.parameter_name)}</th>`}<td>${x.subject_category ? `<em>${esc(x.subject_category)}</em> ` : ''}${esc(x.previous_value || '—')}</td><td data-tip="${esc(`${esc(DOC[x.legal_document_id]?.document_number || '')}${x.legal_clause ? ' · ' + esc(x.legal_clause) : ''}`)}">${x.subject_category ? `<em>${esc(x.subject_category)}</em> ` : ''}${esc(x.new_value || '—')}</td></tr>`).join('')).join('')}</tbody></table></div>`
        + `<p class="pm-cap">${docsOf([...p.document_ids || [], ...ps.map(x => x.legal_document_id)])}${v.cap ? ' · ' + esc(v.cap) : ''}</p>`;
    },
    bars(v) { // Cột nhóm từ thông số: mặc định trước → sau (previous_value, new_value); series_by: 'product_category' → mỗi giá trị một chuỗi (vd mục tiêu 2030, 2045)
      const ps = v.policy_ids.flatMap(id => paramsOf(id)).filter(x => x.parameter_name === v.param && fin(x.new_value)); if (!ps.length) return '';
      const cats = v.cats || [...new Set(ps.map(x => x.subject_category))], u = v.unit || ps[0].unit || '', k = v.scale || 1, dg = v.digits ?? 0;
      const tip = (x, val, lab) => `<b>${esc(x.subject_category)}</b> · ${esc(lab)}<br>${nf(val / k, dg)} ${esc(u)}${x.legal_clause ? '<br>' + esc(x.legal_clause) : ''}<br>${esc(DOC[x.legal_document_id]?.document_number || '')}`;
      let sets;
      if (v.series_by) {
        const ser = v.series || [...new Set(ps.map(x => x[v.series_by]))];
        sets = ser.map((sn, i) => { const xs = cats.map(c => ps.find(x => x.subject_category === c && x[v.series_by] === sn));
          return {name: String(sn), color: [NAVY4, NAVY, NAVY2, GREY][i % 4], values: xs.map(x => x ? x.new_value / k : null), tips: xs.map(x => x ? tip(x, x.new_value, sn) : '')}; });
      } else {
        const xs = cats.map(c => ps.find(x => x.subject_category === c)), lab = v.labels || ['Trước', 'Hiện hành'];
        sets = [{name: lab[0], color: NAVY4, values: xs.map(x => x && fin(x.previous_value) ? x.previous_value / k : null), tips: xs.map(x => x && fin(x.previous_value) ? tip(x, x.previous_value, lab[0]) + (x.previous_note ? '<br>' + esc(x.previous_note) : '') : '')},
          {name: lab[1], color: NAVY, values: xs.map(x => x ? x.new_value / k : null), tips: xs.map(x => x ? tip(x, x.new_value, lab[1]) + (x.note ? '<br>' + esc(x.note) : '') : '')}].filter(s => s.values.some(fin));
      }
      if (!sets.length) return '';
      return chartBox('', w => groupBars(w, cats.map(c => v.short?.[c] || c), sets, u, dg)) + `<p class="pm-cap">${esc(u)}${v.cap ? ' · ' + esc(v.cap) : ''} · ${docsOf(ps.map(x => x.legal_document_id))}</p>`;
    },
    resp(v) { // Thương mại điện tử: ma trận trách nhiệm
      const ps = v.policy_ids.flatMap(id => paramsOf(id)).filter(x => x.data_type === 'obligation');
      const actors = v.actors || [...new Set(ps.map(x => x.subject_category))], obls = v.obligations || [...new Set(ps.map(x => x.parameter_name))];
      const cell = (o, a) => { const xs = ps.filter(x => x.parameter_name === o && x.subject_category === a); if (!xs.length) return '<td class="pm-r0" data-tip="Văn bản đã rà không đặt nghĩa vụ này cho chủ thể này">—</td>';
        return `<td class="pm-r1" data-tip="${esc(xs.map(x => `<b>${esc(a)} · ${esc(o)}</b><br>${esc(x.new_value)}<br><i>${esc(DOC[x.legal_document_id]?.document_number || '')}${x.legal_clause ? ' · ' + esc(x.legal_clause) : ''}</i>`).join('<hr>'))}">●</td>`; };
      return `<div class="pm-scroll"><table class="pm-tbl pm-resp"><thead><tr><th>Nghĩa vụ</th>${actors.map(a => `<th>${esc(a)}</th>`).join('')}</tr></thead><tbody>${obls.map(o => `<tr><th>${esc(o)}</th>${actors.map(a => cell(o, a)).join('')}</tr>`).join('')}</tbody></table></div>`
        + `<p class="pm-cap">● có nghĩa vụ theo văn bản · rê chuột vào ô để xem nội dung và căn cứ · ${docsOf(ps.map(x => x.legal_document_id))}</p>`;
    },
  };
  function renderChange() {
    const vs = VIS.filter(v => !state.group || v.group === state.group || (v.tags || []).includes(state.group));
    const items = vs.map(v => { let inner = ''; try { inner = (V[v.type] || (() => ''))(v); } catch (e) { console.error('[policy] visual', v.id, e); } return inner ? {v, inner, wide: !!v.wide} : null; }).filter(Boolean);
    // Khối nửa hàng đứng lẻ (không có khối nửa hàng liền kề) → trải cả hàng, không để khoảng trắng.
    let run = []; const flush = () => { if (run.length % 2) run.at(-1).wide = true; run = []; };
    items.forEach(x => { if (x.wide) flush(); else run.push(x); }); flush();
    const html = items.map(({v, inner, wide}) => { const g = G.find(x => x.id === v.group);
      return `<article class="pm-vis pm-vis-${esc(v.type)}${wide ? ' wide' : ''}" id="pm-v-${esc(v.id)}"><h4><span class="pm-tag">${esc(g?.no || '')}</span>${esc(v.title)}</h4>${inner}</article>`; }).join('');
    body('change').innerHTML = html ? `<div class="pm-vgrid">${html}</div>` : '';
    root.querySelector('#pm-change').hidden = !html;
  }

  /* ---------- 6.3 Phạm vi áp dụng ---------- */
  function renderScope() {
    const rowsP = [...new Set(EXP.map(e => e.policy_id))].map(id => POL[id]).filter(p => p && inGroup(p, state.group));
    const sec = root.querySelector('#pm-scope'); sec.hidden = !rowsP.length; if (!rowsP.length) { body('scope').innerHTML = ''; return; }
    const tickers = [...new Set(EXP.flatMap(e => e.tickers || []))].sort();
    const cellOf = (p, s) => EXP.find(e => e.policy_id === p && e.subsector_id === s);
    const cls = e => e ? e.applicable_scope : 'unknown';
    const dim = e => (state.ticker && !(e?.tickers || []).includes(state.ticker));
    const cols = SUB.filter(s => !state.sub || s.id === state.sub);
    body('scope').innerHTML = `<div class="pm-tools"><label>Doanh nghiệp <select class="pm-tk"><option value="">Tất cả</option>${tickers.map(t => `<option${t === state.ticker ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Phân ngành <select class="pm-sb"><option value="">Tất cả</option>${SUB.map(s => `<option value="${s.id}"${s.id === state.sub ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <span class="pm-key">${Object.entries(SCOPE).map(([k, t]) => `<span><i class="pm-s-${k}"></i>${t}</span>`).join('')}</span></div>
      <div class="pm-scroll"><table class="pm-mx"><thead><tr><th>Chính sách</th>${cols.map(s => `<th title="${esc(s.name)}">${esc(s.short || s.name)}</th>`).join('')}</tr></thead><tbody>
      ${rowsP.map(p => `<tr><th>${esc(p.short_name || p.policy_name)}</th>${cols.map(s => { const e = cellOf(p.policy_id, s.id), on = state.cell && state.cell[0] === p.policy_id && state.cell[1] === s.id;
        return `<td><button type="button" class="pm-s-${cls(e)}${dim(e) ? ' dim' : ''}${on ? ' on' : ''}" data-p="${p.policy_id}" data-s="${s.id}" aria-label="${esc(`${p.short_name || p.policy_name} · ${s.name}: ${SCOPE[cls(e)]}`)}" data-tip="${esc(`<b>${esc(p.short_name || p.policy_name)} · ${esc(s.name)}</b><br>${SCOPE[cls(e)]}${e?.applicable_conditions ? '<br>' + esc(e.applicable_conditions) : ''}`)}">${cls(e) === 'unknown' ? '?' : ''}</button></td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div><div class="pm-drill"></div>`;
    const b = body('scope');
    b.querySelector('.pm-tk').addEventListener('change', e => { state.ticker = e.target.value; renderScope(); });
    b.querySelector('.pm-sb').addEventListener('change', e => { state.sub = e.target.value; renderScope(); });
    b.querySelectorAll('.pm-mx button').forEach(x => x.addEventListener('click', () => { const k = [x.dataset.p, x.dataset.s]; state.cell = state.cell && state.cell[0] === k[0] && state.cell[1] === k[1] ? null : k; renderScope(); }));
    if (state.cell) {
      const p = POL[state.cell[0]], s = SUB.find(x => x.id === state.cell[1]), e = cellOf(state.cell[0], state.cell[1]); if (!p || !s) return;
      const ps = paramsOf(p.policy_id).filter(x => x.data_type !== 'obligation').slice(0, 8);
      const L = a => Array.isArray(a) ? a.join('; ') : a || '';
      b.querySelector('.pm-drill').innerHTML = `<div class="pm-drill-in"><button type="button" class="pm-x" aria-label="Đóng">×</button><h5>${esc(p.policy_name)} · ${esc(s.name)} <span class="pm-chip pm-s-${cls(e)}">${SCOPE[cls(e)]}</span></h5>
        <dl><dt>Đối tượng áp dụng</dt><dd>${esc(L(p.applicable_subjects))}</dd>
        ${e?.applicable_conditions || p.applicable_conditions?.length ? `<dt>Điều kiện</dt><dd>${esc(e?.applicable_conditions || L(p.applicable_conditions))}</dd>` : ''}
        <dt>Nội dung</dt><dd>${esc(p.policy_description)}</dd>
        ${ps.length ? `<dt>Thông số</dt><dd>${ps.map(x => `${esc(x.parameter_name)}${x.product_category ? ' (' + esc(x.product_category) + ')' : ''}${x.subject_category ? ' · ' + esc(x.subject_category) : ''}: ${x.previous_value != null && x.previous_value !== '' ? val(x.previous_value) + ' → ' : ''}${val(x.new_value)} ${esc(x.unit || '')}${x.effective_from ? ' · từ ' + dmy(x.effective_from) : ''}`).join('<br>')}</dd>` : ''}
        <dt>Hiệu lực</dt><dd>${dmy(p.effective_date)}${p.expiry_date ? ' – ' + dmy(p.expiry_date) : ''} · ${STATUS[status(p)]}</dd>
        ${e?.tickers?.length ? `<dt>Doanh nghiệp niêm yết có hoạt động liên quan</dt><dd>${e.tickers.map(t => `<b>${esc(t)}</b>`).join(', ')}${e.business_model ? ' · ' + esc(e.business_model) : ''}</dd>` : ''}
        <dt>Văn bản gốc</dt><dd>${docsOf(e?.legal_basis ? [e.legal_basis, ...p.document_ids] : p.document_ids)}</dd></dl></div>`;
      b.querySelector('.pm-x').addEventListener('click', () => { state.cell = null; renderScope(); });
    }
    guard();
  }

  /* ---------- 6.4 Lộ trình hiệu lực ---------- */
  const RANGES = {near: ['2025–2027', '2025-01-01', '2027-12-31'], long: ['2024–2031', '2024-01-01', '2031-12-31'], all: ['Tất cả', null, null]};
  function renderRoad() {
    const ps = (DB.policies || []).filter(p => inGroup(p, state.group) && (p.effective_date || MIL.some(m => m.policy_id === p.policy_id)));
    const sec = root.querySelector('#pm-road'); sec.hidden = !ps.length; if (!ps.length) { body('road').innerHTML = ''; return; }
    ps.sort((a, b) => (a.effective_date || '9') < (b.effective_date || '9') ? -1 : 1);
    body('road').innerHTML = `<div class="pm-tools"><span class="pm-seg">${Object.entries(RANGES).map(([k, r]) => `<button type="button" data-r="${k}" class="${state.range === k ? 'on' : ''}">${r[0]}</button>`).join('')}</span>
      <span class="pm-key"><span><i class="pm-g-in_force"></i>Đang hiệu lực</span><span><i class="pm-g-issued"></i>Đã ban hành, chưa hiệu lực</span><span><i class="pm-g-expired"></i>Hết hiệu lực</span><span><i class="pm-g-draft"></i>Dự thảo</span><span><i class="pm-dia"></i>Mốc</span><span><i class="pm-tline"></i>Hôm nay</span></span></div>`
      + chartBox('pm-gantt', w => gantt(w, ps));
    body('road').querySelectorAll('.pm-seg button').forEach(b => b.addEventListener('click', () => { state.range = b.dataset.r; save(); renderRoad(); drawAll(); }));
  }
  function gantt(w, ps) {
    const r = RANGES[state.range] || RANGES.near;
    const dates = ps.flatMap(p => [p.effective_date, p.expiry_date, ...MIL.filter(m => m.policy_id === p.policy_id).map(m => m.milestone_date)]).filter(Boolean);
    const lo = r[1] || dates.sort()[0], hi = r[2] || dates.sort().at(-1);
    const x0 = tsOf(lo), x1 = tsOf(hi) + 864e5;
    const narrow = w < 640, lab = narrow ? 0 : Math.min(240, w * 0.28), m = {l: lab + 8, r: 12, t: 22, b: 8}, rowH = narrow ? 40 : 30, W = Math.max(300, w), H = m.t + m.b + rowH * ps.length, iw = W - m.l - m.r;
    const X = t => m.l + Math.max(0, Math.min(1, (t - x0) / (x1 - x0))) * iw; let g = '';
    const y0 = new Date(x0).getUTCFullYear(), y1 = new Date(x1).getUTCFullYear(), quarter = (y1 - y0) <= 3 && iw > 500;
    for (let y = y0; y <= y1; y++) for (let q = 0; q < (quarter ? 4 : 1); q++) { const t = Date.UTC(y, q * 3, 1); if (t < x0 || t > x1) continue; g += `<line x1="${X(t)}" x2="${X(t)}" y1="${m.t - 4}" y2="${H - m.b}" class="pm-grid v${q ? ' q' : ''}"/>` + (X(t) > W - 34 ? '' : T(X(t) + 3, m.t - 8, q ? `Q${q + 1}` : String(y), {class: 'pm-ax' + (q ? ' q' : '')})); }
    ps.forEach((p, i) => {
      const y = m.t + i * rowH, st = status(p), cy = narrow ? y + 26 : y + rowH / 2;
      g += `<rect x="0" y="${y}" width="${W}" height="${rowH}" class="pm-row${i % 2 ? ' odd' : ''}"/>`;
      g += narrow ? T(4, y + 12, p.short_name || p.policy_name, {class: 'pm-rl'}) : T(4, cy + 4, p.short_name || p.policy_name, {class: 'pm-rl'});
      if (p.effective_date) {
        const a = tsOf(p.effective_date), b = p.expiry_date ? tsOf(p.expiry_date) + 864e5 : x1, open = !p.expiry_date;
        if (b >= x0 && a <= x1) {
          const xa = X(a), xb = X(b);
          g += `<rect x="${xa}" y="${cy - 6}" width="${Math.max(2, xb - xa)}" height="12" rx="3" class="pm-g-${st}" data-tip="${esc(`<b>${esc(p.policy_name)}</b><br>${STATUS[st]}<br>Hiệu lực ${dmy(p.effective_date)}${p.expiry_date ? ' – ' + dmy(p.expiry_date) : ' · không ghi ngày kết thúc'}<br>${docsOf(p.document_ids).replace(/<[^>]+>/g, '')}`)}"/>`;
          if (open && b >= x1 - 1) g += `<path d="M${xb - 1},${cy - 6} l7,6 l-7,6z" class="pm-g-${st}"/>`;
        }
      }
      let lastEnd = -1e9;
      MIL.filter(m => m.policy_id === p.policy_id).sort((a, b) => a.milestone_date < b.milestone_date ? -1 : 1).forEach(k => { const t = tsOf(k.milestone_date); if (t < x0 || t > x1) return; const x = X(t), lw = (k.parameter_value || '').length * 5.8, showLab = k.parameter_value && !narrow && iw > 600 && x + 8 > lastEnd + 6 && x + 8 + lw < W; if (showLab) lastEnd = x + 8 + lw;
        g += `<path d="M${x},${cy - 7} l6,7 l-6,7 l-6,-7z" class="pm-dia${k.legal_status === 'draft' ? ' draft' : ''}" data-tip="${esc(`<b>${esc(k.milestone_label)}</b><br>${MTYPE[k.milestone_type] || ''} · ${dmy(k.milestone_date)}${k.parameter_value ? '<br>' + esc(k.parameter_value) : ''}<br>${esc(DOC[k.legal_document_id]?.document_number || '')}${k.legal_status === 'draft' ? ' · dự thảo' : ''}`)}"/>`
          + (showLab ? T(x + 8, cy - 8, k.parameter_value, {class: 'pm-mv'}) : ''); });
    });
    const td = Date.parse(TODAY); if (td >= x0 && td <= x1) g += `<line x1="${X(td)}" x2="${X(td)}" y1="${m.t - 4}" y2="${H - m.b}" class="pm-today"/>` + T(X(td) + 3, H - m.b - 3, 'Hôm nay', {class: 'pm-ax today'});
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Lộ trình hiệu lực chính sách">${g}</svg>`;
  }

  /* ---------- 6.5 Dữ liệu theo dõi ---------- */
  function indSeries(ind) {
    const ref = ind.series_ref || '';
    if (ref.startsWith('param:')) { // param:<policy_id>:<parameter_name>[:subject1|subject2]
      const [, pid, pn, subj] = ref.split(':'); const subs = subj ? subj.split('|') : null;
      const ps = paramsOf(pid).filter(x => x.parameter_name === pn && fin(x.new_value) && (!subs || subs.includes(x.subject_category)));
      const keys = subs || [...new Set(ps.map(x => x.subject_category || pn))], k = ind.scale || 1;
      return keys.map((s, i) => { const rows = ps.filter(x => (x.subject_category || pn) === s).sort((a, b) => a.effective_from < b.effective_from ? -1 : 1);
        const pts = rows.map(x => [x.effective_from, x.new_value / k, `<b>${esc(s)}</b><br>Từ ${dmy(x.effective_from)}: ${nf(x.new_value / k, ind.digits ?? 2)} ${esc(ind.unit)}<br>${esc(DOC[x.legal_document_id]?.document_number || '')}`]);
        if (rows[0] && fin(rows[0].previous_value) && ind.from) pts.unshift([ind.from, rows[0].previous_value / k, `${esc(s)} trước ${dmy(rows[0].effective_from)}: ${nf(rows[0].previous_value / k, ind.digits ?? 2)} ${esc(ind.unit)}`]);
        return {name: s, color: SERIES[i % SERIES.length], pts, step: true}; }).filter(s => s.pts.length);
    }
    if (ref === 'values') return [{name: ind.indicator_name, color: NAVY, pts: (ind.values || []).map(x => [x[0], x[1], x[2] ? `<b>${esc(x[0].slice(0, 4))}</b>: ${nf(x[1], ind.digits ?? 1)} ${esc(ind.unit)}<br>${esc(x[2])}` : null])}];
    const keys = ref.split('+'), out = [];
    keys.forEach((k, i) => { let rs = (series(k) || []).filter(r => fin(r.value));
      if (ind.transform === 'yoy') { const mp = Object.fromEntries(rs.map(r => [r.date.slice(0, 7), r.value])); rs = rs.map(r => { const p = mp[String(+r.date.slice(0, 4) - 1) + r.date.slice(4, 7)]; return p ? {date: r.date, value: (r.value / p - 1) * 100} : null; }).filter(Boolean); }
      if (ind.scale) rs = rs.map(r => ({date: r.date, value: r.value / ind.scale}));
      if (ind.from) rs = rs.filter(r => r.date >= ind.from);
      if (rs.length) out.push({name: (ind.names || [])[i] || ind.indicator_name, color: SERIES[i % SERIES.length], pts: rs.map(r => [r.date, r.value])}); });
    return out;
  }
  function renderData() {
    const inds = IND.filter(x => !state.group || x.policy_group === state.group || (x.tags || []).includes(state.group));
    const cards = inds.map(ind => { const S = indSeries(ind); if (!S.length || S.every(s => s.pts.length < 2 && !s.step)) return '';
      const mk = (ind.markers || []).map(id => MIL.find(m => m.milestone_id === id)).filter(Boolean).map(k => ({date: k.milestone_date, label: k.milestone_label, doc: DOC[k.legal_document_id]?.document_number, draft: k.legal_status === 'draft'}));
      const g = G.find(x => x.id === ind.policy_group), last = S[0].pts.at(-1);
      return `<article class="pm-ind"><h4><span class="pm-tag">${esc(g?.no || '')}</span>${esc(ind.indicator_name)}</h4><p class="pm-cap">${esc(ind.unit)} · ${esc(ind.frequency || '')}${last ? (last[0] > TODAY ? ` · mức đã ban hành áp dụng từ ${dmy(last[0])}` : ` · mới nhất ${dmy(last[0].slice(0, ind.frequency === 'tháng' ? 7 : 10))}`) : ''}${mk.length ? ' · vạch dọc: mốc chính sách' : ''}</p>`
        + chartBox('', w => timeChart(w, {series: S, unit: ind.unit, digits: ind.digits ?? 1, markers: mk, height: 220, endOpen: S.some(s => s.step), zero: !!ind.zero}))
        + srcLine(ind.source_url ? `<a href="${esc(ind.source_url)}" target="_blank" rel="noopener">${esc(ind.source_name)}</a>` : esc(ind.source_name)) + '</article>'; }).filter(Boolean).join('');
    body('data').innerHTML = cards ? `<div class="pm-dgrid${(cards.match(/class="pm-ind"/g) || []).length % 2 ? ' odd' : ''}">${cards}</div>` : '';
    root.querySelector('#pm-data').hidden = !cards;
  }

  /* ---------- 6.6 Văn bản pháp luật ---------- */
  function renderDocs() {
    const gOf = d => [...new Set((DB.policies || []).filter(p => (p.document_ids || []).includes(d.document_id) || PAR.some(x => x.policy_id === p.policy_id && x.legal_document_id === d.document_id)).flatMap(p => [p.mechanism_group]))];
    const docs = (DB.documents || []).map(d => ({...d, groups: gOf(d), st: docStatus(d)})).filter(d => !state.group || d.groups.includes(state.group));
    const sec = root.querySelector('#pm-docs'); sec.hidden = !docs.length; if (!docs.length) return;
    const b = body('docs'), open = b.querySelector('details')?.open;
    const q = b.querySelector('.pm-q')?.value || '', fs = b.querySelector('.pm-fs')?.value || '', sort = b.querySelector('.pm-so')?.value || 'eff_desc';
    b.innerHTML = `<details class="pm-docs"${open ? ' open' : ''}><summary>Danh mục ${docs.length} văn bản · bấm để mở</summary>
      <div class="pm-tools"><input type="search" class="pm-q" placeholder="Tìm số hiệu, tên văn bản…" value="${esc(q)}"><label>Trạng thái <select class="pm-fs"><option value="">Tất cả</option>${Object.entries(STATUS).map(([k, t]) => `<option value="${k}"${k === fs ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Sắp xếp <select class="pm-so"><option value="eff_desc"${sort === 'eff_desc' ? ' selected' : ''}>Ngày hiệu lực mới → cũ</option><option value="eff_asc"${sort === 'eff_asc' ? ' selected' : ''}>Ngày hiệu lực cũ → mới</option></select></label></div>
      <div class="pm-scroll"><table class="pm-tbl pm-doctbl"><thead><tr><th>Số hiệu</th><th>Tên văn bản</th><th>Nhóm cơ chế</th><th>Cơ quan ban hành</th><th>Ngày ban hành</th><th>Ngày hiệu lực</th><th>Ngày hết hiệu lực</th><th>Trạng thái</th><th>Điều khoản liên quan</th><th>Văn bản sửa đổi</th><th>Nguồn</th></tr></thead><tbody></tbody></table></div></details>`;
    const tb = b.querySelector('tbody');
    const draw = () => {
      const qq = b.querySelector('.pm-q').value.trim().toLowerCase(), f = b.querySelector('.pm-fs').value, so = b.querySelector('.pm-so').value;
      const rows = docs.filter(d => (!qq || (d.document_number + ' ' + d.document_title).toLowerCase().includes(qq)) && (!f || d.st === f))
        .sort((a, c) => ((a.effective_date || '') < (c.effective_date || '') ? -1 : 1) * (so === 'eff_asc' ? 1 : -1));
      tb.innerHTML = rows.map(d => `<tr><td><b>${esc(d.document_number)}</b></td><td>${esc(d.document_title)}</td><td>${d.groups.map(g => esc(G.find(x => x.id === g)?.name || g)).join('; ')}</td><td>${esc(d.issuing_authority)}</td><td>${dmy(d.publication_date)}</td><td>${dmy(d.effective_date)}</td><td>${dmy(d.expiry_date) || '—'}</td><td>${STATUS[d.st]}</td><td>${esc(d.related_clauses || '')}</td><td>${[d.amended_document_id, d.replaced_document_id].filter(Boolean).map(id => (d.amended_document_id === id ? 'sửa đổi ' : 'thay thế ') + esc(DOC[id]?.document_number || id)).join('; ') || '—'}</td><td>${d.source_url ? `<a href="${esc(d.source_url)}" target="_blank" rel="noopener">${esc(d.source_name || 'Văn bản gốc')}</a>` : '—'}</td></tr>`).join('') || `<tr><td colspan="11">Không có văn bản khớp bộ lọc</td></tr>`;
      guard();
    };
    b.querySelector('.pm-q').addEventListener('input', draw); b.querySelector('.pm-fs').addEventListener('change', draw); b.querySelector('.pm-so').addEventListener('change', draw); draw();
  }

  /* ---------- vẽ theo bề rộng thật ---------- */
  // Script chung của site (table-fold.js gập bảng; site-navigation.js thêm thanh số, dòng thời gian vào bảng/danh sách) không áp vào Policy Monitor.
  function guard() { root.querySelectorAll('table').forEach(t => { t.dataset.noFold = ''; t.dataset.fsBars = '1'; t.dataset.fsTl = '1'; }); root.querySelectorAll('ul,ol').forEach(u => { u.dataset.fsTl = '1'; }); }
  function drawAll() {
    draws.splice(0).forEach(([id, f]) => { const n = root.querySelector('#' + id); if (!n) return; n._draw = f; ro.observe(n); paint(n); });
  }
  function paint(n) { const w = Math.floor(n.clientWidth); if (!w || n._w === w) return; n._w = w; try { n.innerHTML = n._draw(w); } catch (e) { console.error('[policy] chart', e); } guard(); }
  const ro = new ResizeObserver(es => es.forEach(e => paint(e.target)));
  function renderAll() { draws.length = 0; renderMap(); renderChange(); renderScope(); renderRoad(); renderData(); renderDocs(); guard(); drawAll(); }
  root.addEventListener('click', e => { if (e.target.closest('.pm-mx button,.pm-x,.pm-tk,.pm-sb')) setTimeout(drawAll, 0); });
  renderAll();
  return {renderAll, state};
}
window.PolicyMonitor = {mount};
})();
