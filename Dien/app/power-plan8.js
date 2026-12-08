/* Điện · Chính sách › 1.1 Quy hoạch điện VIII cập nhật (08/12/2026).
   Khám phá toàn bộ Thuyết minh chung bản thảo lần 4 (11/2026): 7 tab con Tổng quan · Nhu cầu điện · Nguồn điện · Dự án · Lưới điện · Vốn & thực hiện · Dữ liệu hồ sơ.
   Dữ liệu: data/power-plan8.js (window.POWER_PLAN8: hồ sơ, inventory, series, dự án, lưới, mục định tính) và
   data/power-plan8-tables.json (bảng gốc, nạp khi người xem mở). Dựng bằng scripts/build_power_plan8.py từ data/power-plan8/*.json.
   Chỉ khai thác phương án của hồ sơ đang xem; cột phương án cũ chỉ còn trong bảng gốc. Gọi từ power-policy.js (DATA.plan). */
(() => {
'use strict';
const P8 = window.POWER_PLAN8;
if (!P8) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && isFinite(v);
const nf = (v, d = 0) => !fin(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const auto = v => !fin(v) ? '—' : Math.abs(v) >= 100 ? nf(v, 0) : Math.abs(v) >= 10 ? nf(v, 1) : nf(v, 2);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private */ } }};
const yOrder = y => { const m = String(y).match(/\d{4}/); return m ? +m[0] + (String(y).includes('–') || String(y).includes('-') ? .5 : 0) : 9999; };
const sortYears = ys => [...new Set(ys)].sort((a, b) => yOrder(a) - yOrder(b) || String(a).localeCompare(String(b)));

/* ---------- màu theo loại nguồn (khóa dùng chung trong schema) ---------- */
const COLOR = {nuclear: '#c29100', coal: '#303540', coal_cofire: '#6b7385', gas_domestic: '#2938A8', lng: '#1D2678', oil: '#94A3B8', flex: '#6171C5', biomass_other: '#6E9A3A',
  hydro: '#1f7f83', hydro_large: '#1f7f83', hydro_small: '#59C5C8', wind: '#4FA3D9', wind_onshore: '#4FA3D9', wind_offshore: '#2B6CB0', solar: '#E8A900', solar_utility: '#E8A900', solar_rooftop: '#F5D36B',
  storage: '#861C52', phs: '#861C52', bess: '#C4619A', import: '#A16207', import_cn: '#A16207', import_la: '#D4A24C',
  industry: '#1D2678', agri: '#6E9A3A', commerce: '#59C5C8', residential: '#E8A900', other: '#94A3B8', datacenter: '#861C52', ev: '#2B6CB0', h2: '#1f7f83',
  source: '#1D2678', grid: '#59C5C8'};
const PAL = ['#1D2678', '#59C5C8', '#E8A900', '#861C52', '#2B6CB0', '#6E9A3A', '#c29100', '#6171C5', '#C4619A', '#1f7f83', '#A16207', '#94A3B8'];
const colorOf = (key, i = 0) => COLOR[key] || PAL[i % PAL.length];
const SC_LABEL = s => s;

/* ---------- truy vấn series ---------- */
const ALL = P8.series || [], SER = ALL.filter(s => !s.legacy);  // legacy: cột phương án cũ, chỉ ở bảng gốc và CSV
const bySer = (f) => SER.filter(s => Object.entries(f).every(([k, v]) => v == null || (typeof v === 'function' ? v(s[k], s) : s[k] === v)));
const yearsOf = list => sortYears(list.flatMap(s => Object.keys(s.values || {}).filter(y => fin(s.values[y]))));
const srcOf = list => [...new Set(list.flatMap(s => String(s.src || '').split(/\s*;\s*/)).map(x => x.trim().replace(/\.$/, '')).filter(Boolean))];
// Hiển thị gọn: MW → GW, GWh → tỷ kWh khi số lớn (số gốc vẫn trong tooltip và bảng).
const disp = (v, u) => !fin(v) ? ['—', u || ''] : u === 'MW' && Math.abs(v) >= 10000 ? [nf(v / 1000, 1), 'GW'] : u === 'GWh' && Math.abs(v) >= 10000 ? [nf(v / 1000, 1), 'tỷ kWh'] : [auto(v), u || ''];
const isTop = s => !s.parent && !s.is_total && !['pmax', 'total', 'demand_total'].includes(s.key);
const childrenOf = (list, key) => list.filter(s => s.parent === key);
// Nhóm hiển thị: cộng các dòng cấp 1 của bảng (không cộng dòng con) thành 9 nhóm; drill-down mở lại đúng dòng của bảng.
const GROUPS = [['solar', 'Mặt trời', ['solar']], ['wind', 'Gió', ['wind_onshore', 'wind_offshore', 'wind']], ['hydro', 'Thủy điện', ['hydro']], ['coal', 'Than', ['coal', 'coal_cofire', 'coal_reserve']],
  ['gas', 'Khí & LNG', ['gas_domestic', 'lng', 'ccs_lng', 'flex']], ['nuclear', 'Hạt nhân', ['nuclear']], ['biomass_other', 'Sinh khối, dầu, khác', ['biomass_other', 'oil']], ['storage', 'Lưu trữ', ['storage']], ['import', 'Nhập khẩu', ['import']]];
COLOR.gas = '#2938A8'; COLOR.coal_reserve = '#8a92a3'; COLOR.ccs_lng = '#4a56b8';
function grouped(list) {
  const top = list.filter(isTop), used = new Set(), out = [];
  GROUPS.forEach(([k, label, keys]) => {
    const m = top.filter(s => keys.includes(s.key)); if (!m.length) return;
    m.forEach(s => used.add(s));
    const ys = [...new Set(m.flatMap(s => Object.keys(s.values)))], vals = {};
    ys.forEach(y => { const v = m.map(s => s.values[y]).filter(fin); vals[y] = v.length ? v.reduce((a, b) => a + b, 0) : null; });
    out.push({key: k, label, unit: m[0].unit, values: vals, src: m.map(s => s.src).join('; '), members: m});
  });
  top.filter(s => !used.has(s)).forEach(s => out.push({...s, members: [s]}));
  return out;
}
// Thành phần của một nhóm khi drill: dòng con của bảng nếu có (mặt trời, thủy điện, lưu trữ, nhập khẩu), nếu không là các dòng cấp 1 trong nhóm.
function members(list, g) {
  const grp = grouped(list).find(x => x.key === g); if (!grp) return [];
  const kids = grp.members.flatMap(s => childrenOf(list, s.key));
  return kids.length ? kids : grp.members;
}

/* ---------- tooltip nổi dùng chung ---------- */
let tipEl;
function tip(html, x, y) {
  if (!tipEl) { tipEl = el('div', 'p8-tip'); tipEl.setAttribute('role', 'tooltip'); document.body.append(tipEl); }
  if (html == null) { tipEl.hidden = true; return; }
  tipEl.innerHTML = html; tipEl.hidden = false;
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.left = Math.max(6, Math.min(innerWidth - w - 6, x + 14)) + 'px';
  tipEl.style.top = Math.max(6, y + h + 20 > innerHeight ? y - h - 12 : y + 14) + 'px';
}

/* ---------- chart: đi qua ChartTypes như mọi chart ngành ---------- */
function chart(host, model, kind) {
  host.innerHTML = '';
  if (!model.series.length || !model.categories.length) { host.innerHTML = '<div class="pp-empty">Hồ sơ không có số cho lựa chọn này.</div>'; return; }
  if (window.ChartTypes) ChartTypes.mount(host, {...model, native: kind}, () => { host.innerHTML = ChartTypes.render(model, kind); });
}
// Series → model theo năm; chỉ giữ năm có số, không nội suy.
function modelOf(list, o = {}) {
  const u0 = o.unit || list[0]?.unit || '', mx = Math.max(0, ...list.flatMap(s => Object.values(s.values || {}).filter(fin).map(Math.abs)));
  if ((u0 === 'GWh' || u0 === 'MW') && mx >= 10000 && !o.raw) { const u1 = u0 === 'GWh' ? 'tỷ kWh' : 'GW'; return modelOf(list.map(s => ({...s, unit: u1, values: Object.fromEntries(Object.entries(s.values || {}).map(([k, v]) => [k, fin(v) ? Math.round(v / 100) / 10 : v]))})), {...o, unit: u1}); }
  const cats = o.years || yearsOf(list);
  return {key: o.key, categories: cats, unit: o.unit || list[0]?.unit || '', digits: o.digits ?? (list.some(s => cats.some(y => fin(s.values[y]) && Math.abs(s.values[y]) < 100)) ? 1 : 0), stackable: !!o.stack, zeroBase: true, aria: o.aria || '',
    series: list.map((s, i) => ({name: o.name ? o.name(s) : s.label, color: o.color ? o.color(s, i) : colorOf(s.key, i), values: cats.map(y => fin(s.values?.[y]) ? s.values[y] : null)}))};
}
// 08/12/2026 (người dùng): nguồn chỉ ghi gọn "QHĐ VIII điều chỉnh"; khối chart có sẵn dòng .pw-src nên power-chart-source.js không chép thêm.
const SRC_TEXT = 'Nguồn: QHĐ VIII điều chỉnh';
const srcChips = () => '';
const seg = (name, opts, cur, label) => `<div class="pp-seg p8-seg" role="group" aria-label="${esc(label || name)}">${opts.map(([v, t]) => `<button type="button" data-${name}="${esc(v)}" aria-pressed="${String(String(v) === String(cur))}">${esc(t)}</button>`).join('')}</div>`;
const sel = (name, opts, cur, label) => `<label class="p8-sel"><span>${esc(label)}</span><select data-${name}>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const block = (id, title, sub, body) => `<section class="viz-block p8-block" data-blk="${id}"><div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${sub}</div>` : ''}${body}<div class="pw-src">${SRC_TEXT}</div></section>`;

