/* Chuỗi giá trị nông nghiệp Việt Nam (Nông nghiệp › Tổng quan › Bản đồ ngành).
   02/12/2026 thiết kế lại: bỏ ma trận lớn 9 nông sản × 5 cột, thay bằng 3 lớp
     1. Overview toàn ngành: Đầu vào chung → 4 công đoạn + hạ tầng hỗ trợ (không chi tiết từng cây).
     2. Thẻ nông sản (CommodityCard): số liệu năm gần nhất, bấm để mở chuỗi giá trị riêng (mỗi lần chỉ mở 1).
     3. Chuỗi chi tiết (ValueChainDetail): 4 công đoạn + cột Doanh nghiệp niêm yết, mũi tên nối, phụ phẩm là dòng phụ.
   Chế độ: Tổng quan · Theo doanh nghiệp (BusinessExposureMap: mã × công đoạn) · Theo biến số (DriverPanel: 3–5 biến/nông sản,
   chọn kịch bản để xem tác động + / − / ± theo công đoạn).
   Dữ liệu: window.AGRI_CHAIN (app/agri-chain-data.js, mỗi nông sản là một object) + số liệu window.AGRI_DATA. Số thiếu thì bỏ dòng. */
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
  building: `<path d="M4 21V5l8-2v18M12 21h8V9l-8-2"/><path d="M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2"/>`,
};
const icon = (k, s = 20) => `<svg class="ac-ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" ${P}>${ICON[k] || ''}</svg>`;
const ST = CH.stages, SID = ST.map(s => s.id);
const SIGN = {'+': ['pos', 'Tích cực'], '−': ['neg', 'Tiêu cực'], '0': ['neu', 'Trung lập'], '~': ['cond', 'Tùy điều kiện']};
const INP = {id: 'input', name: 'Đầu vào chung', short: 'Đầu vào', color: '#7a8a3a'};

/* ---------- số liệu thật từ AGRI_DATA ---------- */
const OBS = (() => { if (!D?.obs) return []; const {cols, rows, dict} = D.obs; return rows.map(r => Object.fromEntries(cols.map((c, i) => [c, dict[c] ? dict[c][r[i]] : r[i]]))); })();
const S = D?.series || {};
function prodKpi(k) {
  if (!k) return null;
  const o = OBS.find(x => x.product === k.product && x.metric_id === k.metric && x.source_id === k.source && x.geo_id === 'VN' && x.period_kind === 'year');
  return o ? {v: o.value, y: o.yoy_pct, p: o.period, src: D.seed?.sources?.[o.source_id]?.name} : null;
}
function ytd(key) {
  const s = S[key]; if (!s?.records?.length) return null;
  const last = s.records.at(-1).date, Y = +last.slice(0, 4), M = +last.slice(5), at = d => s.records.find(r => r.date === d)?.value;
  const sum = y => { let t = 0; for (let m = 1; m <= M; m++) { const v = at(`${y}-${String(m).padStart(2, '0')}`); if (!fin(v)) return null; t += v; } return t; };
  const a = sum(Y), b = sum(Y - 1);
  return {v: a, y: fin(a) && b ? (a / b - 1) * 100 : null, label: `${M}T/${Y}`, last};
}
const bench = b => { if (!b || !S[b[0]]) return null; const r = S[b[0]].records.at(-1); return {v: r.value, u: S[b[0]].unit, d: r.date, n: b[1]}; };
// Các dòng số của một nông sản: [nhãn, giá trị, biến động, kỳ/ghi chú, nguồn]. Không có số thì bỏ dòng.
function metrics(c) {
  const p = prodKpi(c.kpi.prod), x = c.kpi.exp && ytd(c.kpi.exp), m = c.kpi.imp && ytd(c.kpi.imp), b = bench(c.kpi.bench), out = [];
  if (p && fin(p.v)) out.push({l: `Sản lượng ${c.kpi.prod.product !== c.name ? c.kpi.prod.product.toLowerCase() + ' ' : ''}${p.p || ''}`, v: nf(p.v / 1e6, 2) + ' tr.tấn', y: p.y, src: p.src || 'Cục Thống kê'});
  if (x && fin(x.v)) out.push({l: `Xuất khẩu ${x.label}`, v: nf(x.v, 0) + ' tr.USD', y: x.y, src: 'Cục Hải quan, lũy kế so cùng kỳ'});
  if (m && fin(m.v)) out.push({l: `Nhập khẩu ${m.label}`, v: nf(m.v, 0) + ' tr.USD', y: m.y, src: 'Cục Hải quan, nguyên liệu nhập'});
  if (b && fin(b.v)) out.push({l: `${b.n.split(' (')[0]} ${mL(b.d)}`, v: nf(b.v, b.v < 20 ? 2 : 0) + ' ' + b.u.replace('USD/', '$/'), y: null, src: b.n + ', bình quân tháng'});
  return out;
}
const yoyCls = y => fin(y) ? (y > 0 ? 'up' : y < 0 ? 'dn' : '') : '';

