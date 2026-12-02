/* Chuỗi giá trị nông nghiệp Việt Nam (Nông nghiệp › Tổng quan › Bản đồ ngành).
   02/12/2026 (lần 2) – Commodity Selector + Dynamic Value Chain, thay cơ chế thẻ bấm mở:
     · dải nhỏ Đầu vào chung
     · CommoditySelector: 9 nút nông sản luôn hiện trên một hàng, 1 click là đổi
     · một vùng nội dung cố định (biến trạng thái duy nhất selectedCommodity): CommodityKPIStrip → DynamicValueChain
       (4 công đoạn, mã cổ phiếu ngay tại công đoạn tham gia = CompanyTickerChips, nhánh nhập khẩu / phụ phẩm theo từng cây)
     · dải Hạ tầng hỗ trợ (một lần cho cả section).
   Hai chế độ Theo doanh nghiệp (BusinessExposureMap) và Theo biến số (DriverPanel) giữ nguyên.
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
// Các KPI của một nông sản: nhãn, kỳ, giá trị, đơn vị, YoY, nguồn. Không có số thì bỏ, không placeholder.
function metrics(c) {
  const p = prodKpi(c.kpi.prod), x = c.kpi.exp && ytd(c.kpi.exp), m = c.kpi.imp && ytd(c.kpi.imp), b = bench(c.kpi.bench), out = [];
  if (p && fin(p.v)) out.push({l: 'Sản lượng' + (c.kpi.prod.product !== c.name ? ' ' + c.kpi.prod.product.toLowerCase() : ''), p: p.p || '', v: nf(p.v / 1e6, 2), u: 'tr.tấn', y: p.y, src: p.src || 'Cục Thống kê'});
  if (x && fin(x.v)) out.push({l: 'Xuất khẩu', p: x.label, v: nf(x.v, 0), u: 'tr.USD', y: x.y, src: 'Cục Hải quan, lũy kế so cùng kỳ'});
  if (m && fin(m.v)) out.push({l: 'Nhập khẩu', p: m.label, v: nf(m.v, 0), u: 'tr.USD', y: m.y, src: 'Cục Hải quan, nguyên liệu nhập'});
  if (b && fin(b.v)) out.push({l: b.n.split(' (')[0], p: mL(b.d), v: nf(b.v, b.v < 20 ? 2 : 0), u: b.u.replace('USD/', '$/'), y: null, src: b.n + ', bình quân tháng'});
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
// CompanyTickerChips: mã tại một công đoạn; tooltip = tên + sàn + mọi công đoạn mã đó tham gia trong nông sản này.
function chip(t, c) {
  const co = CH.companies[t] || {}, roles = c ? rolesOf(c, t) : [], inp = inputsOf(t);
  const role = [...inp.map(i => 'Đầu vào: ' + i.name), ...roles.map(s => s.short)].join(' · ');
  return `<button type="button" class="ac-tk${st.tk === t && st.mode === 'company' ? ' on' : ''}" data-tk="${t}" data-tip-h="${esc(t + ' · ' + (co.name || ''))}" data-tip="${esc(floorTxt(co))}${role ? '&#10;Tham gia: ' + esc(role) : ''}"><b>${t}</b>${co.floor === 'UPCOM' || co.status ? `<em>${esc(co.status || 'UPCoM')}</em>` : ''}</button>`;
}
const CompanyTickerChips = (c, sid) => { const t = c.stages[sid].tk; return t.length ? `<div class="ac-tks">${t.map(x => chip(x, c)).join('')}</div>` : ''; };

/* ---------- trạng thái ---------- */
const st = {mode: 'overview', selectedCommodity: CH.commodities[0].id, tk: '', drv: '', flt: ''};
const cur = () => CH.commodities.find(c => c.id === st.selectedCommodity) || CH.commodities[0];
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

