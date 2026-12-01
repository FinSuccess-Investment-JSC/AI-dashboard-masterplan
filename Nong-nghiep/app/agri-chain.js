/* Ma trận chuỗi giá trị nông nghiệp Việt Nam (Nông nghiệp › Tổng quan › Bản đồ ngành, 30/11/2026).
   Dữ liệu: window.AGRI_CHAIN (app/agri-chain-data.js) + số liệu window.AGRI_DATA. Phần này chỉ vẽ.
   AgriChain.mount(host): thanh đầu vào → ma trận 9 nông sản × (Sản xuất → Thu mua → Chế biến → Tiêu thụ → Key Earnings Drivers)
   → thanh hạ tầng xuyên chuỗi. Chế độ: Tổng quan · Doanh nghiệp (chọn mã: sáng công đoạn có tham gia, mờ phần còn lại)
   · Biến số (chọn biến: tô + / − / 0 / ~ theo công đoạn và doanh nghiệp). Bấm một nông sản để mở sơ đồ chi tiết (nhánh thành phẩm,
   phụ phẩm, doanh nghiệp theo khâu, cơ chế kiếm tiền, cơ cấu chi phí). Số thiếu thì bỏ dòng, không tự tạo. */
(() => {
'use strict';
const CH = window.AGRI_CHAIN, D = window.AGRI_DATA;
if (!CH) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '';
const mL = ym => `T${+ym.slice(5, 7)}/${ym.slice(0, 4)}`;
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const P = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  rice: `<path d="M12 21V9"/><path d="M12 9c0-3 2-5 4-6 0 3-1 5-4 6z"/><path d="M12 13c-3 0-5-2-6-4 3 0 5 1 6 4z"/><path d="M12 17c3 0 5-2 6-4-3 0-5 1-6 4z"/><path d="M12 9c-1.5-2-1.5-4 0-6"/>`,
  coffee: `<ellipse cx="12" cy="12" rx="6" ry="8.5"/><path d="M12 3.5c-2.5 3-2.5 6 0 8.5s2.5 5.5 0 8.5"/>`,
  rubber: `<path d="M7 21V11"/><path d="M7 11c-3-1-4-4-3-7 3 0 5 2 5 5"/><path d="M7 11c2-1 4-3 4-6"/><path d="M9.5 15l4 1.5"/><path d="M15 15c0 2 1.2 3.5 2.5 3.5S20 17 20 15s-2.5-4.5-2.5-4.5S15 13 15 15z"/>`,
  fruit: `<path d="M12 7c-4 0-7 3-7 7s3 7 7 7 7-3 7-7-3-7-7-7z"/><path d="M12 7V4"/><path d="M12 5c1.5-2 3.5-2.5 5-2-1 2-2.5 3-5 2z"/>`,
  cashew: `<path d="M8 4c-3 2-4 6-2 9s6 3 7 6c.6 1.8 3 2.4 4.2.8C19 18 18 15 15 13s-4-4-3.5-6.5C12 4 10 2.6 8 4z"/>`,
  pepper: `<path d="M12 3v5"/><circle cx="9" cy="10" r="2"/><circle cx="14" cy="10" r="2"/><circle cx="11.5" cy="14" r="2"/><circle cx="8" cy="15" r="1.8"/><circle cx="15" cy="15" r="1.8"/><circle cx="11.5" cy="18.5" r="1.8"/>`,
  sugar: `<path d="M9 21V3"/><path d="M9 7h2M9 12h2M9 17h2"/><path d="M9 6c3-1 6 0 8 3-3 .5-6 0-8-3z"/><path d="M15 21v-7"/><path d="M15 15h1.5"/>`,
  cassava: `<path d="M6 6c3-1 7 1 10 5s4 8 3 9-5-1-8-5S4 9 6 6z"/><path d="M6 6L3 3"/><path d="M5 4l1-2M4 5L2 6"/>`,
  tea: `<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19l8-8"/><path d="M10 14l-1-3M13 11l2 .5"/>`,
  seed: `<path d="M12 21v-8"/><path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7z"/><path d="M12 15c3 0 5-2 5-5-3 0-5 2-5 5z"/>`,
  fert: `<path d="M6 4h12l-1 4H7z"/><path d="M7 8l1 12h8l1-12"/><path d="M10 13h4M12 11v4"/>`,
  pest: `<path d="M8 3h5v4H8z"/><path d="M6 7h9l1 3v10H5V10z"/><path d="M15 9h3l2-2"/><path d="M19 11v1M21 10v1M20 13v1"/>`,
  land: `<path d="M3 17c3-3 6-3 9 0s6 3 9 0"/><path d="M3 12c3-3 6-3 9 0s6 3 9 0"/><path d="M12 3v5"/>`,
  mech: `<circle cx="7" cy="17" r="3"/><circle cx="17.5" cy="18" r="2"/><path d="M4 14V9h7l2 5h5.5v4"/><path d="M11 9V5h3"/>`,
  capital: `<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v6M18 9v6"/>`,
  truck: `<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>`,
  ship: `<path d="M3 15l2 5h14l2-5zM6 15V9h12v6M12 9V4"/>`,
  box: `<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>`,
  cold: `<path d="M12 2v20M4 7l16 10M20 7L4 17"/><path d="M9 4l3 2 3-2M9 20l3-2 3 2"/>`,
  check: `<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>`,
  tag: `<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>`,
  shield: `<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>`,
};
const icon = (k, s = 20) => `<svg class="ac-ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" ${P}>${ICON[k] || ''}</svg>`;
const ST = CH.stages, SID = ST.map(s => s.id);
const SIGN = {'+': ['pos', 'Tích cực'], '−': ['neg', 'Tiêu cực'], '0': ['neu', 'Trung lập'], '~': ['cond', 'Phụ thuộc điều kiện']};

/* ---------- số liệu thật từ AGRI_DATA ---------- */
const OBS = (() => { if (!D?.obs) return []; const {cols, rows, dict} = D.obs; return rows.map(r => Object.fromEntries(cols.map((c, i) => [c, dict[c] ? dict[c][r[i]] : r[i]]))); })();
const S = D?.series || {};
function prodKpi(k) {
  if (!k) return null;
  const o = OBS.find(x => x.product === k.product && x.metric_id === k.metric && x.source_id === k.source && x.geo_id === 'VN' && x.period_kind === 'year');
  return o ? {v: o.value, y: o.yoy_pct, p: o.period, src: D.seed.sources[o.source_id]?.name} : null;
}
function ytd(key) {
  const s = S[key]; if (!s?.records?.length) return null;
  const last = s.records.at(-1).date, Y = +last.slice(0, 4), M = +last.slice(5), at = d => s.records.find(r => r.date === d)?.value;
  const sum = y => { let t = 0; for (let m = 1; m <= M; m++) { const v = at(`${y}-${String(m).padStart(2, '0')}`); if (!fin(v)) return null; t += v; } return t; };
  const a = sum(Y), b = sum(Y - 1);
  return {v: a, y: fin(a) && b ? (a / b - 1) * 100 : null, label: `${M}T/${Y}`, last};
}
const bench = b => { if (!b || !S[b[0]]) return null; const r = S[b[0]].records.at(-1); return {v: r.value, u: S[b[0]].unit, d: r.date, n: b[1]}; };
function kpis(c) {
  const p = prodKpi(c.kpi.prod), x = c.kpi.exp && ytd(c.kpi.exp), m = c.kpi.imp && ytd(c.kpi.imp), b = bench(c.kpi.bench);
  const row = (l, v, s, t) => `<div class="ac-k" title="${esc(t || '')}"><span>${esc(l)}</span><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div>`;
  return [
    // Nông sản không có số trong dữ liệu nền (vd Mía đường: không sản lượng, không XK; Sắn: không sản lượng) thì bỏ dòng đó, không in N/A.
    p && fin(p.v) ? row(`SX ${c.kpi.prod.product !== c.name ? c.kpi.prod.product.toLowerCase() + ' ' : ''}${p.p || ''}`, nf(p.v / 1e6, 2) + ' tr.t', fin(p.y) ? sg(p.y) + '%' : '', p.src) : '',
    x && fin(x.v) ? row(`XK ${x.label}`, nf(x.v, 0) + ' tr.USD', fin(x.y) ? sg(x.y) + '%' : '', 'Cục Hải quan, biểu 2X; lũy kế từ đầu năm so cùng kỳ') : '',
    m && fin(m.v) ? row(`NK ${m.label}`, nf(m.v, 0) + ' tr.USD', fin(m.y) ? sg(m.y) + '%' : '', 'Cục Hải quan, biểu 2N (nguyên liệu nhập)') : '',
    b && fin(b.v) ? row(b.n.split(' (')[0], nf(b.v, b.v < 20 ? 2 : 0) + ' ' + b.u.replace('USD/', '$/'), mL(b.d), b.n + ' · bình quân tháng') : '',
  ].join('');
}

/* ---------- trạng thái ---------- */
const st = {mode: 'overview', tk: '', drv: 'price', open: null};
const impactOf = (c, d) => (c.impact && c.impact[d]) || CH.impactDefault[d];
const allTk = [...new Set(CH.commodities.flatMap(c => SID.flatMap(s => c.stages[s].tk)).concat(CH.inputs.flatMap(i => i.tk)))].sort();
const finTk = new Set((window.AGRI_FIN?.companies || []).map(c => c.ticker));
const tkLink = t => finTk.has(t) ? `?sub=listed&tk=${t}#mt14` : (CH.companies[t]?.dash || '');
function chip(t, sign) {
  const c = CH.companies[t] || {}, cls = 'ac-tk' + (st.mode === 'company' && st.tk === t ? ' on' : '') + (sign ? ' s-' + SIGN[sign][0] : '');
  const flag = c.status ? ` <i>${esc(c.status)}</i>` : c.floor === 'UPCOM' ? ' <i>UPCoM</i>' : '';
  return `<button type="button" class="${cls}" data-tk="${t}" title="${esc(c.name || t)} · ${esc(c.floor || '')}${c.floor === 'UPCOM' ? ' (đăng ký giao dịch)' : c.floor ? ' (niêm yết)' : ''}${c.status ? ' · ' + esc(c.status) : ''}">${t}${flag}</button>`;
}

function render(host) {
  const box = el('div', 'ac');
  // thanh điều khiển
  const bar = el('div', 'ac-bar');
  bar.innerHTML = `<div class="ac-modes" role="tablist" aria-label="Chế độ xem">${[['overview', 'Tổng quan'], ['company', 'Theo doanh nghiệp'], ['driver', 'Theo biến số']].map(([k, t]) => `<button type="button" role="tab" data-mode="${k}" aria-selected="${st.mode === k}">${t}</button>`).join('')}</div>
    <select class="ac-sel" data-role="tk" aria-label="Chọn mã" ${st.mode === 'company' ? '' : 'hidden'}><option value="">Chọn mã cổ phiếu…</option>${allTk.map(t => `<option value="${t}"${t === st.tk ? ' selected' : ''}>${t} · ${esc(CH.companies[t]?.name || '')}</option>`).join('')}</select>
    <select class="ac-sel" data-role="drv" aria-label="Chọn biến số" ${st.mode === 'driver' ? '' : 'hidden'}>${CH.drivers.map(d => `<option value="${d.id}"${d.id === st.drv ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select>
    <span class="ac-legend">${st.mode === 'driver' ? Object.values(SIGN).map(([k, t]) => `<span class="s-${k}"><i></i>${t}</span>`).join('') : `<span class="ac-lg-st">${ST.map(s => `<span style="--c:${s.color}"><i></i>${esc(s.short)}</span>`).join('')}</span>`}</span>`;
  box.append(bar);
  // đầu vào chung
  const inp = el('div', 'ac-inputs', `<div class="ac-band-h">Đầu vào chung · Upstream inputs</div><div class="ac-inp-g">${CH.inputs.map(i => `<div class="ac-inp${st.mode === 'company' && st.tk && !i.tk.includes(st.tk) ? ' dim' : ''}${st.mode === 'company' && i.tk.includes(st.tk) ? ' hit' : ''}">${icon(i.icon)}<div><b>${esc(i.name)}</b><span>${esc(i.note)}</span><div class="ac-tks">${i.tk.length ? i.tk.map(t => chip(t, st.mode === 'driver' && st.drv === 'fert' && i.id === 'fert' ? '+' : '')).join('') : `<small>${esc(i.who || '')}</small>`}</div>${i.link ? `<a href="${i.link[1]}">${esc(i.link[0])} →</a>` : ''}</div></div>`).join('')}</div><div class="ac-down" aria-hidden="true">▼ đi vào vùng sản xuất của mọi nông sản</div>`);
  box.append(inp);
  // ma trận
  const wrap = el('div', 'ac-scroll'), grid = el('div', 'ac-grid');
  grid.setAttribute('role', 'table'); grid.setAttribute('aria-label', 'Ma trận chuỗi giá trị 9 nông sản');
  grid.innerHTML = `<div class="ac-h ac-h0" role="columnheader">Nông sản · số liệu</div>${ST.map(s => `<div class="ac-h" role="columnheader" style="--c:${s.color}" tabindex="0" data-econ="${esc(s.econ)}"><b>${esc(s.name)}</b><small>${esc(s.econ.split(' − ')[0])}…</small></div>`).join('')}<div class="ac-h ac-hd" role="columnheader">Key Earnings Drivers</div>`;
  CH.commodities.forEach(c => {
    const imp = st.mode === 'driver' ? impactOf(c, st.drv) : null;
    const involved = st.mode === 'company' && st.tk ? SID.filter(s => c.stages[s].tk.includes(st.tk)) : null;
    const rowDim = involved && !involved.length;
    const r0 = el('div', 'ac-c ac-c0' + (st.open === c.id ? ' open' : '') + (rowDim ? ' dim' : ''), `<button type="button" class="ac-name" data-open="${c.id}" aria-expanded="${st.open === c.id}">${icon(c.icon, 22)}<b>${esc(c.name)}</b><span class="ac-caret">${st.open === c.id ? '▾' : '▸'}</span></button><div class="ac-ks">${kpis(c)}</div>`);
    r0.setAttribute('role', 'rowheader'); grid.append(r0);
    ST.forEach((s, i) => {
      const x = c.stages[s.id], sign = imp ? imp[0][i] : null, hit = involved && involved.includes(s.id);
      const cell = el('div', 'ac-c ac-st' + (sign ? ' s-' + SIGN[sign][0] : '') + (involved ? (hit ? ' hit' : ' dim') : '') + (i < ST.length - 1 ? ' ac-arr' : ''), '');
      cell.style.setProperty('--c', s.color); cell.setAttribute('role', 'cell'); cell.tabIndex = 0; cell.dataset.c = c.id; cell.dataset.s = s.id;
      const steps = s.id === 'process' && c.products.length ? c.products : x.steps;
      cell.innerHTML = `${sign ? `<span class="ac-sign">${sign === '~' ? '±' : sign}</span>` : ''}<ul>${steps.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join('')}${steps.length > 4 ? `<li class="more">+${steps.length - 4}</li>` : ''}</ul>`
        + (s.id === 'process' && c.byproducts.length ? `<div class="ac-by">Phụ phẩm: ${c.byproducts.map(b => esc(b[0].split(' →')[0])).join(', ')}</div>` : '')
        + (x.tk.length ? `<div class="ac-tks">${x.tk.map(t => chip(t, sign)).join('')}</div>` : '');
      grid.append(cell);
    });
    const dc = el('div', 'ac-c ac-drv' + (rowDim ? ' dim' : ''), `<ul>${c.drivers.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${imp ? `<p class="ac-imp">${esc(imp[1])}</p>` : ''}`);
    dc.setAttribute('role', 'cell'); grid.append(dc);
    if (st.open === c.id) grid.append(detail(c));
  });
  wrap.append(grid); box.append(wrap);
  // hạ tầng xuyên chuỗi
  box.append(el('div', 'ac-support', `<div class="ac-band-h">Hạ tầng xuyên chuỗi · Supporting ecosystem</div><div class="ac-sup-g">${CH.support.map(s => `<${s.link ? `a href="${s.link[1]}"` : 'span'} class="ac-sup">${icon(s.icon, 16)}${esc(s.name)}${s.link ? ' →' : ''}</${s.link ? 'a' : 'span'}>`).join('')}</div>
    <div class="ac-linked"><span>Ngành liên kết:</span>${CH.linked.map(([t, h]) => `<a href="${h}">${esc(t)} →</a>`).join('')}</div>`));
  if (st.mode === 'company' && st.tk) box.insertBefore(companyCard(st.tk), inp);
  host.replaceChildren(box);
}
function companyCard(t) {
  const c = CH.companies[t] || {}, where = [];
  CH.commodities.forEach(x => SID.forEach(s => { if (x.stages[s].tk.includes(t)) where.push([x.name, ST.find(z => z.id === s).short]); }));
  CH.inputs.forEach(i => { if (i.tk.includes(t)) where.push(['Đầu vào', i.name]); });
  const stages = new Set(where.map(w => w[1])), link = tkLink(t);
  return el('div', 'ac-co', `<div><b>${t}</b> · ${esc(c.name || '')} <span class="ac-fl">${esc(c.floor || '')}${c.floor === 'UPCOM' ? ' · đăng ký giao dịch' : c.floor ? ' · niêm yết' : ''}${c.status ? ' · ' + esc(c.status) : ''}</span></div>
    <div class="ac-co-w">${where.map(([n, s]) => `<span>${esc(n)} › ${esc(s)}</span>`).join('')}</div>
    <div class="ac-co-f">Mức tích hợp dọc: <b>${stages.size}</b> công đoạn${link ? ` · <a href="${link}">${finTk.has(t) ? 'Xem tài chính doanh nghiệp' : 'Mở dashboard ngành'} →</a>` : ''}</div>`);
}
// Sơ đồ chi tiết khi mở một nông sản: các khâu nối mũi tên, chế biến tách nhánh thành phẩm (nét liền) và phụ phẩm (nét đứt).
function detail(c) {
  const d = el('div', 'ac-detail'); d.setAttribute('role', 'row');
  const cols = ST.map((s, i) => {
    const x = c.stages[s.id];
    return `<div class="ac-dc" style="--c:${s.color}"><div class="ac-dh">${i + 1}. ${esc(s.name)}</div><ol>${x.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <div class="ac-econ"><small>Cơ chế kiếm tiền</small>${esc(s.econ)}</div>${x.tk.length ? `<div class="ac-tks">${x.tk.map(t => chip(t)).join('')}</div>` : '<div class="ac-na">Chưa gắn được mã niêm yết có bằng chứng</div>'}</div>`;
  }).join('<div class="ac-dar" aria-hidden="true">→</div>');
  const P0 = c.products, B0 = c.byproducts, H = Math.max(P0.length + B0.length, 1) * 30 + 10;
  const branch = `<svg class="ac-branch" viewBox="0 0 300 ${H}" width="100%" height="${H}" role="img" aria-label="Nhánh thành phẩm và phụ phẩm của ${esc(c.name)}">
    <rect x="2" y="${H / 2 - 14}" width="92" height="28" rx="6" fill="#1D2678"/><text x="48" y="${H / 2 + 4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Chế biến</text>
    ${[...P0.map(p => [p, 0]), ...B0.map(b => [b[0] + ' → ' + b[1], 1])].map(([t, by], i) => { const y = 10 + i * 30 + 10;
      return `<path d="M94 ${H / 2} C120 ${H / 2},120 ${y},146 ${y}" fill="none" stroke="${by ? '#b8801f' : '#2938A8'}" stroke-width="1.6" ${by ? 'stroke-dasharray="4 3"' : ''} marker-end="url(#acm${by})"/>
        <text x="150" y="${y + 4}" font-size="11" fill="${by ? '#7a5a00' : '#1D2678'}">${esc(t.length > 44 ? t.slice(0, 43) + '…' : t)}</text>`; }).join('')}
    <defs><marker id="acm0" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#2938A8"/></marker><marker id="acm1" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#b8801f"/></marker></defs></svg>`;
  d.innerHTML = `<div class="ac-dflow">${cols}</div>
    <div class="ac-dgrid"><div><h5>Nhánh thành phẩm và phụ phẩm</h5>${branch}<p class="ac-small">Nét liền: thành phẩm · nét đứt: phụ phẩm, nguồn giá trị khác. Không thể hiện độ lớn dòng chảy (chưa có số khối lượng).</p></div>
      <div><h5>Cơ cấu chi phí chính</h5><ul>${c.costs.map(t => `<li>${esc(t)}</li>`).join('')}</ul><h5>Tỷ lệ chuyển đổi</h5><p class="ac-small">${esc(c.conversion)}</p></div>
      <div><h5>Key Earnings Drivers</h5><ul>${c.drivers.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${c.note ? `<p class="ac-note">${esc(c.note)}</p>` : ''}${c.link ? `<a href="${c.link[1]}">${esc(c.link[0])} →</a>` : ''}</div></div>`;
  return d;
}
// Tooltip cơ chế kinh tế khi rê/focus tiêu đề cột.
function tips(host) {
  let tip = null;
  const show = e => { const h = e.target.closest('[data-econ]'); if (!h) return; tip?.remove(); tip = el('div', 'ac-tip', `<b>Cơ chế kinh tế</b>${esc(h.dataset.econ)}`); document.body.append(tip);
    const r = h.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - 300, r.left + scrollX)) + 'px'; tip.style.top = (r.bottom + scrollY + 6) + 'px'; };
  const hide = () => { tip?.remove(); tip = null; };
  host.addEventListener('mouseover', show); host.addEventListener('focusin', show); host.addEventListener('mouseout', hide); host.addEventListener('focusout', hide);
}
function mount(host) {
  if (!host) return;
  const P0 = new URLSearchParams(location.search);
  if (P0.get('vtk') && allTk.includes(P0.get('vtk').toUpperCase())) { st.mode = 'company'; st.tk = P0.get('vtk').toUpperCase(); }
  if (P0.get('vdrv') && CH.drivers.some(d => d.id === P0.get('vdrv'))) { st.mode = 'driver'; st.drv = P0.get('vdrv'); }
  const url = () => { const u = new URL(location.href); u.searchParams.delete('vtk'); u.searchParams.delete('vdrv');
    if (st.mode === 'company' && st.tk) u.searchParams.set('vtk', st.tk); if (st.mode === 'driver') u.searchParams.set('vdrv', st.drv); history.replaceState(null, '', u.pathname + u.search + u.hash); };
  host.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]'), o = e.target.closest('[data-open]'), t = e.target.closest('.ac-tk[data-tk]');
    if (m) { st.mode = m.dataset.mode; url(); render(host); return; }
    if (o) { st.open = st.open === o.dataset.open ? null : o.dataset.open; render(host); return; }
    if (t) { st.mode = 'company'; st.tk = st.tk === t.dataset.tk && st.mode === 'company' ? '' : t.dataset.tk; url(); render(host); }
  });
  host.addEventListener('change', e => { const s = e.target.closest('select[data-role]'); if (!s) return; if (s.dataset.role === 'tk') st.tk = s.value; else st.drv = s.value; url(); render(host); });
  tips(host); render(host);
}
window.AgriChain = {mount};
})();