/* ---------- mốc dự án (một lane theo phương án đang xem) ---------- */
function ms(s) {
  let m;
  const t = String(s ?? '').trim();
  if (!t || t === 'null') return null;
  if ((m = t.match(/^từ (\d{4})/i))) return {open: true, a: +m[1], text: t};
  if ((m = t.match(/^(\d{4})\s*[–-]\s*(\d{4})$/))) return {a: +m[1], b: +m[2] + 1, text: `${m[1]}–${m[2]}`};
  if ((m = t.match(/^(\d{4})-(\d{2})$/))) return {pt: +m[1] + (+m[2] - .5) / 12, a: +m[1], text: `T${m[2]}/${m[1]}`};
  if ((m = t.match(/^T(\d{1,2})\/(\d{4})$/i))) return {pt: +m[2] + (+m[1] - .5) / 12, a: +m[2], text: t};
  if ((m = t.match(/^(\d{4})$/))) return {pt: +m[1] + .5, a: +m[1], text: m[1]};
  if (/hiện có|đã vận hành/i.test(t)) return {exist: true, a: 2025, text: t};
  return {other: true, a: 9999, text: t};
}
function gantt(list, width, o = {}) {
  const narrow = width < 620, W = Math.max(300, width), lw = narrow ? 10 : 270, rh = narrow ? 46 : 34, top = 22;
  const all = list.map(p => ms(p.cod)).filter(Boolean).filter(m => !m.other);
  const y0 = Math.min(2025, ...all.map(m => m.a)), y1 = Math.max(2036, ...all.map(m => (m.b || m.a + 1) + (m.open ? 3 : 0)));
  const x = v => lw + (W - 14 - lw) * (Math.min(Math.max(v, y0), y1) - y0) / (y1 - y0), H = top + list.length * rh + 6;
  const step = narrow ? Math.ceil((y1 - y0) / 5) : (y1 - y0 > 16 ? 2 : 1);
  let g = '';
  for (let y = y0; y <= y1; y++) g += `<line x1="${x(y)}" x2="${x(y)}" y1="${top - 4}" y2="${H - 4}" class="gl"/>${(y - y0) % step === 0 && y < y1 ? `<text x="${x(y) + 2}" y="${top - 8}" class="ax" style="font-size:10.5px">${y}</text>` : ''}`;
  if (o.asOf) { const n = x(+o.asOf.slice(0, 4) + (+o.asOf.slice(5, 7) - .5) / 12); g += `<line x1="${n}" x2="${n}" y1="${top - 4}" y2="${H - 4}" class="p8-now"/>`; }
  const body = list.map((p, i) => {
    const y = top + i * rh, cy = narrow ? y + 34 : y + 17, m = ms(p.cod), cls = `c-${esc(p.cat || 'x')}`;
    const st = p.status ? String(p.status) : '';
    const lab = narrow
      ? `<text x="${lw}" y="${y + 12}" class="lb" style="font-weight:600">${esc(p.name)}${fin(p.mw) ? ` <tspan class="p8-mw">· ${nf(p.mw)} ${esc(p.unit || 'MW')}</tspan>` : ''}</text><text x="${lw}" y="${y + 24}" class="p8-st">${esc(st.slice(0, 60))}</text>`
      : `<text x="${lw - 10}" y="${y + 14}" text-anchor="end" class="lb" style="font-weight:600">${esc(p.name.length > 40 ? p.name.slice(0, 39) + '…' : p.name)}${fin(p.mw) ? ` <tspan class="p8-mw">· ${nf(p.mw)} ${esc(p.unit || 'MW')}</tspan>` : ''}</text><text x="${lw - 10}" y="${y + 27}" text-anchor="end" class="p8-st">${esc(st.length > 52 ? st.slice(0, 51) + '…' : st)}</text>`;
    let mk = '';
    if (!m) mk = `<text x="${x(y0) + 4}" y="${cy + 4}" class="p8-mtxt">chưa có mốc trong hồ sơ</text>`;
    else if (m.other) mk = `<text x="${x(y0) + 4}" y="${cy + 4}" class="p8-mtxt">${esc(m.text)}</text>`;
    else if (m.open) { const a = x(m.a), b = Math.min(x(y1), a + (narrow ? 46 : 64)); mk = `<line x1="${a}" x2="${b}" y1="${cy}" y2="${cy}" class="p8-open"/><path d="M${b - 7} ${cy - 5}L${b} ${cy}L${b - 7} ${cy + 5}" class="p8-open" fill="none"/><circle cx="${a}" cy="${cy}" r="3.5" class="p8-open-s"/><text x="${b + 4}" y="${cy + 4}" class="p8-mtxt">${esc(m.text)}</text>`; }
    else if (m.exist) mk = `<rect x="${x(y0)}" y="${cy - 4}" width="${Math.max(6, x(2026) - x(y0))}" height="8" rx="4" class="p8-exist"/>`;
    else if (m.pt != null) mk = `<circle cx="${x(m.pt)}" cy="${cy}" r="5.5" class="p8-pt ${cls}"/>`;
    else mk = `<rect x="${x(m.a)}" y="${cy - 5}" width="${Math.max(6, x(m.b) - x(m.a))}" height="10" rx="5" class="p8-bar ${cls}"/>`;
    return `<g class="p8-row" data-i="${i}" tabindex="0" aria-label="${esc(p.name)}: ${esc(m ? m.text : 'chưa có mốc')}"><rect x="0" y="${y}" width="${W}" height="${rh}" class="p8-hit"/>${lab}${mk}</g>`;
  }).join('');
  return `<svg class="pp-svg p8-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(o.aria || 'Tiến độ')}">${g}${body}</svg>`;
}