/* ---------- doanh nghiệp ---------- */
const tkOf = c => [...new Set(SID.flatMap(s => c.stages[s].tk))];
const rolesOf = (c, t) => ST.filter(s => c.stages[s.id].tk.includes(t));
const inputsOf = t => CH.inputs.filter(i => i.tk.includes(t));
const allTk = [...new Set(CH.commodities.flatMap(tkOf).concat(CH.inputs.flatMap(i => i.tk)))].sort();
const finTk = new Set((window.AGRI_FIN?.companies || []).map(c => c.ticker));
const tkLink = t => finTk.has(t) ? `?sub=listed&tk=${t}#mt14` : (CH.companies[t]?.dash || '');
const floorTxt = c => c.floor ? `${c.floor}${c.floor === 'UPCOM' ? ' · đăng ký giao dịch' : ' · niêm yết'}${c.status ? ' · ' + c.status : ''}` : '';
// Chip mã: tooltip = tên + sàn + vai trò; dải 4 chấm = công đoạn tham gia trong nông sản đang xem.
function chip(t, c, extra = '') {
  const co = CH.companies[t] || {}, roles = c ? rolesOf(c, t) : [], inp = inputsOf(t);
  const role = [...inp.map(i => 'Đầu vào: ' + i.name), ...roles.map(s => s.short)].join(' · ');
  const dots = c ? `<span class="ac-dots" aria-hidden="true">${ST.map(s => `<i style="--c:${s.color}"${roles.includes(s) ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
  return `<button type="button" class="ac-tk${st.tk === t && st.mode === 'company' ? ' on' : ''}${extra}" data-tk="${t}" data-tip-h="${esc(t + ' · ' + (co.name || ''))}" data-tip="${esc(floorTxt(co))}${role ? '&#10;Vai trò: ' + esc(role) : ''}"><b>${t}</b>${co.floor === 'UPCOM' || co.status ? `<em>${esc(co.status || 'UPCoM')}</em>` : ''}${dots}</button>`;
}

/* ---------- trạng thái ---------- */
const st = {mode: 'overview', open: CH.commodities[0].id, tk: '', drv: '', flt: ''};
const impactOf = (c, d) => (c.impact && c.impact[d]) || CH.impactDefault[d];

function bar() {
  const legend = st.mode === 'driver' && st.drv
    ? Object.values(SIGN).map(([k, t]) => `<span class="s-${k}"><i></i>${t}</span>`).join('')
    : [...(st.mode === 'company' ? [INP] : []), ...ST].map(s => `<span style="--c:${s.color}"><i></i>${esc(s.short)}</span>`).join('');
  const ctl = st.mode === 'company'
    ? `<select class="ac-sel" data-role="flt" aria-label="Lọc nông sản"><option value="">Tất cả nông sản</option>${CH.commodities.filter(c => tkOf(c).length).map(c => `<option value="${c.id}"${c.id === st.flt ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
       <select class="ac-sel" data-role="tk" aria-label="Chọn mã"><option value="">Chọn mã để xem chi tiết…</option>${allTk.map(t => `<option value="${t}"${t === st.tk ? ' selected' : ''}>${t} · ${esc(CH.companies[t]?.name || '')}</option>`).join('')}</select>`
    : st.mode === 'driver'
      ? `<label class="ac-lbl">Kịch bản <select class="ac-sel" data-role="drv" aria-label="Chọn kịch bản"><option value="">Chỉ xem biến số chính</option>${CH.drivers.map(d => `<option value="${d.id}"${d.id === st.drv ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>` : '';
  return el('div', 'ac-bar', `<div class="ac-modes" role="tablist" aria-label="Chế độ xem">${[['overview', 'Tổng quan'], ['company', 'Theo doanh nghiệp'], ['driver', 'Theo biến số']].map(([k, t]) => `<button type="button" role="tab" data-mode="${k}" aria-selected="${st.mode === k}">${t}</button>`).join('')}</div>${ctl}<span class="ac-legend">${legend}</span>`);
}

/* ---------- Lớp 1: overview toàn ngành ---------- */
function overviewFlow() {
  const inputs = CH.inputs.map(i => `<${i.link ? `a href="${i.link[1]}"` : 'span'} class="ac-oi" data-tip-h="${esc(i.name)}" data-tip="${esc(i.note)}${i.tk.length ? '&#10;Mã niêm yết: ' + i.tk.join(', ') : i.who ? '&#10;' + esc(i.who) : ''}">${icon(i.icon, 15)}${esc(i.name)}</${i.link ? 'a' : 'span'}>`).join('');
  const stages = ST.map((s, i) => `<div class="ac-on" style="--c:${s.color}" tabindex="0" data-tip-h="Cơ chế kinh tế" data-tip="${esc(s.econ)}"><span class="ac-onum">0${i + 1}</span><b>${esc(s.name)}</b><small>${esc(s.brief || '')}</small></div>`);
  return el('div', 'ac-ov', `<div class="ac-flow">
      <div class="ac-on ac-on-in" style="--c:${INP.color}"><span class="ac-onum">00</span><b>${INP.name}</b><div class="ac-ois">${inputs}</div></div>
      ${stages.map(h => '<span class="ac-far" aria-hidden="true"></span>' + h).join('')}
    </div>
    <div class="ac-sup"><span class="ac-sup-h">${icon('building', 15)}Hạ tầng hỗ trợ toàn chuỗi</span>${CH.support.map(s => `<${s.link ? `a href="${s.link[1]}"` : 'span'} class="ac-sp">${icon(s.icon, 14)}${esc(s.name)}</${s.link ? 'a' : 'span'}>`).join('')}</div>`);
}

/* ---------- Lớp 2: thẻ nông sản ---------- */
function commodityCard(c) {
  const ms = metrics(c).slice(0, 3), n = tkOf(c).length, open = st.open === c.id;
  return `<button type="button" class="ac-card${open ? ' open' : ''}" data-open="${c.id}" aria-expanded="${open}" aria-controls="ac-panel">
    <span class="ac-ch">${icon(c.icon, 24)}<span><b>${esc(c.name)}</b><small>${esc(c.group || '')}${n ? ` · ${n} mã niêm yết` : ''}</small></span></span>
    <span class="ac-cm">${ms.map(m => `<span class="ac-m" data-tip-h="${esc(m.l)}" data-tip="Nguồn: ${esc(m.src)}"><span>${esc(m.l)}</span><b>${m.v}</b>${fin(m.y) ? `<em class="${yoyCls(m.y)}">${sg(m.y)}%</em>` : '<em></em>'}</span>`).join('')}</span>
    <span class="ac-cf">${open ? 'Thu gọn chuỗi giá trị' : 'Xem chuỗi giá trị'}<i aria-hidden="true">${open ? '▴' : '▾'}</i></span>
  </button>`;
}

/* ---------- Lớp 3: chuỗi giá trị chi tiết của 1 nông sản ---------- */
function valueChainDetail(c) {
  const stageCard = (s, i) => {
    const x = c.stages[s.id], items = s.id === 'process' && c.products.length ? c.products : x.steps;
    const by = s.id === 'process' && c.byproducts.length ? `<div class="ac-by"><small>Phụ phẩm</small>${c.byproducts.map(b => `<span data-tip-h="${esc(b[0])}" data-tip="${esc(b[1])}">${esc(b[0])}</span>`).join('')}</div>` : '';
    return `<div class="ac-dc" style="--c:${s.color}"><div class="ac-dh"><span>0${i + 1}</span>${esc(s.name)}</div><ul>${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${by}</div>`;
  };
  const tks = tkOf(c);
  const dn = `<div class="ac-dc ac-dn"><div class="ac-dh"><span>05</span>Doanh nghiệp niêm yết tham gia</div>${tks.length
    ? `<div class="ac-tks">${tks.map(t => chip(t, c)).join('')}</div><div class="ac-dkey">${ST.map(s => `<span style="--c:${s.color}"><i></i>${esc(s.short)}</span>`).join('')}</div>`
    : '<p class="ac-none">Chưa có doanh nghiệp niêm yết nổi bật</p>'}</div>`;
  const ms = metrics(c), srcs = [...new Set(ms.map(m => m.src.split(',')[0]))];
  const p = el('div', 'ac-panel', `<div class="ac-ph">${icon(c.icon, 20)}<b>${esc(c.name)}</b><span>Chuỗi giá trị</span><button type="button" class="ac-x" data-open="${c.id}" aria-label="Đóng">×</button></div>
    <div class="ac-dflow">${ST.map(stageCard).join('<span class="ac-dar" aria-hidden="true"></span>')}<span class="ac-dar ac-dar-dn" aria-hidden="true"></span>${dn}</div>
    <div class="ac-dfoot"><span class="ac-kd"><small>Biến số chính</small>${c.drivers.slice(0, 5).map(t => `<span>${esc(t)}</span>`).join('')}</span>${c.link ? `<a href="${c.link[1]}">${esc(c.link[0])} →</a>` : ''}</div>
    <div class="ac-src">Nguồn: ${srcs.length ? esc(srcs.join('; ')) + '; ' : ''}doanh nghiệp theo BCTC, báo cáo thường niên${c.note ? ` · <span data-tip-h="Ghi chú" data-tip="${esc(c.note)}" tabindex="0" class="ac-i">ⓘ</span>` : ''}</div>`);
  p.id = 'ac-panel'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', 'Chuỗi giá trị ' + c.name);
  return p;
}

/* ---------- Theo doanh nghiệp: Business Exposure Map ---------- */
function exposureMap() {
  const cols = [INP, ...ST];
  const groups = [];
  if (!st.flt) groups.push({name: 'Đầu vào chung', icon: 'seed', rows: [...new Set(CH.inputs.flatMap(i => i.tk))].filter(t => !CH.commodities.some(c => tkOf(c).includes(t))).sort(), c: null});
  CH.commodities.filter(c => tkOf(c).length && (!st.flt || st.flt === c.id)).forEach(c => groups.push({name: c.name, icon: c.icon, rows: tkOf(c), c}));
  const cell = (t, c, col) => {
    if (col.id === 'input') { const inp = inputsOf(t); return inp.length ? `<span class="ac-xc on" style="--c:${col.color}">${esc(inp.map(i => i.name).join(', '))}</span>` : '<span class="ac-xc"></span>'; }
    const on = c && c.stages[col.id].tk.includes(t);
    return `<span class="ac-xc${on ? ' on' : ''}" style="--c:${col.color}">${on ? esc(col.short) : ''}</span>`;
  };
  const rows = groups.map(g => `<div class="ac-xg">${icon(g.icon, 16)}${esc(g.name)}<small>${g.rows.length} mã</small></div>`
    + g.rows.map(t => { const co = CH.companies[t] || {}, n = (g.c ? rolesOf(g.c, t).length : 0) + (inputsOf(t).length ? 1 : 0);
      return `<div class="ac-xr${st.tk === t ? ' on' : ''}${st.tk && st.tk !== t ? ' dim' : ''}" data-tk="${t}"><span class="ac-xn" data-tip-h="${esc(t + ' · ' + (co.name || ''))}" data-tip="${esc(floorTxt(co))}"><b>${t}</b><small>${esc(co.name || '')}</small></span>${cols.map(col => cell(t, g.c, col)).join('')}<span class="ac-xk" title="Số khâu tham gia">${n}</span></div>`; }).join('')).join('');
  const box = el('div', 'ac-xmap', `<div class="ac-xh"><span>Mã · doanh nghiệp</span>${cols.map(c => `<span style="--c:${c.color}">${esc(c.short)}</span>`).join('')}<span title="Số khâu tham gia">Số khâu</span></div>${rows}`);
  box.setAttribute('role', 'table'); box.setAttribute('aria-label', 'Bản đồ tham gia chuỗi giá trị của doanh nghiệp niêm yết');
  const frag = document.createDocumentFragment();
  if (st.tk) frag.append(companyCard(st.tk));
  frag.append(el('div', 'ac-xscroll')); frag.lastChild.append(box);
  return frag;
}
function companyCard(t) {
  const c = CH.companies[t] || {}, where = [];
  CH.commodities.forEach(x => rolesOf(x, t).forEach(s => where.push([x.name, s.short, s.color])));
  inputsOf(t).forEach(i => where.push(['Đầu vào', i.name, INP.color]));
  const link = tkLink(t);
  return el('div', 'ac-co', `<div><b>${t}</b> · ${esc(c.name || '')} <span class="ac-fl">${esc(floorTxt(c))}</span><button type="button" class="ac-x" data-tk="${t}" aria-label="Bỏ chọn">×</button></div>
    <div class="ac-co-w">${where.map(([n, s, col]) => `<span style="--c:${col}"><i></i>${esc(n)} › ${esc(s)}</span>`).join('')}</div>
    ${link ? `<a href="${link}">${finTk.has(t) ? 'Xem tài chính doanh nghiệp' : 'Mở dashboard ngành'} →</a>` : ''}`);
}

/* ---------- Theo biến số: Driver Panel ---------- */
function driverPanel() {
  const g = el('div', 'ac-cards ac-drvs');
  g.innerHTML = CH.commodities.map(c => {
    const imp = st.drv ? impactOf(c, st.drv) : null;
    return `<div class="ac-dv"><div class="ac-ch">${icon(c.icon, 22)}<span><b>${esc(c.name)}</b><small>${esc(c.group || '')}</small></span></div>
      <ol class="ac-dvl">${c.drivers.slice(0, 5).map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      ${imp ? `<div class="ac-imp">${ST.map((s, i) => { const k = imp[0][i]; return `<span class="s-${SIGN[k][0]}" title="${esc(s.name)}: ${SIGN[k][1]}"><b>${k === '~' ? '±' : k === '0' ? '0' : k}</b>${esc(s.short)}</span>`; }).join('')}</div><p class="ac-impt">${esc(imp[1])}</p>` : ''}</div>`;
  }).join('');
  return g;
}

/* ---------- vẽ ---------- */
let grid = null;
function placePanel() {
  if (!grid) return;
  const panel = grid.querySelector('.ac-panel'); if (!panel) return;
  panel.remove();
  const cards = [...grid.querySelectorAll('.ac-card')], i = cards.findIndex(x => x.dataset.open === st.open);
  if (i < 0) return;
  let last = i; const top = cards[i].offsetTop;
  while (cards[last + 1] && cards[last + 1].offsetTop === top) last++;
  cards[last].after(panel);
}
function render(host, focusPanel) {
  const box = el('div', 'ac ac-v2');
  box.append(bar());
  grid = null;
  if (st.mode === 'overview') {
    box.append(overviewFlow());
    grid = el('div', 'ac-cards');
    grid.innerHTML = CH.commodities.map(commodityCard).join('');
    const c = CH.commodities.find(x => x.id === st.open);
    if (c) grid.append(valueChainDetail(c));
    box.append(grid);
  } else if (st.mode === 'company') box.append(exposureMap());
  else box.append(driverPanel());
  host.replaceChildren(box);
  placePanel();
  if (focusPanel) { const p = host.querySelector('.ac-panel'); if (p) { const r = p.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight - 120) p.scrollIntoView({block: 'nearest', behavior: 'smooth'}); } }
}
// Tooltip chung cho [data-tip]: tên DN + vai trò, cơ chế kinh tế công đoạn, nguồn số liệu, phụ phẩm.
function tips(host) {
  let tip = null;
  const show = e => { const h = e.target.closest('[data-tip],[data-tip-h]'); if (!h || !host.contains(h)) return; tip?.remove();
    tip = el('div', 'ac-tip', `${h.dataset.tipH ? `<b>${esc(h.dataset.tipH)}</b>` : ''}${esc(h.dataset.tip || '').replace(/\n/g, '<br>')}`); document.body.append(tip);
    const r = h.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - 300, r.left + scrollX)) + 'px'; tip.style.top = (r.bottom + scrollY + 6) + 'px'; };
  const hide = () => { tip?.remove(); tip = null; };
  host.addEventListener('mouseover', show); host.addEventListener('focusin', show); host.addEventListener('mouseout', hide); host.addEventListener('focusout', hide);
}
function mount(host) {
  if (!host) return;
  const Q = new URLSearchParams(location.search), q = k => Q.get(k);
  if (q('vtk') && allTk.includes(q('vtk').toUpperCase())) { st.mode = 'company'; st.tk = q('vtk').toUpperCase(); }
  if (q('vdrv') && CH.drivers.some(d => d.id === q('vdrv'))) { st.mode = 'driver'; st.drv = q('vdrv'); }
  if (q('vc') && CH.commodities.some(c => c.id === q('vc'))) st.open = q('vc');
  const url = () => { const u = new URL(location.href); ['vtk', 'vdrv', 'vc'].forEach(k => u.searchParams.delete(k));
    if (st.mode === 'company' && st.tk) u.searchParams.set('vtk', st.tk);
    if (st.mode === 'driver' && st.drv) u.searchParams.set('vdrv', st.drv);
    if (st.mode === 'overview' && st.open && st.open !== CH.commodities[0].id) u.searchParams.set('vc', st.open);
    history.replaceState(null, '', u.pathname + u.search + u.hash); };
  host.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]'), o = e.target.closest('[data-open]'), t = e.target.closest('[data-tk]');
    if (m) { st.mode = m.dataset.mode; url(); render(host); return; }
    if (o) { st.open = st.open === o.dataset.open ? null : o.dataset.open; url(); render(host, true); return; }
    if (t) { const k = t.dataset.tk; st.tk = st.mode === 'company' && st.tk === k ? '' : k; st.mode = 'company'; url(); render(host); }
  });
  host.addEventListener('change', e => { const s = e.target.closest('select[data-role]'); if (!s) return; st[s.dataset.role] = s.value; if (s.dataset.role === 'flt') st.tk = ''; url(); render(host); });
  // Số thẻ mỗi hàng đổi theo bề rộng → đặt lại chỗ mở chuỗi chi tiết.
  let w = 0; if (window.ResizeObserver) new ResizeObserver(en => { const nw = Math.round(en[0].contentRect.width); if (nw !== w) { w = nw; placePanel(); } }).observe(host);
  tips(host); render(host);
}
window.AgriChain = {mount};
})();