/* ---------- Tổng quan ---------- */
const inputStrip = () => el('div', 'ac-strip ac-strip-in', `<span class="ac-strip-h">${icon('seed', 15)}Đầu vào chung</span>${CH.inputs.map(i => `<${i.link ? `a href="${i.link[1]}"` : 'span'} class="ac-sp" tabindex="0" data-tip-h="${esc(i.name)}" data-tip="${esc(i.note)}${i.tk.length ? '&#10;Mã niêm yết: ' + i.tk.join(', ') : i.who ? '&#10;' + esc(i.who) : ''}">${icon(i.icon, 14)}${esc(i.name)}</${i.link ? 'a' : 'span'}>`).join('')}`);
const supportStrip = () => el('div', 'ac-strip ac-strip-sup', `<span class="ac-strip-h">${icon('building', 15)}Hạ tầng hỗ trợ</span>${CH.support.map(s => `<${s.link ? `a href="${s.link[1]}"` : 'span'} class="ac-sp">${icon(s.icon, 14)}${esc(s.name)}</${s.link ? 'a' : 'span'}>`).join('')}`);
function CommoditySelector() {
  const s = el('div', 'ac-selr');
  s.setAttribute('role', 'tablist'); s.setAttribute('aria-label', 'Chọn nông sản');
  s.innerHTML = CH.commodities.map(c => { const on = c.id === st.selectedCommodity;
    return `<button type="button" role="tab" class="ac-cbtn" data-c="${c.id}" aria-selected="${on}" aria-controls="ac-dyn" tabindex="${on ? 0 : -1}">${icon(c.icon, 20)}<span>${esc(c.name)}</span></button>`; }).join('');
  return s;
}
function CommodityKPIStrip(c) {
  const ms = metrics(c);
  return `<div class="ac-kpis"><div class="ac-kh">${icon(c.icon, 26)}<span><b>${esc(c.name)}</b><small>${esc(c.group || '')}</small></span></div>${ms.map(m => `<div class="ac-kpi" data-tip-h="${esc(m.l + ' ' + m.p)}" data-tip="Nguồn: ${esc(m.src)}"><small>${esc(m.l)} · ${esc(m.p)}</small><b>${m.v}<i>${esc(m.u)}</i></b>${fin(m.y) ? `<em class="${yoyCls(m.y)}">${sg(m.y)}% so cùng kỳ</em>` : ''}</div>`).join('')}</div>`;
}
// Nhánh vào (nguyên liệu nhập khẩu) và nhánh ra (phụ phẩm) đặt đúng cột công đoạn của từng nông sản.
function DynamicValueChain(c) {
  const col = sid => SID.indexOf(sid) * 2 + 1;
  const imp = (c.importBranch || []).map(b => `<div class="ac-br ac-br-in" style="grid-column:${col(b.to)}" data-s="${b.to}"><small>Nhập khẩu</small>${esc(b.text)}</div>`).join('');
  const stage = (s, i) => {
    const x = c.stages[s.id], items = s.id === 'process' && c.products.length ? c.products : x.steps;
    return `<div class="ac-stg" style="--c:${s.color}" data-s="${s.id}" tabindex="0" data-tip-h="${esc(s.name)} · cơ chế kinh tế" data-tip="${esc(s.econ)}"><div class="ac-dh"><span>0${i + 1}</span>${esc(s.name)}</div><ul>${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${CompanyTickerChips(c, s.id)}</div>`;
  };
  const by = c.byproducts.length ? `<div class="ac-br ac-br-out" style="grid-column:${col('process')}" data-s="process"><small>Phụ phẩm</small>${c.byproducts.map(b => `<span>${esc(b[0])} <i>→ ${esc(b[1])}</i></span>`).join('')}</div>` : '';
  return `<div class="ac-chain">${imp ? `<div class="ac-brow">${imp}</div>` : ''}<div class="ac-flow2">${ST.map(stage).join('<span class="ac-dar" aria-hidden="true"></span>')}</div>${by ? `<div class="ac-brow">${by}</div>` : ''}</div>`;
}
function panelBody(c) {
  const ms = metrics(c), srcs = [...new Set(ms.map(m => m.src.split(',')[0]))];
  return `${CommodityKPIStrip(c)}${DynamicValueChain(c)}
    <div class="ac-dfoot"><span class="ac-kd"><small>Biến số chính</small>${c.drivers.slice(0, 5).map(t => `<span>${esc(t)}</span>`).join('')}</span>${tkOf(c).length ? '' : '<span class="ac-none">Chưa có doanh nghiệp niêm yết nổi bật</span>'}${c.link ? `<a href="${c.link[1]}">${esc(c.link[0])} →</a>` : ''}</div>
    <div class="ac-src">Nguồn: ${srcs.length ? esc(srcs.join('; ')) + '; ' : ''}doanh nghiệp theo BCTC, báo cáo thường niên${c.note ? ` · <span data-tip-h="Ghi chú" data-tip="${esc(c.note)}" tabindex="0" class="ac-i">ⓘ</span>` : ''}</div>`;
}
let dyn = null;
// Giữ chiều cao vùng nội dung bằng nông sản cao nhất → đổi cây không làm trang nhảy.
function lockHeight() {
  if (!dyn || !dyn.offsetWidth) return;
  const probe = el('div', 'ac-dyn'); probe.style.cssText = `position:absolute;visibility:hidden;left:-99999px;top:0;width:${dyn.offsetWidth}px;min-height:0`;
  dyn.parentNode.append(probe);
  let h = 0; CH.commodities.forEach(c => { probe.innerHTML = panelBody(c); h = Math.max(h, probe.offsetHeight); });
  probe.remove(); dyn.style.minHeight = h + 'px';
}
function showCommodity(id, focus) {
  st.selectedCommodity = id;
  const host = dyn?.closest('.ac'); if (!host) return;
  host.querySelectorAll('.ac-cbtn').forEach(b => { const on = b.dataset.c === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  dyn.innerHTML = panelBody(cur());
  dyn.classList.remove('ac-fade'); void dyn.offsetWidth; dyn.classList.add('ac-fade');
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
function render(host) {
  const box = el('div', 'ac ac-v3');
  box.append(bar());
  dyn = null;
  if (st.mode === 'overview') {
    box.append(inputStrip(), CommoditySelector());
    dyn = el('div', 'ac-dyn'); dyn.id = 'ac-dyn'; dyn.setAttribute('role', 'tabpanel'); dyn.setAttribute('aria-live', 'polite');
    dyn.innerHTML = panelBody(cur());
    box.append(dyn, supportStrip());
  } else if (st.mode === 'company') box.append(exposureMap());
  else box.append(driverPanel());
  host.replaceChildren(box);
  lockHeight();
}
// Tooltip chung cho [data-tip]: tên DN + vai trò, cơ chế kinh tế công đoạn, nguồn số liệu.
function tips(host) {
  let tip = null;
  const show = e => { const h = e.target.closest('[data-tip],[data-tip-h]'); if (!h || !host.contains(h)) return; tip?.remove();
    tip = el('div', 'ac-tip', `${h.dataset.tipH ? `<b>${esc(h.dataset.tipH)}</b>` : ''}${esc(h.dataset.tip || '').replace(/\n/g, '<br>')}`); document.body.append(tip);
    const r = h.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - 300, r.left + scrollX)) + 'px'; tip.style.top = (r.bottom + scrollY + 6) + 'px'; };
  const hide = () => { tip?.remove(); tip = null; };
  host.addEventListener('mouseover', show); host.addEventListener('focusin', show); host.addEventListener('mouseout', hide); host.addEventListener('focusout', hide);
}
// Rê vào công đoạn: sáng công đoạn đó + nhánh của nó; rê vào mã: sáng mọi công đoạn mã đó tham gia.
function flowHighlight(host) {
  const set = e => {
    const chain = e.target.closest('.ac-chain'); if (!chain) return;
    const tk = e.target.closest('.ac-tk[data-tk]'), sg = e.target.closest('[data-s]');
    let on = null;
    if (tk) on = new Set(rolesOf(cur(), tk.dataset.tk).map(s => s.id));
    else if (sg) on = new Set([sg.dataset.s]);
    chain.classList.toggle('hl', !!on);
    chain.querySelectorAll('[data-s]').forEach(n => n.classList.toggle('on', !!on && on.has(n.dataset.s)));
    chain.querySelectorAll('.ac-tk').forEach(n => n.classList.toggle('hit', !!tk && n.dataset.tk === tk.dataset.tk));
  };
  const clear = e => { const chain = e.target.closest('.ac-chain'); if (chain && !chain.contains(e.relatedTarget)) { chain.classList.remove('hl'); chain.querySelectorAll('.on,.hit').forEach(n => n.classList.remove('on', 'hit')); } };
  host.addEventListener('mouseover', set); host.addEventListener('focusin', set); host.addEventListener('mouseout', clear); host.addEventListener('focusout', clear);
}
function mount(host) {
  if (!host) return;
  const Q = new URLSearchParams(location.search), q = k => Q.get(k);
  if (q('vtk') && allTk.includes(q('vtk').toUpperCase())) { st.mode = 'company'; st.tk = q('vtk').toUpperCase(); }
  if (q('vdrv') && CH.drivers.some(d => d.id === q('vdrv'))) { st.mode = 'driver'; st.drv = q('vdrv'); }
  if (q('vc') && CH.commodities.some(c => c.id === q('vc'))) st.selectedCommodity = q('vc');
  const url = () => { const u = new URL(location.href); ['vtk', 'vdrv', 'vc'].forEach(k => u.searchParams.delete(k));
    if (st.mode === 'company' && st.tk) u.searchParams.set('vtk', st.tk);
    if (st.mode === 'driver' && st.drv) u.searchParams.set('vdrv', st.drv);
    if (st.mode === 'overview' && st.selectedCommodity !== CH.commodities[0].id) u.searchParams.set('vc', st.selectedCommodity);
    history.replaceState(null, '', u.pathname + u.search + u.hash); };
  host.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]'), cb = e.target.closest('.ac-cbtn'), t = e.target.closest('[data-tk]');
    if (m) { st.mode = m.dataset.mode; url(); render(host); return; }
    if (cb) { if (cb.dataset.c !== st.selectedCommodity) { showCommodity(cb.dataset.c); url(); } return; }
    if (t) { const k = t.dataset.tk; st.tk = st.mode === 'company' && st.tk === k ? '' : k; st.mode = 'company'; url(); render(host); }
  });
  // Bàn phím trên thanh chọn: ← → Home End đổi nông sản.
  host.addEventListener('keydown', e => {
    const cb = e.target.closest('.ac-cbtn'); if (!cb) return;
    const ids = CH.commodities.map(c => c.id), i = ids.indexOf(cb.dataset.c);
    const j = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1}[e.key]; if (j == null) return;
    e.preventDefault(); showCommodity(ids[(j + ids.length) % ids.length], true); url();
  });
  host.addEventListener('change', e => { const s = e.target.closest('select[data-role]'); if (!s) return; st[s.dataset.role] = s.value; if (s.dataset.role === 'flt') st.tk = ''; url(); render(host); });
  let w = 0; if (window.ResizeObserver) new ResizeObserver(en => { const nw = Math.round(en[0].contentRect.width); if (nw !== w) { w = nw; lockHeight(); } }).observe(host);
  tips(host); flowHighlight(host); render(host);
}
window.AgriChain = {mount};
})();