/* ---------- bảng gốc (nạp khi cần) ---------- */
let TBL = null, tblLoading = null;
function loadTables() {
  if (TBL) return Promise.resolve(TBL);
  if (!tblLoading) {
    const base = (document.querySelector('script[src*="power-plan8.js"]')?.getAttribute('src') || '../data/power-plan8.js').replace(/power-plan8\.js.*$/, '');
    const url = (P8.tables_url || base.replace(/app\/$/, '../data/') + 'power-plan8-tables.json');
    tblLoading = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => (TBL = j)).catch(e => { tblLoading = null; throw e; });
  }
  return tblLoading;
}
const cell = v => v == null ? '' : fin(v) ? auto(v) : esc(v);
function tableHtml(t) {
  if (!t) return '<div class="pp-empty">Không có bảng.</div>';
  const cols = t.columns || [];
  return `<div class="tablewrap p8-tw"><table class="pp-table p8-table"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${(t.rows || []).map(r => `<tr>${(Array.isArray(r) ? r : cols.map(c => r[c])).map(v => `<td${fin(v) ? ' class="num"' : ''}>${cell(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function csv(name, rows) {
  const q = v => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const a = el('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'})); a.download = name;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w]+/g, '-').toLowerCase();
const INV = Object.fromEntries((P8.inventory || []).map(i => [i.id, i]));
let dlg;
function openRef(id) {
  const meta = INV[id] || {id, title: '', page: ''};
  if (!dlg) { dlg = el('dialog', 'pp-dialog pp-drawer p8-dlg'); dlg.setAttribute('aria-labelledby', 'p8-dlg-t'); document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
  const head = `<div class="pp-dlg-head"><div><div style="font-size:11.5px;color:#64748B">${esc(P8.doc.version)} · tr. ${esc(meta.page || '—')} · Chương ${esc(meta.chapter || '')}</div><h3 id="p8-dlg-t">${esc(id)}${meta.title ? ': ' + esc(meta.title) : ''}</h3></div><button type="button" class="pp-close" aria-label="Đóng">×</button></div>`;
  dlg.innerHTML = head + '<div class="pp-dlg-body"><p>Đang nạp…</p></div>';
  dlg.querySelector('.pp-close').addEventListener('click', () => dlg.close());
  if (typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal(); else dlg.setAttribute('open', '');
  loadTables().then(T => {
    const t = (T.tables || {})[id], f = (T.figures || {})[id], body = dlg.querySelector('.pp-dlg-body');
    const st = meta.status ? `<p class="p8-stline"><span class="p8-badge s-${esc(meta.status)}">${esc(STATUS[meta.status] || meta.status)}</span>${meta.where ? ` Hiển thị ở: ${esc(meta.where)}` : ''}</p>` : '';
    if (t) {
      body.innerHTML = `${st}<p class="p8-meta">${[t.unit && 'Đơn vị: ' + t.unit, t.scenario && 'Kịch bản: ' + t.scenario, t.scope && 'Phạm vi: ' + t.scope].filter(Boolean).map(esc).join(' · ')}</p>${t.note ? `<p class="p8-meta">${esc(t.note)}</p>` : ''}${tableHtml(t)}<p><button type="button" class="pp-rv-btn" data-csv>Tải CSV</button></p>`;
      body.querySelector('[data-csv]').addEventListener('click', () => csv(slug(id) + '.csv', [[`${id}: ${t.title || meta.title}`], [`Nguồn: ${P8.doc.name} (${P8.doc.version}), tr. ${t.page || meta.page}; đơn vị: ${t.unit || ''}; kịch bản: ${t.scenario || ''}`], t.columns || [], ...(t.rows || []).map(r => Array.isArray(r) ? r : (t.columns || []).map(c => r[c]))]));
    } else if (f) {
      body.innerHTML = `${st}${f.note ? `<p class="p8-meta">${esc(f.note)}</p>` : ''}${f.data ? tableHtml(f.data) : `<p>Hình không có số đủ để tái tạo; xem hình gốc ở trang ${esc(f.page || meta.page)} của hồ sơ.</p>`}`;
    } else body.innerHTML = `${st}<p>Chưa nạp nội dung mục này. Tra trang ${esc(meta.page || '—')} của hồ sơ.</p>`;
  }).catch(() => { dlg.querySelector('.pp-dlg-body').innerHTML = '<p>Không tải được bảng gốc (data/power-plan8-tables.json).</p>'; });
}
const STATUS = {extracted: 'Đã nạp số', partial: 'Nạp một phần', unreadable: 'Chưa đọc được', data: 'Hình có số', referenced: 'Tham chiếu hình/trang', missing: 'Chưa nạp'};

/* ---------- các tab con ---------- */
const TABS = [['overview', 'Tổng quan'], ['demand', 'Nhu cầu điện'], ['supply', 'Nguồn điện'], ['projects', 'Dự án'], ['grid', 'Lưới điện'], ['capex', 'Vốn & thực hiện'], ['data', 'Dữ liệu hồ sơ']];
const MAIN = P8.doc.scenario || 'KB2A';
const capSer = (sc = MAIN) => bySer({topic: 'capacity', scenario: sc, region: r => !r || r === 'Toàn quốc'});
const genSer = (sc = MAIN) => bySer({topic: 'generation', scenario: sc, region: r => !r || r === 'Toàn quốc'});
const scenariosOf = topic => [...new Set(bySer({topic}).map(s => s.scenario))].filter(Boolean);

function mount(host, mod) {
  const st = {tab: TABS.some(t => t[0] === new URLSearchParams(location.search).get('p8')) ? new URLSearchParams(location.search).get('p8') : 'overview'};
  const D = P8.doc;
  host.innerHTML = `<div class="p8-doc"><div><b>${esc(D.short || D.name)}</b><span>${esc(D.version)} · ${esc(D.date_label)}</span></div><div class="p8-doc-tags"><span class="pp-badge st-Draft">${esc(D.status)}</span><span class="pp-rv-ver" title="${esc(D.scenario_text || '')}">Kịch bản chính ${esc(MAIN)}</span></div></div>
    <p class="p8-q">${esc(P8.question || '')}</p>
    <nav class="p8-nav" role="tablist" aria-label="Nội dung hồ sơ">${TABS.map(([k, t]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === st.tab}">${esc(t)}</button>`).join('')}</nav>
    <div class="p8-pane"></div>`;
  const pane = host.querySelector('.p8-pane');
  const width = n => Math.floor(n.getBoundingClientRect().width || pane.getBoundingClientRect().width || (host.closest('.pp-module') || host).getBoundingClientRect().width || Math.min(900, innerWidth - 48));
  const go = (tab, extra) => {
    st.tab = tab; Object.assign(st, extra || {});
    host.querySelectorAll('.p8-nav button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    try { const u = new URL(location.href); u.searchParams.set('p8', tab); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
    pane.innerHTML = ''; tip(null);
    try { (VIEW[tab] || VIEW.overview)(pane, st, {width, go}); } catch (e) { console.error('power-plan8', tab, e); pane.innerHTML = '<div class="pp-empty">Không dựng được phần này.</div>'; }
  };
  host.querySelector('.p8-nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
  host.addEventListener('click', e => { const r = e.target.closest('[data-ref]'); if (r) { e.preventDefault(); openRef(r.dataset.ref); } });
  go(st.tab);
  // Gantt vẽ theo px thật: vẽ lại khi bề rộng đổi (kể cả lần đầu hiện ra sau khi tab ẩn).
  let lw = width(pane); new ResizeObserver(() => { const w = pane.getBoundingClientRect().width; if (w && Math.abs(w - lw) > 40) { lw = w; if (['projects', 'grid'].includes(st.tab)) go(st.tab); } }).observe(pane);
}

const VIEW = {};

/* A. Tổng quan */
VIEW.overview = (pane, st, ctx) => {
  const cap = capSer(), years = yearsOf(grouped(cap));
  st.year = years.includes(st.year) ? st.year : (years.includes('2030') ? '2030' : years[0]);
  const K = P8.kpis || [];
  pane.innerHTML = `<div class="p8-row-ctl">${seg('year', years.map(y => [y, y]), st.year, 'Mốc năm')}</div><div class="p8-kpis"></div>
    ${block('ov-mix', 'Cơ cấu công suất nguồn theo mốc', `MW · kịch bản ${esc(MAIN)} · bấm nhóm nguồn bên dưới để xem chi tiết`, `<p class="p8-ins" data-ins></p><div class="p8-chart" data-ch></div><div class="p8-groups"></div><div data-src></div>`)}`;
  const draw = () => {
    pane.querySelectorAll('[data-year]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.year === st.year)));
    pane.querySelector('.p8-kpis').innerHTML = K.map(k => { const s = SER.find(x => x.id === k.series), v = s?.values?.[st.year];
      return `<div class="pp-kpi" title="${esc(`${fin(v) ? nf(v) + ' ' + (s?.unit || '') + ' · ' : ''}${s?.label || ''} · ${srcOf(s ? [s] : [])[0] || ''}`)}"><span>${esc(k.label)}</span><b>${disp(v, s?.unit)[0]}<small> ${esc(disp(v, s?.unit)[1])}</small></b><em>${esc(k.scope || s?.scenario || '')}${fin(v) ? '' : ' · không có số năm ' + esc(st.year)}</em></div>`; }).join('');
    const top = grouped(cap), b = pane.querySelector('[data-blk=ov-mix]');
    chart(b.querySelector('[data-ch]'), modelOf(top, {key: 'p8-ov-mix', stack: true, years, aria: 'Cơ cấu công suất theo mốc'}), 'stack');
    const yi = years.indexOf(st.year), nx = years[yi + 1], vals = top.map(s => [s, s.values[st.year]]).filter(([, v]) => fin(v)).sort((a, c) => c[1] - a[1]);
    const tot = cap.find(s => s.is_total || s.key === 'total')?.values?.[st.year], sum = vals.reduce((a, [, v]) => a + v, 0);
    const big = vals[0];
    let ins = big ? `Năm ${st.year}, ${big[0].label.toLowerCase()} lớn nhất với ${nf(big[1] / 1000, 1)} GW (${nf(big[1] / (tot || sum) * 100, 0)}% tổng ${nf((tot || sum) / 1000, 1)} GW)` : '';
    if (big && nx) { const g = top.map(s => [s, (s.values[nx] ?? NaN) - (s.values[st.year] ?? NaN)]).filter(([, d]) => fin(d)).sort((a, c) => c[1] - a[1])[0]; if (g) ins += `; đến ${nx}, ${g[0].label.toLowerCase()} tăng thêm nhiều nhất, ${nf(g[1] / 1000, 1)} GW`; }
    b.querySelector('[data-ins]').textContent = ins ? ins + '.' : '';
    b.querySelector('.p8-groups').innerHTML = top.map(s => `<button type="button" class="p8-chip" data-drill="${esc(s.key)}"><i style="background:${colorOf(s.key)}"></i>${esc(s.label)}</button>`).join('');
    b.querySelector('[data-src]').innerHTML = '<button type="button" class="p8-link" data-go="supply">So công suất với sản lượng →</button>';
  };
  pane.addEventListener('click', e => {
    const y = e.target.closest('[data-year]'); if (y) { st.year = y.dataset.year; draw(); return; }
    const d = e.target.closest('[data-drill]'); if (d) { ctx.go('supply', {drill: d.dataset.drill}); return; }
    const g = e.target.closest('[data-go]'); if (g) ctx.go(g.dataset.go);
  });
  draw();
};

/* B. Nhu cầu điện */
VIEW.demand = (pane, st) => {
  // Dự báo theo 3 kịch bản: mỗi chỉ tiêu × kịch bản lấy một chuỗi (bảng chi tiết nhiều mốc nhất, Bảng 2.2–2.4); bảng tổng kết trùng số chỉ ở phần chi tiết.
  const dm0 = bySer({topic: 'demand', kind: k => k !== 'actual'}).filter(s => /thấp|cơ sở|trung bình|cao/i.test(s.scenario || ''));
  const dm = [...dm0.reduce((m, s) => { const k = s.key + '|' + s.scenario, o = m.get(k); if (!o || Object.keys(s.values).length > Object.keys(o.values).length) m.set(k, s); return m; }, new Map()).values()];
  const metrics = [...new Map(dm.map(s => [s.key, (s.metric || s.label).replace(/\s*\(.*\)$/, '')])).entries()];
  st.dmetric = metrics.some(m => m[0] === st.dmetric) ? st.dmetric : metrics[0]?.[0];
  const sect = bySer({topic: 'demand_sector'}), sScen = [...new Set(sect.map(s => s.scenario))];
  st.dscen = sScen.includes(st.dscen) ? st.dscen : (sScen.find(s => /cao/i.test(s)) || sScen[0]);
  const nl = bySer({topic: 'demand_new'}), reg = bySer({topic: 'region'}), asm = bySer({topic: 'assumption'}), act = bySer({kind: 'actual', topic: t => /demand|context|actual/.test(t || '')}).concat(dm0.filter(s => !dm.includes(s)));
  pane.innerHTML = `${block('dm-scen', 'Nhu cầu theo ba kịch bản', 'theo năm công bố · không nội suy giữa các mốc', `<div class="p8-row-ctl">${seg('dmetric', metrics.map(([k, t]) => [k, t]), st.dmetric, 'Chỉ tiêu')}</div><p class="p8-ins" data-ins="1"></p><div class="p8-chart" data-ch="1"></div><div data-src="1"></div>`)}
    ${sect.length ? block('dm-sect', 'Nhóm nào kéo nhu cầu tăng?', 'điện thương phẩm theo thành phần', `<div class="p8-row-ctl">${seg('dscen', sScen.map(s => [s, s]), st.dscen, 'Kịch bản')}<span class="p8-gap" data-pair></span></div><p class="p8-ins" data-ins="2"></p><div class="p8-two"><div class="p8-chart" data-ch="2"></div><div class="p8-chart" data-ch="3"></div></div><div data-src="2"></div>`) : ''}
    ${nl.length ? block('dm-new', 'Phụ tải mới', 'trung tâm dữ liệu, giao thông điện, hydro xanh/PtX theo cách phân cấp của hồ sơ', `<div class="p8-chart" data-ch="4"></div><div data-src="4"></div>`) : ''}
    ${reg.length ? block('dm-reg', 'Nhu cầu tập trung ở đâu?', 'theo vùng / tỉnh', `<div class="p8-row-ctl" data-regctl></div><p class="p8-ins" data-ins="5"></p><div class="p8-chart" data-ch="5"></div><div data-src="5"></div>`) : ''}
    <details class="research-fold p8-fold"><summary>Giả thiết và số thực hiện (${asm.length + act.length} chuỗi)</summary><div class="research-detail">${seriesTable(asm.concat(act))}</div></details>`;
  const draw = () => {
    pane.querySelectorAll('[data-dmetric]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dmetric === st.dmetric)));
    const L = dm.filter(s => s.key === st.dmetric);
    chart(pane.querySelector('[data-ch="1"]'), modelOf(L, {key: 'p8-dm-' + st.dmetric, name: s => s.scenario, color: (s, i) => /cao/i.test(s.scenario) ? '#1D2678' : /thấp/i.test(s.scenario) ? '#59C5C8' : '#E8A900', aria: 'Nhu cầu theo kịch bản'}), 'line');
    const ys = yearsOf(L), lo = L.find(s => /thấp/i.test(s.scenario)), hi = L.find(s => /cao/i.test(s.scenario)), y30 = ys.includes('2030') ? '2030' : ys[0], yl = ys.at(-1);
    const r2 = (a, b) => { const x = disp(a, L[0].unit), y = disp(b, L[0].unit); return `${x[0]}–${y[0]} ${y[1]}`; };
    pane.querySelector('[data-ins="1"]').textContent = lo && hi ? `${L[0].metric || L[0].label} năm ${y30}: ${r2(lo.values[y30], hi.values[y30])}; đến ${yl}: ${r2(lo.values[yl], hi.values[yl])} (kịch bản thấp–cao).` : '';
    pane.querySelector('[data-src="1"]').innerHTML = srcChips(srcOf(L));
    if (sect.length) {
      pane.querySelectorAll('[data-dscen]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dscen === st.dscen)));
      const S = sect.filter(s => s.scenario === st.dscen), top = S.filter(s => !s.parent || !S.some(p => p.key === s.parent)).filter(s => !s.is_total), yrs = yearsOf(top);
      chart(pane.querySelector('[data-ch="2"]'), modelOf(top, {key: 'p8-dm-sect-' + st.dscen, stack: true, aria: 'Điện thương phẩm theo thành phần'}), 'stack');
      const a = yrs[0], b = yrs.includes('2030') && yrs[0] !== '2030' ? '2030' : yrs[1] || yrs[0];
      st.pa = yrs.includes(st.pa) ? st.pa : a; st.pb = yrs.includes(st.pb) ? st.pb : b;
      pane.querySelector('[data-pair]').innerHTML = sel('pa', yrs.map(y => [y, y]), st.pa, 'Từ') + sel('pb', yrs.map(y => [y, y]), st.pb, 'đến');
      const inc = top.map(s => ({s, d: (s.values[st.pb] ?? NaN) - (s.values[st.pa] ?? NaN)})).filter(x => fin(x.d)).sort((x, y) => y.d - x.d), tot = inc.reduce((t, x) => t + x.d, 0);
      const k3 = top[0]?.unit === 'GWh' ? 1000 : 1, u3 = k3 > 1 ? 'tỷ kWh' : top[0]?.unit || '';
      chart(pane.querySelector('[data-ch="3"]'), {key: 'p8-dm-inc', categories: inc.map(x => x.s.label), unit: u3, digits: 1, aria: 'Đóng góp tăng thêm', series: [{name: `Tăng ${st.pa}→${st.pb}`, color: '#1D2678', values: inc.map(x => Math.round(x.d / k3 * 10) / 10)}]}, 'hbar');
      pane.querySelector('[data-ins="2"]').textContent = inc[0] && tot ? `${st.pa}→${st.pb} (${st.dscen}): ${inc[0].s.label.toLowerCase()} đóng góp ${disp(inc[0].d, top[0].unit).join(' ')}, ${nf(inc[0].d / tot * 100, 0)}% phần tăng ${disp(tot, top[0].unit).join(' ')}.` : '';
      pane.querySelector('[data-src="2"]').innerHTML = srcChips(srcOf(S));
    }
    if (nl.length) { const parents = new Set(nl.map(s => s.key)); const scen = [...new Set(nl.map(s => s.scenario))]; const pick = nl.filter(s => s.scenario === (scen.find(x => /cao/i.test(x || '')) || scen[0]));
      chart(pane.querySelector('[data-ch="4"]'), modelOf(pick, {key: 'p8-dm-new', name: s => `${s.label}${s.unit ? ' (' + s.unit + ')' : ''}`, aria: 'Phụ tải mới'}), 'bar'); pane.querySelector('[data-src="4"]').innerHTML = srcChips(srcOf(nl)); void parents; }
    if (reg.length) drawReg();
  };
  const drawReg = () => {
    const metricsR = [...new Set(reg.map(s => s.metric || s.label))], scens = [...new Set(reg.map(s => s.scenario || ''))];
    st.rm = metricsR.includes(st.rm) ? st.rm : metricsR[0]; st.rs = scens.includes(st.rs) ? st.rs : (scens.find(s => /cao|2A/i.test(s)) || scens[0]);
    const R = reg.filter(s => (s.metric || s.label) === st.rm && (s.scenario || '') === st.rs && !/toàn quốc|cả nước/i.test(s.region || '')), yrs = yearsOf(R);
    st.ry = yrs.includes(st.ry) ? st.ry : (yrs.includes('2030') ? '2030' : yrs.at(-1));
    pane.querySelector('[data-regctl]').innerHTML = (metricsR.length > 1 ? sel('rm', metricsR.map(m => [m, m]), st.rm, 'Chỉ tiêu') : '') + (scens.length > 1 ? sel('rs', scens.map(s => [s, s || '—']), st.rs, 'Kịch bản') : '') + sel('ry', yrs.map(y => [y, y]), st.ry, 'Năm');
    const rows = R.map(s => ({s, v: s.values[st.ry]})).filter(x => fin(x.v)).sort((a, b) => b.v - a.v), tot = rows.reduce((t, x) => t + x.v, 0);
    const k5 = R[0]?.unit === 'GWh' && Math.max(...rows.map(x => x.v)) >= 10000 ? 1000 : 1;
    chart(pane.querySelector('[data-ch="5"]'), {key: 'p8-dm-reg', categories: rows.map(x => x.s.region), unit: k5 > 1 ? 'tỷ kWh' : R[0]?.unit || '', digits: 1, aria: 'Theo vùng', series: [{name: `${st.rm} ${st.ry}`, color: '#2938A8', values: rows.map(x => Math.round(x.v / k5 * 10) / 10)}]}, 'hbar');
    pane.querySelector('[data-ins="5"]').textContent = rows.length > 1 ? `${rows[0].s.region} lớn nhất: ${disp(rows[0].v, R[0].unit).join(' ')} (${nf(rows[0].v / tot * 100, 0)}% tổng các dòng), tiếp theo ${rows[1].s.region} ${disp(rows[1].v, R[0].unit).join(' ')}.` : '';
    pane.querySelector('[data-src="5"]').innerHTML = srcChips(srcOf(R));
  };
  pane.addEventListener('click', e => { const b = e.target.closest('[data-dmetric],[data-dscen]'); if (!b) return; if (b.dataset.dmetric) st.dmetric = b.dataset.dmetric; if (b.dataset.dscen) st.dscen = b.dataset.dscen; draw(); });
  pane.addEventListener('change', e => { const s = e.target; if (s.matches('[data-pa]')) st.pa = s.value; else if (s.matches('[data-pb]')) st.pb = s.value; else if (s.matches('[data-rm]')) st.rm = s.value; else if (s.matches('[data-rs]')) st.rs = s.value; else if (s.matches('[data-ry]')) st.ry = s.value; else return; if (s.matches('[data-rm],[data-rs],[data-ry]')) drawReg(); else draw(); });
  draw();
};
function seriesTable(list) {
  if (!list.length) return '<p class="p8-meta">Hồ sơ không công bố số cho nhóm này.</p>';
  const ys = yearsOf(list).slice(0, 14);
  return `<div class="tablewrap p8-tw"><table class="pp-table p8-table"><thead><tr><th>Chỉ tiêu</th><th>Đơn vị</th><th>Kịch bản / phạm vi</th>${ys.map(y => `<th>${esc(y)}</th>`).join('')}<th>Nguồn</th></tr></thead><tbody>${list.map(s => `<tr><td>${esc(s.label)}${s.kind === 'actual' ? ' <small class="p8-act">thực hiện</small>' : s.kind === 'estimate' ? ' <small class="p8-act">ước</small>' : ''}</td><td>${esc(s.unit || '')}</td><td>${esc([s.scenario, s.region !== 'Toàn quốc' ? s.region : ''].filter(Boolean).join(' · '))}</td>${ys.map(y => `<td class="num">${cell(s.values?.[y])}</td>`).join('')}<td>${esc(s.src || '')}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- tên kịch bản → nghĩa dễ hiểu ----------
   Chữ số: mức trần CO₂ cho ngành điện (0 = theo QHĐ VIII cũ, 1 = 47%, 2 = 60% trần ngành năng lượng); A = không tính chi phí carbon, B = có tính;
   .1–.5: biến thể của KB2A (Bảng 5.21, tr. 209–210). KBĐN: kịch bản độ nhạy suất đầu tư điện gió (mục 5.3.7). */
const SCEN = {
  'KB2A': ['Kịch bản chính', 'Trần CO₂ 60%, không tính chi phí carbon, phụ tải cao. Hồ sơ chọn làm kịch bản chính vì chi phí hệ thống thấp nhất.'],
  'KB0A': ['Trần CO₂ theo QHĐ VIII', 'Trần phát thải theo QHĐ VIII và QHĐ VIII điều chỉnh, không tính chi phí carbon.'],
  'KB1A': ['Trần CO₂ chặt hơn (47%)', 'Trần CO₂ bằng 47% trần ngành năng lượng, không tính chi phí carbon.'],
  'KB2B': ['KB2A + chi phí carbon', 'Như KB2A nhưng đưa chi phí carbon vào mô hình.'],
  'KB2A.1': ['KB2A + 9,4 GW than miền Bắc', 'Cam kết thêm 9,4 GW nhiệt điện than mới ở miền Bắc, vận hành 2030–2031.'],
  'KB2A.2': ['KB2A + giữ 36 GW LNG', 'Cố định quy mô điện khí LNG đến 2035 như QHĐ VIII điều chỉnh.'],
  'KB2A.3': ['KB2A + giữ NLTT như QHĐ cũ', 'Cố định quy mô năng lượng tái tạo đến 2035 theo phân bổ của QHĐ VIII điều chỉnh.'],
  'KB2A.4': ['KB2A + danh mục Bộ Công Thương', 'Cố định 9,4 GW than (Bắc và Nam), LNG, gió, thủy điện nhỏ, nhập khẩu Lào, tích năng miền Bắc theo đề xuất của Bộ Công Thương.'],
  'KB2A.5': ['KB2A.4 + mọi nhà máy than tỉnh đề xuất', 'Như KB2A.4, cố định thêm toàn bộ nhà máy than các tỉnh đề xuất.'],
  'KBĐN-2A': ['KB2A, suất đầu tư gió thấp hơn', 'Độ nhạy: KB2A với suất đầu tư điện gió thấp hơn (Bảng 5.68).'],
  'KBĐN-2A.4': ['KB2A.4, suất đầu tư gió thấp hơn', 'Độ nhạy: KB2A.4 với suất đầu tư điện gió thấp hơn.'],
  'KB1A-cơ sở (phụ tải cơ sở)': ['Phụ tải cơ sở', 'Phụ tải kịch bản cơ sở, trần CO₂ 47% (mục 5.3.8).'],
  'KB1B-thấp (phụ tải thấp)': ['Phụ tải thấp', 'Phụ tải kịch bản thấp, trần CO₂ 47% (mục 5.3.8).']
};
const SC_GROUPS = [['main', 'Kịch bản chính', ['KB2A']], ['core', 'So 4 kịch bản chính', ['KB0A', 'KB1A', 'KB2A', 'KB2B']],
  ['extra', 'Kịch bản bổ sung', ['KB2A', 'KB2A.1', 'KB2A.2', 'KB2A.3', 'KB2A.4', 'KB2A.5']], ['sens', 'Độ nhạy', ['KB2A', 'KBĐN-2A', 'KBĐN-2A.4', 'KB1A-cơ sở (phụ tải cơ sở)', 'KB1B-thấp (phụ tải thấp)']]];
const scName = sc => SCEN[sc] ? `${sc.replace(/\s*\(.*\)$/, '')} · ${SCEN[sc][0]}` : sc;
const glossaryHtml = () => `<details class="research-fold p8-fold p8-gloss"><summary>Tên kịch bản nghĩa là gì?</summary><div class="research-detail"><p class="p8-meta">Chữ số là mức trần phát thải CO₂ cho ngành điện (0: theo QHĐ VIII cũ · 1: chặt, 47% trần ngành năng lượng · 2: nới hơn, 60%). A: không tính chi phí carbon · B: có tính. Số sau dấu chấm là biến thể của KB2A.</p><dl class="p8-gl">${Object.entries(SCEN).map(([k, [n, d]]) => `<dt>${esc(k.replace(/\s*\(.*\)$/, ''))}</dt><dd><b>${esc(n)}.</b> ${esc(d)}</dd>`).join('')}</dl></div></details>`;

/* C. Nguồn điện */
const DRILL_KEYS = ['solar', 'wind', 'hydro', 'storage', 'import', 'gas', 'coal'];
VIEW.supply = (pane, st) => {
  const ORDER = Object.keys(SCEN), scs = [...new Set(scenariosOf('capacity').concat(scenariosOf('generation')))].filter(x => SCEN[x]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  st.scen = scs.includes(st.scen) ? st.scen : (scs.includes(MAIN) ? MAIN : scs[0]);
  const TOPICS = (P8.supply_topics || []).filter(t => bySer({topic: t.topic}).length);
  pane.innerHTML = `<div class="p8-row-ctl">${sel('scen', scs.map(s => [s, scName(s)]), st.scen, 'Kịch bản')}<span data-drillctl></span></div>${glossaryHtml()}
    <p class="p8-ins" data-ins></p>
    <div class="p8-two">${block('sp-cap', 'Công suất đặt', '', '<div class="p8-chart" data-ch="cap"></div><div data-src="cap"></div>')}${block('sp-gen', 'Điện năng sản xuất', '', '<div class="p8-chart" data-ch="gen"></div><div data-src="gen"></div>')}</div>
    
    <div class="p8-acc">${TOPICS.map(t => `<details class="research-fold p8-fold" data-topic="${esc(t.topic)}"><summary>${esc(t.label)}</summary><div class="research-detail"></div></details>`).join('')}</div>`;
  const draw = () => {
    const C = capSer(st.scen), G = genSer(st.scen), gs0 = grouped(C.length ? C : G).filter(g => members(C.length ? C : G, g.key).length > 1 || members(G, g.key).length > 1);
    if (st.drill && !gs0.some(g => g.key === st.drill)) st.drill = '';
    pane.querySelector('[data-drillctl]').innerHTML = sel('drill', [['', 'Tất cả nhóm nguồn'], ...gs0.map(g => [g.key, 'Chi tiết: ' + g.label])], st.drill || '', 'Xem');
    const pick = L => st.drill ? members(L, st.drill) : grouped(L);
    const c = pick(C), g = pick(G);
    pane.querySelector('[data-blk=sp-cap] .chart-sub')?.remove(); pane.querySelector('[data-blk=sp-gen] .chart-sub')?.remove();
    pane.querySelector('[data-blk=sp-cap] .chart-title').insertAdjacentHTML('afterend', `<div class="chart-sub">${esc(c[0]?.unit || 'MW')} · ${esc(st.scen)}</div>`);
    pane.querySelector('[data-blk=sp-gen] .chart-title').insertAdjacentHTML('afterend', `<div class="chart-sub">${esc(g[0]?.unit || 'GWh')} · ${esc(st.scen)}${g.some(s => yearsOf([s]).some(y => s.values[y] < 0)) ? ' · số âm: điện năng ròng của lưu trữ/nạp theo bảng gốc' : ''}</div>`);
    chart(pane.querySelector('[data-ch=cap]'), modelOf(c, {key: 'p8-sp-cap-' + st.scen + st.drill, stack: true, aria: 'Công suất đặt'}), 'stack');
    chart(pane.querySelector('[data-ch=gen]'), modelOf(g, {key: 'p8-sp-gen-' + st.scen + st.drill, stack: true, aria: 'Điện năng sản xuất'}), 'stack');
    pane.querySelector('[data-src=cap]').innerHTML = srcChips(srcOf(C)); pane.querySelector('[data-src=gen]').innerHTML = srcChips(srcOf(G));
    const y = yearsOf(c).includes('2030') ? '2030' : yearsOf(c)[0], cs = c.map(s => [s, s.values[y]]).filter(([, v]) => fin(v)).sort((a, b) => b[1] - a[1]), gs = g.map(s => [s, s.values[y]]).filter(([, v]) => fin(v) && v > 0).sort((a, b) => b[1] - a[1]);
    const ct = cs.reduce((t, [, v]) => t + v, 0), gt = gs.reduce((t, [, v]) => t + v, 0);
    pane.querySelector('[data-ins]').textContent = cs[0] && gs[0] ? `Năm ${y} (${st.scen}): ${cs[0][0].label.toLowerCase()} chiếm nhiều công suất nhất (${nf(cs[0][1] / ct * 100, 0)}%), còn ${gs[0][0].label.toLowerCase()} tạo nhiều điện năng nhất (${nf(gs[0][1] / gt * 100, 0)}%).` : '';
  };
  pane.addEventListener('change', e => { if (e.target.matches('[data-scen]')) { st.scen = e.target.value; draw(); } else if (e.target.matches('[data-drill]')) { st.drill = e.target.value; draw(); } });
  pane.addEventListener('toggle', e => { const d = e.target; if (!d.matches?.('details[data-topic]') || !d.open || d.dataset.done) return; d.dataset.done = 1; topicBlock(d.querySelector('.research-detail'), d.dataset.topic); }, true);
  draw();
};
// Một chủ đề phụ (Tmax, phát thải, chi phí…): chart theo kịch bản/khóa + bảng chuỗi.
function topicBlock(host, topic) {
  const L = bySer({topic}), scens = new Set(L.map(s => s.scenario).filter(Boolean));
  const groups = SC_GROUPS.filter(([, , list]) => list.filter(x => scens.has(x)).length >= (list.length > 1 ? 2 : 1));
  // Chỉ tiêu có nhiều kịch bản nhất lên đầu (vd. tổng chi phí hệ thống), chuỗi chung (giá CO₂ giả định) xuống sau.
  const known0 = new Set(Object.keys(SCEN)), cnt = l => L.filter(s => `${s.label}|${s.unit || ''}` === l && known0.has(s.scenario)).length;
  const labels = [...new Set(L.map(s => `${s.label}|${s.unit || ''}`))].sort((a, b) => cnt(b) - cnt(a));
  const st = {g: groups.some(g => g[0] === 'main') ? 'main' : groups[0]?.[0], m: labels[0]};
  const known = new Set(SC_GROUPS.flatMap(g => g[2]));
  const draw = () => {
    const [lab, unit] = st.m.split('|'), G = groups.find(g => g[0] === st.g);
    // Chuỗi không gắn kịch bản (vd. lộ trình tham chiếu) vẽ nguyên; còn lại lọc theo nhóm kịch bản đang chọn.
    let S = L.filter(s => s.label === lab && (s.unit || '') === unit);
    const tagged = S.filter(s => known.has(s.scenario));
    if (G && tagged.length) S = G[2].map(sc => tagged.find(s => s.scenario === sc)).filter(Boolean);
    const ys = yearsOf(S), kind = ys.length > 2 && ys.every(y => /^\d{4}$/.test(y)) ? 'line' : 'bar';
    host.querySelectorAll('[data-tg]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tg === st.g)));
    chart(host.querySelector('[data-tc]'), modelOf(S.slice(0, 12), {key: `p8-t-${topic}-${st.g}-${labels.indexOf(st.m)}`, name: s => known.has(s.scenario) ? scName(s.scenario) : (s.scenario || s.label), color: (s, i) => s.scenario === MAIN ? '#1D2678' : PAL[(i + 1) % PAL.length], aria: lab}), kind);
    const shown = S.filter(s => SCEN[s.scenario]);
    host.querySelector('[data-tdesc]').innerHTML = shown.length > 1 ? shown.map(s => `<span><b>${esc(s.scenario.replace(/\s*\(.*\)$/, ''))}</b> ${esc(SCEN[s.scenario][1])}</span>`).join('') : '';
  };
  host.innerHTML = `<div class="p8-row-ctl">${groups.length > 1 ? `<div class="pp-seg p8-seg" role="group" aria-label="Nhóm kịch bản">${groups.map(([k, t]) => `<button type="button" data-tg="${k}">${esc(t)}</button>`).join('')}</div>` : ''}${labels.length > 1 ? sel('tm', labels.map(l => [l, l.split('|')[0] + (l.split('|')[1] ? ` (${l.split('|')[1]})` : '')]), st.m, 'Chỉ tiêu') : `<span class="chart-sub">${esc(labels[0]?.split('|')[1] || '')}</span>`}</div>
    <div class="p8-chart" data-tc></div><div class="p8-sdesc" data-tdesc></div>
    <details class="p8-raw"><summary>Bảng số (${L.length} chuỗi)</summary>${seriesTable(L)}</details><div class="p8-src">${SRC_TEXT}</div>`;
  host.addEventListener('click', e => { const b = e.target.closest('[data-tg]'); if (b) { st.g = b.dataset.tg; draw(); } });
  host.addEventListener('change', e => { if (e.target.matches('[data-tm]')) { st.m = e.target.value; draw(); } });
  draw();
}

/* D. Dự án */
VIEW.projects = (pane, st, ctx) => {
  const PR = (P8.projects || []).filter(p => !p.is_group), CATS = P8.project_cats || {};
  const cats = [...new Set(PR.map(p => p.cat))], regs = [...new Set(PR.map(p => p.region).filter(Boolean))], kinds = [['', 'Mọi loại mốc'], ['fixed', 'Có năm xác định'], ['range', 'Khoảng năm'], ['open', 'Mở, do mô hình chọn'], ['none', 'Chưa có mốc']];
  st.pcat = st.pcat ?? ''; st.preg = st.preg ?? ''; st.pkind = st.pkind ?? ''; st.pq = st.pq ?? ''; st.plim = 14;
  pane.innerHTML = `<div class="p8-row-ctl p8-filters">${sel('pcat', [['', 'Mọi loại nguồn'], ...cats.map(c => [c, CATS[c] || c])], st.pcat, 'Loại nguồn')}${sel('preg', [['', 'Mọi vùng'], ...regs.map(r => [r, r])], st.preg, 'Vùng')}${sel('pkind', kinds, st.pkind, 'Mốc')}<label class="p8-sel p8-search"><span>Tìm</span><input type="search" data-pq value="${esc(st.pq)}" placeholder="tên, tỉnh, chủ đầu tư"></label></div>
    <p class="p8-ins" data-ins></p>
    ${block('pj-mw', 'MW theo mốc vận hành trong mô hình', 'chỉ cộng dự án có năm xác định; mốc mở và chưa có mốc tách riêng', '<div class="p8-chart" data-ch="mw"></div>')}
    ${block('pj-g', 'Danh mục và tiến độ', `một mốc theo phương án dùng cho kịch bản chính · dòng phụ: tình trạng tại ngày hồ sơ`, '<div class="p8-gantt"></div><div class="pp-legend"><span><i class="p8-k pt"></i>năm xác định</span><span><i class="p8-k bar"></i>khoảng năm</span><span><i class="p8-k open"></i>từ năm X, do mô hình chọn</span></div><div class="p8-more"></div><div data-src></div>')}`;
  // Thứ tự: dự án mới theo mốc vận hành; nhà máy hiện có và dòng chưa có mốc xuống cuối.
  const ord = p => { const m = ms(p.cod); return !m || m.other ? 9999 : m.exist ? 9998 : m.a; };
  const kindOf = p => { const m = ms(p.cod); return !m || m.other ? 'none' : m.open ? 'open' : m.b ? 'range' : 'fixed'; };
  const draw = () => {
    const q = st.pq.trim().toLowerCase();
    const L = PR.filter(p => (!st.pcat || p.cat === st.pcat) && (!st.preg || p.region === st.preg) && (!st.pkind || kindOf(p) === st.pkind) && (!q || [p.name, p.province, p.owner, p.region, p.status].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => ord(a) - ord(b) || (b.mw || 0) - (a.mw || 0));
    // Tổng: không cộng dự án con khi dự án mẹ cũng có MW.
    const mwOf = list => list.filter(p => !(p.parent && PR.some(x => x.id === p.parent && fin(x.mw)))).reduce((t, p) => t + (fin(p.mw) ? p.mw : 0), 0);
    const fixed = L.filter(p => kindOf(p) === 'fixed'), byY = {};
    fixed.forEach(p => { if (p.parent && PR.some(x => x.id === p.parent && fin(x.mw))) return; const y = String(ms(p.cod).a); byY[y] = (byY[y] || 0) + (p.mw || 0); });
    const ys = Object.keys(byY).sort(), rangeL = L.filter(p => kindOf(p) === 'range'), openL = L.filter(p => kindOf(p) === 'open'), noneL = L.filter(p => kindOf(p) === 'none');
    chart(pane.querySelector('[data-ch=mw]'), {key: 'p8-pj-mw', categories: [...ys, 'Khoảng năm', 'Chưa xác định năm'], unit: 'MW', digits: 0, stackable: false, aria: 'MW theo mốc', series: [{name: 'MW', color: '#1D2678', values: [...ys.map(y => byY[y]), mwOf(rangeL) || null, (mwOf(openL) + mwOf(noneL)) || null]}]}, 'bar');
    const regTop = Object.entries(fixed.filter(p => p.region).reduce((a, p) => { a[p.region] = (a[p.region] || 0) + (p.mw || 0); return a; }, {})).sort((a, b) => b[1] - a[1])[0];
    pane.querySelector('[data-ins]').textContent = L.length ? `${nf(L.length)} dự án, ${nf(mwOf(L))} MW: ${nf(mwOf(fixed))} MW có năm xác định${regTop ? ` (nhiều nhất ${regTop[0]}, ${nf(regTop[1])} MW)` : ''}, ${nf(mwOf(rangeL))} MW theo khoảng năm, ${nf(mwOf(openL))} MW mốc mở do mô hình chọn${L.filter(p => p.condition).length ? `; ${L.filter(p => p.condition).length} dự án có điều kiện/vướng mắc hồ sơ nêu` : ''}.` : 'Không có dự án khớp bộ lọc.';
    const shown = L.slice(0, st.plim), gh = pane.querySelector('.p8-gantt');
    gh.innerHTML = shown.length ? gantt(shown, ctx.width(gh), {asOf: P8.doc.date, aria: 'Tiến độ dự án'}) : '';
    gh._list = shown;
    pane.querySelector('.p8-more').innerHTML = L.length > shown.length ? `<button type="button" class="pp-rv-btn" data-pmore>Xem thêm (${nf(L.length - shown.length)} dự án)</button>` : '';
    pane.querySelector('[data-src]').innerHTML = srcChips([...new Set(L.map(p => (String(p.src).match(/(Bảng|Hình) \d+\.\d+/) || [])[0]).filter(Boolean))].map(s => s));
  };
  const ptip = p => `<b>${esc(p.name)}</b>${fin(p.mw) ? ` · ${nf(p.mw)} MW` : ''} <small>${esc(CATS[p.cat] || p.cat || '')}</small><br>${[p.province && 'Địa điểm: ' + p.province, p.region && 'Vùng: ' + p.region, p.owner && 'Chủ đầu tư: ' + p.owner].filter(Boolean).map(esc).join('<br>')}<br>Mốc trong mô hình: <b>${esc(ms(p.cod)?.text || 'chưa có')}</b>${p.cod_variant ? ` (${esc(p.cod_variant)})` : ''}${p.cod_alt ? `<br><small>Phương án khác: ${esc(Object.entries(p.cod_alt).map(([k, v]) => k + ' ' + v).join('; '))}</small>` : ''}${p.status ? `<br>Tình trạng tại ngày hồ sơ: ${esc(p.status)}` : ''}${p.condition ? `<br>Điều kiện/vướng mắc: ${esc(p.condition)}` : ''}<br><small>${esc(p.src || '')}</small>`;
  pane.addEventListener('change', e => { const s = e.target; const k = ['pcat', 'preg', 'pkind'].find(k => s.matches(`[data-${k}]`)); if (k) { st[k] = s.value; st.plim = 14; draw(); } });
  pane.addEventListener('input', e => { if (e.target.matches('[data-pq]')) { st.pq = e.target.value; st.plim = 14; clearTimeout(pane._t); pane._t = setTimeout(draw, 200); } });
  pane.addEventListener('click', e => { if (e.target.closest('[data-pmore]')) { st.plim += 30; draw(); } });
  const gh = () => pane.querySelector('.p8-gantt');
  pane.addEventListener('mousemove', e => { const g = e.target.closest?.('.p8-row'); const L = gh()?._list; if (g && L) tip(ptip(L[+g.dataset.i]), e.clientX, e.clientY); else tip(null); });
  pane.addEventListener('mouseleave', () => tip(null));
  pane.addEventListener('focusin', e => { const g = e.target.closest?.('.p8-row'); const L = gh()?._list; if (g && L) { const r = g.getBoundingClientRect(); tip(ptip(L[+g.dataset.i]), r.left + 40, r.top); } });
  pane.addEventListener('focusout', () => tip(null));
  draw();
};

/* E. Lưới điện */
VIEW.grid = (pane, st, ctx) => {
  const G = P8.grid || {}, F = G.flows || [], W = G.works || [], V = G.volumes || [];
  const fy = sortYears(F.map(f => f.year)), metrics = [...new Set(F.map(f => f.metric || ''))];
  // Mặc định: điện năng truyền tải hai chiều theo bảng (Bảng 6.2); các biến thể từ hình chọn trong danh sách.
  st.fm = metrics.includes(st.fm) ? st.fm : (metrics.find(m => /tổng hai chiều/.test(m)) || metrics.find(m => /^điện năng truyền tải$/.test(m)) || metrics[0]);
  const scopes = [...new Set(V.map(v => v.scope || ''))];
  st.vs = scopes.includes(st.vs) ? st.vs : (scopes.find(x => /toàn quốc/i.test(x)) || scopes[0]);
  const volts = [...new Set(W.map(w => w.voltage_kv).filter(v => v != null))].sort((a, b) => b - a), wreg = [...new Set(W.map(w => w.region).filter(Boolean))], wper = sortYears(W.map(w => w.period || w.cod).filter(Boolean)), wkind = [...new Set(W.map(w => w.kind).filter(Boolean))];
  st.gv = st.gv ?? ''; st.gr = st.gr ?? ''; st.gp = st.gp ?? ''; st.gk = st.gk ?? ''; st.gq = st.gq ?? ''; st.glim = 14;
  const KIND = {line: 'Đường dây', substation: 'Trạm biến áp', hvdc_line: 'Đường dây HVDC', hvdc_converter: 'Trạm chuyển đổi HVDC', interconnection: 'Liên kết quốc tế', other: 'Khác'};
  pane.innerHTML = `${F.length ? block('gr-flow', 'Điện chuyển từ đâu đến đâu?', 'theo hành lang và mốc công bố · bề rộng thanh tỷ lệ với giá trị', `<div class="p8-row-ctl">${metrics.length > 1 ? sel('fm', metrics.map(m => [m, m]), st.fm, 'Chỉ tiêu') : ''}</div><p class="p8-ins" data-ins="f"></p><div class="p8-multi" data-flows></div><div data-src="f"></div>`) : ''}
    ${V.length ? block('gr-vol', 'Khối lượng lưới theo giai đoạn', 'tách theo đơn vị gốc: km đường dây, MVA trạm, MW trạm chuyển đổi', `<div class="p8-row-ctl">${scopes.length > 1 ? sel('vs', scopes.map(x => [x, x || '—']), st.vs, 'Phạm vi') : ''}<label class="p8-sel"><input type="checkbox" data-vdet> tách xây mới / cải tạo</label></div><div class="p8-multi" data-vols></div><div data-src="v"></div>`) : ''}
    ${W.length ? block('gr-works', 'Công trình truyền tải', `${nf(W.length)} hạng mục trong hồ sơ`, `<div class="p8-row-ctl p8-filters">${sel('gk', [['', 'Mọi loại'], ...wkind.map(k => [k, KIND[k] || k])], st.gk, 'Loại')}${sel('gv', [['', 'Mọi cấp'], ...volts.map(v => [v, v + ' kV'])], st.gv, 'Điện áp')}${sel('gr', [['', 'Mọi vùng'], ...wreg.map(r => [r, r])], st.gr, 'Vùng')}${sel('gp', [['', 'Mọi giai đoạn'], ...wper.map(p => [p, p])], st.gp, 'Giai đoạn')}<label class="p8-sel p8-search"><span>Tìm</span><input type="search" data-gq placeholder="tên, điểm đầu/cuối"></label></div><p class="p8-ins" data-ins="w"></p><div class="p8-gantt"></div><div class="p8-more"></div><div data-src="w"></div>`) : ''}
    ${!F.length && !V.length && !W.length ? '<div class="pp-empty">Chưa nạp dữ liệu lưới.</div>' : ''}`;
  const drawFlows = () => {
    if (!F.length) return;
    const L = F.filter(f => (f.metric || '') === st.fm && fin(f.value)), max = Math.max(...L.map(f => Math.abs(f.value)), 1), unit = L[0]?.unit || '';
    pane.querySelector('[data-flows]').innerHTML = sortYears(L.map(f => f.year)).map(y => { const R = L.filter(f => f.year === y).sort((a, b) => b.value - a.value);
      return `<div class="p8-flow"><b>${esc(y)}</b>${R.map(f => `<div class="p8-fr" title="${esc(`${f.from} → ${f.to}: ${auto(f.value)} ${f.unit}${f.scenario ? ' · ' + f.scenario : ''} · ${f.src || ''}`)}"><span>${esc(f.from)} → ${esc(f.to)}</span><i style="width:${(Math.abs(f.value) / max * 100).toFixed(1)}%"></i><em>${auto(f.value)}</em></div>`).join('')}</div>`; }).join('');
    const top = [...L].sort((a, b) => b.value - a.value)[0];
    pane.querySelector('[data-ins="f"]').textContent = top ? `Lớn nhất: ${top.from} → ${top.to} năm ${top.year}, ${auto(top.value)} ${unit}${top.scenario ? ' (' + top.scenario + ')' : ''}.` : '';
    pane.querySelector('[data-src="f"]').innerHTML = srcChips([...new Set(L.map(f => f.src).filter(Boolean))]);
  };
  const drawVols = () => {
    if (!V.length) return;
    const VV = V.filter(v => (v.scope || '') === st.vs && (st.vdet ? true : !/—/.test(v.item))), units = [...new Set(VV.map(v => v.unit))];
    pane.querySelector('[data-vols]').innerHTML = units.map((u, i) => `<div class="p8-sub"><div class="chart-sub">${esc(u)}</div><div class="p8-chart" data-vc="${i}"></div></div>`).join('');
    units.forEach((u, i) => { const L = VV.filter(v => v.unit === u), per = sortYears(L.map(v => v.period)), items = [...new Set(L.map(v => `${v.item}${v.scope ? ' · ' + v.scope : ''}`))].slice(0, 10);
      chart(pane.querySelector(`[data-vc="${i}"]`), {key: 'p8-gr-v' + i, categories: per, unit: u, digits: 0, aria: 'Khối lượng lưới', series: items.map((it, k) => ({name: it, color: PAL[k % PAL.length], values: per.map(p => { const r = L.find(v => v.period === p && `${v.item}${v.scope ? ' · ' + v.scope : ''}` === it); return r && fin(r.value) ? r.value : null; })}))}, 'bar'); });
    pane.querySelector('[data-src="v"]').innerHTML = srcChips([...new Set(VV.map(v => v.src).filter(Boolean))]);
  };
  const drawWorks = () => {
    if (!W.length) return;
    const q = st.gq.trim().toLowerCase();
    const L = W.filter(w => (!st.gk || w.kind === st.gk) && (!st.gv || String(w.voltage_kv) === String(st.gv)) && (!st.gr || w.region === st.gr) && (!st.gp || (w.period || w.cod) === st.gp) && (!q || [w.name, w.from, w.to, w.region].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => yOrder(a.cod || a.period) - yOrder(b.cod || b.period));
    const km = L.reduce((t, w) => t + (fin(w.km) ? w.km : 0), 0), mva = L.reduce((t, w) => t + (fin(w.mva) ? w.mva : 0), 0);
    const first = L.filter(w => ms(w.cod || w.period)?.a <= 2030);
    pane.querySelector('[data-ins="w"]').textContent = L.length ? `${nf(L.length)} hạng mục${km ? `, ${nf(km)} km đường dây` : ''}${mva ? `, ${nf(mva)} MVA trạm` : ''}; ${nf(first.length)} hạng mục có mốc đến 2030.` : 'Không có hạng mục khớp bộ lọc.';
    const shown = L.slice(0, st.glim), gh = pane.querySelector('[data-blk=gr-works] .p8-gantt');
    gh.innerHTML = shown.length ? gantt(shown.map(w => ({...w, name: w.name, mw: fin(w.km) ? w.km : fin(w.mva) ? w.mva : w.mw, unit: fin(w.km) ? 'km' : fin(w.mva) ? 'MVA' : 'MW', cod: w.cod || w.period, status: [w.voltage_kv ? w.voltage_kv + ' kV' : '', KIND[w.kind] || w.kind, w.region].filter(Boolean).join(' · '), cat: 'grid'})), ctx.width(gh), {aria: 'Tiến độ công trình lưới'}) : '';
    gh._list = shown;
    pane.querySelector('[data-blk=gr-works] .p8-more').innerHTML = L.length > shown.length ? `<button type="button" class="pp-rv-btn" data-gmore>Xem thêm (${nf(L.length - shown.length)})</button>` : '';
    pane.querySelector('[data-src="w"]').innerHTML = srcChips([...new Set(L.map(w => (String(w.src).match(/(Bảng|Hình) \d+\.\d+/) || [])[0]).filter(Boolean))]);
  };
  pane.addEventListener('click', e => { if (e.target.closest('[data-gmore]')) { st.glim += 30; drawWorks(); } });
  pane.addEventListener('change', e => { const s = e.target; if (s.matches('[data-fm]')) { st.fm = s.value; drawFlows(); return; } if (s.matches('[data-vs]')) { st.vs = s.value; drawVols(); return; } if (s.matches('[data-vdet]')) { st.vdet = s.checked; drawVols(); return; } const k = ['gk', 'gv', 'gr', 'gp'].find(k => s.matches(`[data-${k}]`)); if (k) { st[k] = s.value; st.glim = 14; drawWorks(); } });
  pane.addEventListener('input', e => { if (e.target.matches('[data-gq]')) { st.gq = e.target.value; clearTimeout(pane._t); pane._t = setTimeout(drawWorks, 200); } });
  const wtip = w => `<b>${esc(w.name)}</b><br>${[w.kind && (KIND[w.kind] || w.kind), w.voltage_kv && w.voltage_kv + ' kV', w.from && w.to && `${w.from} → ${w.to}`, w.region, fin(w.km) && nf(w.km) + ' km', fin(w.mva) && nf(w.mva) + ' MVA', fin(w.mw) && nf(w.mw) + ' MW', w.circuits && w.circuits + ' mạch', (w.cod || w.period) && 'Tiến độ: ' + (w.cod || w.period), w.status].filter(Boolean).map(esc).join('<br>')}<br><small>${esc(w.src || '')}</small>`;
  pane.addEventListener('mousemove', e => { const g = e.target.closest?.('.p8-row'), L = pane.querySelector('[data-blk=gr-works] .p8-gantt')?._list; if (g && L) tip(wtip(L[+g.dataset.i]), e.clientX, e.clientY); else tip(null); });
  pane.addEventListener('mouseleave', () => tip(null));
  drawFlows(); drawVols(); drawWorks();
};

/* F. Vốn & thực hiện */
VIEW.capex = (pane) => {
  // Vốn: chuỗi triệu USD theo giai đoạn 5 năm (Bảng 7.3) quy về tỷ USD khi vẽ; tổng 2031–2050, 2026–2050 chỉ ở bảng số.
  const cx = bySer({topic: 'capex'}), toB = s => ({...s, unit: 'tỷ USD', values: Object.fromEntries(Object.entries(s.values).map(([k, v]) => [k, fin(v) ? Math.round(v / 100) / 10 : v]))});
  const main = cx.filter(s => ['capex_source', 'capex_grid'].includes(s.key) && !s.parent && s.unit === 'triệu USD').map(s => ({...toB(s), key: s.key === 'capex_source' ? 'source' : 'grid', label: s.key === 'capex_source' ? 'Nguồn điện' : 'Lưới truyền tải'}));
  const tech = cx.filter(s => s.parent === 'capex_source' && s.unit === 'triệu USD').map(toB);
  const em = bySer({topic: 'emission'}), land = bySer({topic: 'land'});
  const SEC = (P8.sections || []).filter(s => ['recommendation', 'kpi', 'land', 'environment', 'capex'].includes(s.topic));
  const groups = [['recommendation', 'Kiến nghị'], ['kpi', 'Chỉ tiêu theo dõi'], ['land', 'Sử dụng đất'], ['environment', 'Môi trường, chất thải, rủi ro'], ['capex', 'Vốn đầu tư']];
  pane.innerHTML = `${block('cx-main', 'Vốn tập trung vào giai đoạn và hạng mục nào?', 'tỷ USD · nguồn điện và lưới truyền tải theo giai đoạn công bố', '<p class="p8-ins" data-ins></p><div class="p8-chart" data-ch="cx"></div><div data-src="cx"></div>' + (tech.length ? '<details class="p8-raw"><summary>Vốn nguồn theo loại nguồn</summary><div class="p8-chart" data-ch="cxt"></div></details>' : ''))}
    ${em.length || land.length ? `<div class="p8-two">${em.length ? block('cx-em', 'Phát thải', esc([...new Set(em.map(s => s.unit))].join(', ')), '<div class="p8-chart" data-ch="em"></div><div data-src="em"></div>') : ''}${land.length ? block('cx-land', 'Nhu cầu sử dụng đất', esc([...new Set(land.map(s => s.unit))].join(', ')), '<div class="p8-chart" data-ch="land"></div><div data-src="land"></div>') : ''}</div>` : ''}
    ${groups.map(([t, lab]) => { const S = SEC.filter(s => s.topic === t); return S.length ? `<div class="p8-secgrp"><h4>${esc(lab)}</h4>${S.map(sectionHtml).join('')}</div>` : ''; }).join('')}`;
  if (main.length) {
    const per = sortYears(main.flatMap(s => Object.keys(s.values).filter(k => fin(s.values[k])))).filter(p => { const m = p.match(/(\d{4})\D+(\d{4})/); return m && +m[2] - +m[1] === 4; });
    chart(pane.querySelector('[data-ch=cx]'), modelOf(main, {key: 'p8-cx', stack: true, years: per, color: s => COLOR[s.key], aria: 'Vốn đầu tư theo giai đoạn'}), 'stack');
    const tot = per.map(p => [p, main.reduce((t, s) => t + (s.values[p] || 0), 0)]), g = main.find(s => s.key === 'grid'), big = [...tot].filter(([p]) => !/2026–2050|2026-2050/.test(p)).sort((a, b) => b[1] - a[1])[0];
    pane.querySelector('[data-ins]').textContent = big ? `Giai đoạn ${big[0]} cần ${nf(big[1], 1)} tỷ USD${g && fin(g.values[big[0]]) ? `, trong đó lưới ${nf(g.values[big[0]], 1)} tỷ USD (${nf(g.values[big[0]] / big[1] * 100, 0)}%)` : ''}.` : '';
    pane.querySelector('[data-src=cx]').innerHTML = srcChips(srcOf(cx));
  } else pane.querySelector('[data-ch=cx]').innerHTML = '<div class="pp-empty">Chưa nạp số vốn.</div>';
  if (tech.length) { const tp = yearsOf(tech).filter(p => { const m = p.match(/(\d{4})\D+(\d{4})/); return m && +m[2] - +m[1] === 4; }); chart(pane.querySelector('[data-ch=cxt]'), modelOf(tech, {key: 'p8-cxt', stack: true, years: tp.length ? tp : yearsOf(tech), aria: 'Vốn nguồn theo loại'}), 'stack'); }
  if (em.length) { const S = em.filter(s => s.scenario).slice(0, 8); chart(pane.querySelector('[data-ch=em]'), modelOf(S.length ? S : em.slice(0, 8), {key: 'p8-em', name: s => [s.label, s.scenario].filter(Boolean).join(' · '), aria: 'Phát thải'}), 'line'); pane.querySelector('[data-src=em]').innerHTML = srcChips(srcOf(em)); }
  if (land.length) { chart(pane.querySelector('[data-ch=land]'), modelOf(land.slice(0, 10), {key: 'p8-land', aria: 'Sử dụng đất'}), yearsOf(land).length > 1 ? 'stack' : 'bar'); pane.querySelector('[data-src=land]').innerHTML = srcChips(srcOf(land)); }
};
const sectionHtml = s => `<details class="research-fold p8-fold p8-secd"><summary><span class="p8-sid">${esc(s.id)}</span> ${esc(s.title)}${s.tag ? ` <span class="p8-tag">${esc(s.tag)}</span>` : ''}</summary><div class="research-detail"><ul>${(s.summary || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="p8-src">${SRC_TEXT}, mục ${esc(s.id)}</div></div></details>`;

/* G. Dữ liệu hồ sơ */
VIEW.data = (pane, st) => {
  const I = P8.inventory || [], CH = P8.chapters || [];
  st.dq = st.dq ?? ''; st.dch = st.dch ?? ''; st.dk = st.dk ?? '';
  const cov = CH.map(c => { const it = I.filter(i => i.chapter === c.id), t = it.filter(i => i.kind === 'table'), f = it.filter(i => i.kind === 'figure');
    return `<tr><td><b>${esc(c.id)}</b> ${esc(c.title)}</td><td class="num">${t.filter(i => ['extracted', 'partial'].includes(i.status)).length}/${t.length}</td><td class="num">${f.filter(i => i.status === 'data').length} số · ${f.filter(i => i.status === 'referenced').length} tham chiếu /${f.length}</td><td class="num">${(P8.sections || []).filter(s => String(s.id).split('.')[0] === c.id).length}</td><td class="num">${it.filter(i => ['unreadable', 'missing'].includes(i.status)).length || ''}</td></tr>`; }).join('');
  pane.innerHTML = `<div class="p8-row-ctl p8-filters"><label class="p8-sel p8-search p8-wide"><span>Tìm</span><input type="search" data-dq value="${esc(st.dq)}" placeholder="bảng, hình, chủ đề, dự án, tỉnh, từ khóa"></label>${sel('dch', [['', 'Mọi chương'], ...CH.map(c => [c.id, 'Chương ' + c.id])], st.dch, 'Chương')}${sel('dk', [['', 'Mọi loại'], ['table', 'Bảng'], ['figure', 'Hình'], ['section', 'Mục nội dung'], ['project', 'Dự án'], ['work', 'Công trình lưới']], st.dk, 'Loại')}</div>
    <div class="p8-results" aria-live="polite"></div>
    <details class="research-fold p8-fold"><summary>Độ phủ theo chương</summary><div class="research-detail"><div class="tablewrap"><table class="pp-table p8-table"><thead><tr><th>Chương</th><th>Bảng đã nạp</th><th>Hình</th><th>Mục tóm tắt</th><th>Chưa đọc được</th></tr></thead><tbody>${cov}</tbody></table></div>${(P8.gaps || []).length ? `<p><b>Chưa đọc được / thiếu căn cứ</b></p><ul>${P8.gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}<p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pp-rv-btn" data-dl="series">Tải CSV chuỗi số</button><button type="button" class="pp-rv-btn" data-dl="projects">Tải CSV dự án</button><button type="button" class="pp-rv-btn" data-dl="works">Tải CSV công trình lưới</button><button type="button" class="pp-rv-btn" data-dl="inventory">Tải CSV inventory</button></p></div></details>`;
  const res = pane.querySelector('.p8-results');
  const draw = () => {
    const q = st.dq.trim().toLowerCase(), hit = s => !q || String(s).toLowerCase().includes(q);
    let out = [];
    if (!st.dk || ['table', 'figure'].includes(st.dk)) out.push(...I.filter(i => (!st.dk || i.kind === st.dk) && (!st.dch || i.chapter === st.dch) && hit([i.id, i.title, i.topic_label, i.where].join(' '))).map(i => `<button type="button" class="p8-hitrow" data-ref="${esc(i.id)}"><b>${esc(i.id)}</b><span>${esc(i.title)}</span><small>tr. ${esc(i.page)} · <span class="p8-badge s-${esc(i.status)}">${esc(STATUS[i.status] || i.status)}</span>${i.where ? ' · ' + esc(i.where) : ''}</small></button>`));
    if (!st.dk || st.dk === 'section') out.push(...(P8.sections || []).filter(s => (!st.dch || String(s.id).split('.')[0] === st.dch) && hit([s.id, s.title, ...(s.summary || [])].join(' '))).map(sectionHtml));
    if (q && (!st.dk || st.dk === 'project')) out.push(...(P8.projects || []).filter(p => hit([p.name, p.province, p.owner, p.region].join(' '))).slice(0, 40).map(p => `<button type="button" class="p8-hitrow" data-ref="${esc((String(p.src).match(/(Bảng|Hình) \d+\.\d+/) || [])[0] || '')}"><b>Dự án</b><span>${esc(p.name)}${fin(p.mw) ? ' · ' + nf(p.mw) + ' MW' : ''}</span><small>${esc([p.province || p.region, ms(p.cod)?.text, p.src].filter(Boolean).join(' · '))}</small></button>`));
    if (q && (!st.dk || st.dk === 'work')) out.push(...((P8.grid || {}).works || []).filter(w => hit([w.name, w.from, w.to, w.region].join(' '))).slice(0, 40).map(w => `<button type="button" class="p8-hitrow" data-ref="${esc((String(w.src).match(/(Bảng|Hình) \d+\.\d+/) || [])[0] || '')}"><b>Lưới</b><span>${esc(w.name)}</span><small>${esc([w.voltage_kv && w.voltage_kv + ' kV', w.cod || w.period, w.src].filter(Boolean).join(' · '))}</small></button>`));
    const lim = st.dlim || (q || st.dch || st.dk ? 60 : 12);
    res.innerHTML = out.length ? `<p class="p8-meta">${nf(out.length)} mục${q || st.dch || st.dk ? ' khớp' : ' trong hồ sơ'}</p>` + out.slice(0, lim).join('') + (out.length > lim ? `<button type="button" class="pp-rv-btn" data-dmore>Xem thêm (${nf(out.length - lim)})</button>` : '') : '<div class="pp-empty">Không có kết quả.</div>';
  };
  pane.addEventListener('input', e => { if (e.target.matches('[data-dq]')) { st.dq = e.target.value; st.dlim = 0; clearTimeout(pane._t); pane._t = setTimeout(draw, 180); } });
  pane.addEventListener('change', e => { if (e.target.matches('[data-dch]')) { st.dch = e.target.value; st.dlim = 0; draw(); } if (e.target.matches('[data-dk]')) { st.dk = e.target.value; st.dlim = 0; draw(); } });
  pane.addEventListener('click', e => {
    if (e.target.closest('[data-dmore]')) { st.dlim = (st.dlim || (st.dq || st.dch || st.dk ? 60 : 12)) + 60; draw(); return; }
    const b = e.target.closest('[data-dl]'); if (!b) return;
    const k = b.dataset.dl, src = `${P8.doc.name} (${P8.doc.version})`;
    if (k === 'series') { const ys = yearsOf(ALL); csv('qhd8-chuoi-so.csv', [['nguon_ho_so', src], ['id', 'chu_de', 'chi_tieu', 'nhan', 'khoa', 'cha', 'don_vi', 'kich_ban', 'vung', 'loai', 'phuong_an_cu', ...ys, 'nguon', 'ghi_chu'], ...ALL.map(s => [s.id, s.topic, s.metric, s.label, s.key, s.parent, s.unit, s.scenario, s.region, s.kind, s.legacy ? 'có' : '', ...ys.map(y => s.values?.[y]), s.src, s.note])]); }
    if (k === 'projects') csv('qhd8-du-an.csv', [['id', 'ten', 'loai', 'mw', 'tinh', 'vung', 'chu_dau_tu', 'tinh_trang', 'moc_mo_hinh', 'phuong_an', 'dieu_kien', 'du_an_me', 'nguon'], ...(P8.projects || []).map(p => [p.id, p.name, p.cat, p.mw, p.province, p.region, p.owner, p.status, p.cod, p.cod_variant, p.condition, p.parent, p.src])]);
    if (k === 'works') csv('qhd8-luoi.csv', [['ten', 'loai', 'kv', 'vung', 'tu', 'den', 'km', 'mva', 'mw', 'mach', 'giai_doan', 'tien_do', 'nguon'], ...((P8.grid || {}).works || []).map(w => [w.name, w.kind, w.voltage_kv, w.region, w.from, w.to, w.km, w.mva, w.mw, w.circuits, w.period, w.cod, w.src])]);
    if (k === 'inventory') csv('qhd8-inventory.csv', [['ma', 'loai', 'chuong', 'tieu_de', 'trang', 'chu_de', 'trang_thai', 'hien_thi_o'], ...I.map(i => [i.id, i.kind, i.chapter, i.title, i.page, i.topic, STATUS[i.status] || i.status, i.where])]);
  });
  draw();
};

function openDoc() {
  const D = P8.doc, I = P8.inventory || [], n = (k, f) => I.filter(i => i.kind === k && f(i)).length;
  if (!dlg) { dlg = el('dialog', 'pp-dialog pp-drawer p8-dlg'); dlg.setAttribute('aria-labelledby', 'p8-dlg-t'); document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
  dlg.innerHTML = `<div class="pp-dlg-head"><div><div class="pp-badges"><span class="pp-badge st-Draft">${esc(D.status)}</span></div><h3 id="p8-dlg-t">Giải thích &amp; căn cứ</h3><div style="font-size:12px;color:#64748B">${esc(D.version)} · ${esc(D.date_label)}</div></div><button type="button" class="pp-close" aria-label="Đóng">×</button></div>
    <div class="pp-dlg-body">
      <section><h4>Hồ sơ</h4><dl class="pp-kv"><dt>Tài liệu</dt><dd>${esc(D.name)}</dd><dt>Đơn vị lập</dt><dd>${esc(D.author)}</dd><dt>Phiên bản</dt><dd>${esc(D.version)} · ${esc(D.date_label)} <small style="color:#64748B">(${esc(D.date_note)})</small></dd><dt>Trạng thái</dt><dd>${esc(D.status)}. Văn bản pháp lý đang hiệu lực: ${esc(D.baseline.label)}.</dd><dt>Kịch bản chính</dt><dd>${esc(D.scenario_text)}</dd><dt>Quy mô</dt><dd>${esc(D.pages)} trang · ${I.filter(i => i.kind === 'table').length} bảng · ${I.filter(i => i.kind === 'figure').length} hình</dd></dl></section>
      <section><h4>Cách đọc số</h4><ul style="margin:0;padding-left:18px"><li>Mọi số lấy từ bảng/hình của hồ sơ; bảng, trang và bảng gốc tra ở tab Dữ liệu hồ sơ.</li><li>Không nội suy giữa các mốc, không gộp kịch bản có giả thiết khác nhau, ô trống giữ trống (không thay bằng 0).</li><li>Mốc “từ năm X, do mô hình chọn”: dự án là ứng viên, mô hình tối ưu chi phí có thể đưa vào từ năm X hoặc muộn hơn — không phải năm vận hành đã cam kết.</li><li>Công suất đặt trong kết quả mô hình là phương án tính toán của dự thảo, khác chỉ tiêu pháp lý đã phê duyệt.</li><li>Tình trạng dự án là ghi nhận tại ngày hồ sơ; mốc vận hành là giả thiết tính toán.</li></ul></section>
      <section><h4>Độ phủ</h4><p style="margin:0">Bảng: ${n('table', i => ['extracted', 'partial'].includes(i.status))}/${n('table', () => true)} đã nạp số · Hình: ${n('figure', i => i.status === 'data')} có số, ${n('figure', i => i.status === 'referenced')} tham chiếu trang · ${(P8.projects || []).length} dự án nguồn · ${((P8.grid || {}).works || []).length} công trình lưới.</p></section>
      ${(P8.gaps || []).length ? `<section><h4>Chưa đọc được / thiếu căn cứ</h4><details><summary>${P8.gaps.length} mục</summary><ul style="padding-left:18px">${P8.gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul></details></section>` : ''}
      ${(P8.checks || []).length ? `<section><h4>Đối chiếu đã làm</h4><details><summary>${P8.checks.length} phép kiểm</summary><ul style="padding-left:18px">${P8.checks.map(g => `<li>${esc(g)}</li>`).join('')}</ul></details></section>` : ''}
    </div>`;
  dlg.querySelector('.pp-close').addEventListener('click', () => dlg.close());
  if (typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal(); else dlg.setAttribute('open', '');
}

window.PowerPlan8 = {mount, openRef, openDoc};
})();
