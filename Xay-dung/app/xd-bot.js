/* Xây dựng · Bức tranh ngành · 04 Đầu tư & khai thác BOT (BOT Infrastructure Monitor), 03/12/2026.
   Lấy từng dự án BOT làm trung tâm: bộ lọc doanh nghiệp, KPI, danh mục, bản đồ, thời hạn, hoạt động, phương án tài chính, vốn, dự án mới.
   Dữ liệu: window.BOT_DATA (data/bot-data.js, do scripts/build_bot_data.py gộp từ data/bot/sources/*.json).
   Quy tắc: không số giả, không nội suy; thiếu dữ liệu thì không vẽ biểu đồ; không cộng trùng dự án; không nhận định đầu tư.
   Mô-đun: XdBot.mount(host) và các bộ vẽ XdBot.charts.* (đăng ký từ xd-bot-*.js). */
(() => {
'use strict';
const D = window.BOT_DATA;
if (!D) { window.XdBot = {mount() { return null; }, charts: {}}; return; }

/* ---------- tiện ích ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const pct = (v, d = 1) => fin(v) ? (v > 0 ? '+' : '') + nf(v, d) + '%' : '—';
const yr = s => { const m = /^(\d{4})/.exec(String(s ?? '')); return m ? +m[1] : null; };
const NOW = new Date(); const NOW_Y = NOW.getFullYear() + (NOW.getMonth() + 1) / 12 - 1 / 24; // năm thập phân, giữa tháng hiện tại

const STATUS = {
  preparing: ['Chuẩn bị đầu tư', '#7fb6ee', 'prep'],
  under_construction: ['Đang xây dựng', '#c9902c', 'build'],
  completed_not_tolling: ['Đã hoàn thành, chưa thu phí', '#9ec06a', 'done'],
  tolling: ['Đang vận hành và thu phí', '#1D2678', 'toll'],
  toll_suspended: ['Tạm dừng thu phí', '#8a93a6', 'grey'],
  being_transferred: ['Đang chuyển nhượng', '#8a93a6', 'grey'],
  transferred: ['Đã chuyển nhượng', '#8a93a6', 'grey'],
  concession_ended: ['Hết thời hạn khai thác', '#8a93a6', 'grey']
};
const STATUS_ORDER = Object.keys(STATUS);
const DTYPE = {contract: 'theo hợp đồng', updated_financial_plan: 'theo phương án tài chính cập nhật', expected: 'dự kiến'};
const REGION = {north: 'Miền Bắc', central: 'Miền Trung', south: 'Miền Nam'};
const PALETTE = ['#1D2678', '#2a9fa3', '#c2703a', '#7b4fb0', '#a8842c', '#d1507b', '#4d8f3a', '#3a6fd1', '#8a6f5a', '#5c6b7a'];
const colorOf = t => (D.companies[t] && D.companies[t].color) || '#6b7486';

/* ---------- chỉ mục dự án ---------- */
const P = new Map(D.projects.map(p => [p.id, p]));
const owners = p => (p.owners || []).filter(o => o.st !== 'transferred_out' && o.st !== 'unknown_hist');
const tickersOf = p => owners(p).map(o => o.t);
const statusOf = p => p.status;
const sourceOf = (m) => { if (!m) return ''; const s = m.src && D.sources[m.src]; return [m.doc || (s && s.title), m.page ? 'tr. ' + m.page : '', m.pub ? 'công bố ' + m.pub : (m.date ? 'số liệu ' + m.date : '')].filter(Boolean).join(' · '); };

/* ---------- trạng thái bộ lọc toàn tab ---------- */
const S = {cos: new Set(), regions: new Set(), status: new Set(), project: '', metric: 'inv', view: 'full', sel: null, tabPanel: 'overview'};
const listeners = [];
const onChange = fn => listeners.push(fn);
let emitting = false;
const emit = () => { if (emitting) return; emitting = true; try { listeners.forEach(f => f()); } finally { emitting = false; } };

function inScope(p) {
  if (S.cos.size && !tickersOf(p).some(t => S.cos.has(t))) return false;
  if (S.regions.size && !S.regions.has(p.region)) return false;
  if (S.status.size && !S.status.has(p.status)) return false;
  if (S.project && p.id !== S.project) return false;
  return true;
}
const scope = () => D.projects.filter(inScope);
// Phần sở hữu của doanh nghiệp đang chọn (chỉ khi có tỷ lệ công bố)
const ownPct = (p, t) => { const o = owners(p).find(x => x.t === t); return o ? (fin(o.econ) ? o.econ : fin(o.direct) ? o.direct : null) : null; };
// Vốn tham gia: nhiều doanh nghiệp cùng chuỗi sở hữu (vd CII qua LGC) không cộng chồng, lấy mức lớn nhất
const capOf = (p) => { const ts = S.cos.size ? [...S.cos] : tickersOf(p); const o = owners(p).filter(x => ts.includes(x.t) && fin(x.cap)); return o.length ? Math.max(...o.map(x => x.cap)) : null; };

/* ---------- số liệu hoạt động: chọn cấp dữ liệu để không cộng trùng ---------- */
// Mỗi (dự án, kỳ) lấy một cấp duy nhất: ưu tiên phạm vi 'project'; nếu không có thì tổng các trạm; không cộng cả hai.
function opsByPeriod(pid, type) {
  const rows = D.ops.filter(o => o.p === pid && o.type === type);
  const per = new Map();
  rows.forEach(o => { if (!per.has(o.per)) per.set(o.per, {proj: null, st: []}); const e = per.get(o.per); if (o.scope === 'project') e.proj = o; else if (o.scope === 'station') e.st.push(o); });
  const out = new Map();
  per.forEach((e, k) => {
    if (e.proj) out.set(k, {traffic: e.proj.traffic, rev: e.proj.rev, vat: e.proj.vat, plan: e.proj.plan, planVer: e.proj.planVer, level: 'project', rows: [e.proj]});
    else if (e.st.length) {
      const sum = key => e.st.every(r => fin(r[key])) ? e.st.reduce((s, r) => s + r[key], 0) : null;
      out.set(k, {traffic: sum('traffic'), rev: sum('rev'), vat: e.st[0].vat, plan: sum('plan'), planVer: e.st[0].planVer, level: 'station', rows: e.st});
    }
  });
  return out;
}
const periodsOf = type => [...new Set(D.ops.filter(o => o.type === type).map(o => o.per))].sort();

/* ---------- tooltip dùng chung ---------- */
let tip;
function ensureTip(root) {
  tip = el('div', 'xb-tip'); tip.hidden = true; tip.setAttribute('role', 'tooltip'); root.append(tip);
  root.addEventListener('pointerover', e => { const n = e.target.closest('[data-xbtip]'); if (n) showTip(n, n.getAttribute('data-xbtip'), root); });
  root.addEventListener('pointermove', e => { const n = e.target.closest('[data-xbtip]'); if (n && n.dataset.xbfollow) placeTip(root, e.clientX, e.clientY); });
  root.addEventListener('pointerout', e => { if (e.target.closest('[data-xbtip]')) tip.hidden = true; });
  root.addEventListener('focusin', e => { const n = e.target.closest('[data-xbtip]'); if (n) showTip(n, n.getAttribute('data-xbtip'), root); });
  root.addEventListener('focusout', () => { tip.hidden = true; });
}
function showTip(target, html, root) {
  tip.innerHTML = html; tip.hidden = false;
  const r = target.getBoundingClientRect(); placeTip(root, r.left + r.width / 2, r.top, true);
}
function placeTip(root, cx, cy, above) {
  const rr = root.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  let x = cx - rr.left - w / 2; x = Math.max(4, Math.min(x, rr.width - w - 4));
  let y = above ? cy - rr.top - h - 8 : cy - rr.top - h - 14; if (y < 0) y = (above ? cy - rr.top + 24 : cy - rr.top + 18);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const tipRows = rows => rows.filter(r => r && r[1] != null && r[1] !== '').map(([k, v]) => `<span><em>${esc(k)}:</em> ${esc(v)}</span>`).join('');

/* ---------- phần chung: tiêu đề mục, thẻ ---------- */
const sec = (num, title, sub) => { const s = el('section', 'xb-sec'); s.id = 'xb-' + num.replace('.', '-'); s.append(el('h3', 'xf-q', `<span class="xm-n">${esc(num)}</span>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}`)); return s; };
const card = (title, o = {}) => { const c = el('div', 'card xb-card' + (o.cls ? ' ' + o.cls : '')); if (title) c.append(el('div', 'chart-title', esc(title))); if (o.sub) c.append(el('div', 'chart-sub', esc(o.sub))); return c; };
const caption = (c, txt) => { if (txt) c.append(el('div', 'xb-cap', txt)); };
const srcLine = (c, txt) => { if (txt) c.append(el('div', 'pw-src', 'Nguồn: ' + esc(txt))); };
const segBar = (opts, cur, onPick, label) => {
  const g = el('div', 'xf-seg xb-seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', label || '');
  opts.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === cur)); b.addEventListener('click', () => { g.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b))); onPick(k); }); g.append(b); });
  return g;
};
const emptyNote = (txt) => el('div', 'xb-empty', esc(txt));

/* ---------- Asset Detail Panel ---------- */
let panelEl, panelBody;
function openPanel(pid, tab) {
  S.sel = pid; if (tab) S.tabPanel = tab; emit(); renderPanel();
}
function closePanel() { S.sel = null; emit(); renderPanel(); }
function renderPanel() {
  if (!panelEl) return;
  const p = S.sel && P.get(S.sel);
  panelEl.hidden = !p;
  document.documentElement.classList.toggle('xb-panel-open', !!p);
  if (!p) return;
  const tabs = [['overview', 'Tổng quan'], ['ops', 'Hoạt động'], ['cap', 'Nguồn vốn']];
  const st = STATUS[p.status] || ['', '#8a93a6'];
  panelEl.innerHTML = `<div class="xb-p-head"><div><small>Dự án BOT</small><h4>${esc(p.name)}</h4><span class="xb-chip" style="--c:${st[1]}">${esc(st[0])}</span></div><button type="button" class="xb-x" aria-label="Đóng">×</button></div>
    <div class="xb-p-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" data-ptab="${k}" aria-selected="${S.tabPanel === k}">${t}</button>`).join('')}</div>
    <div class="xb-p-body"></div>`;
  panelBody = panelEl.querySelector('.xb-p-body');
  const fn = {overview: panelOverview, ops: panelOps, cap: panelCap}[S.tabPanel];
  panelBody.innerHTML = fn(p);
}
const kv = rows => { const r = rows.filter(x => x[1] != null && x[1] !== '' && x[1] !== '—'); return r.length ? `<dl class="xb-kv">${r.map(([k, v, m]) => `<div><dt>${esc(k)}</dt><dd>${v}${m ? `<small>${esc(m)}</small>` : ''}</dd></div>`).join('')}</dl>` : ''; };
function panelOverview(p) {
  const own = owners(p).map(o => `<li><b style="color:${colorOf(o.t)}">${esc(o.t)}</b> ${[fin(o.direct) ? 'trực tiếp ' + nf(o.direct, 2).replace(/,00$/, '') + '%' : '', fin(o.indirect) ? 'gián tiếp ' + nf(o.indirect, 2).replace(/,00$/, '') + '%' : '', !fin(o.direct) && !fin(o.indirect) && fin(o.econ) ? 'quyền lợi kinh tế ' + nf(o.econ, 2).replace(/,00$/, '') + '%' : '', fin(o.cap) ? 'vốn tham gia ' + nf(o.cap, 0) + ' tỷ đồng' : '', o.role && o.role !== 'owner' ? ({contractor_only: 'chỉ thi công', operator_only: 'chỉ vận hành'}[o.role] || '') : ''].filter(Boolean).join(' · ') || '<span class="xb-na">chưa công bố tỷ lệ</span>'}</li>`).join('');
  const term = (p.tollStart || p.tollEnd) ? `${p.tollStart ? esc(p.tollStart) : '?'} – ${p.tollEnd ? esc(p.tollEnd) : '?'}` : '';
  return kv([
    ['Pháp nhân dự án', esc(p.co || '')], ['Vị trí', esc([p.route, p.prov].filter(Boolean).join(' · '))],
    ['Chiều dài tuyến', fin(p.km) ? nf(p.km, 1) + ' km' : ''],
    ['Tổng mức đầu tư', fin(p.inv) ? nf(p.inv, 0) + ' tỷ đồng' : '', p.invDate ? 'tại ' + p.invDate + ' · toàn dự án' : 'toàn dự án'],
    ['Thời gian khai thác', term, p.dtype ? DTYPE[p.dtype] : ''],
    ['Doanh nghiệp liên quan', own ? `<ul class="xb-own">${own}</ul>` : '']
  ]) + sourceBlock(p) + updatesBlock(p);
}
function sourceBlock(p) {
  const m = p.m || {}; const keys = ['inv', 'tollEnd', 'tollStart'].filter(k => m[k]);
  const lines = keys.map(k => sourceOf(m[k])).filter(Boolean);
  return lines.length ? `<p class="xb-src">Nguồn: ${[...new Set(lines)].map(esc).join('; ')}</p>` : '';
}
function panelOps(p) {
  const out = [];
  const y = opsByPeriod(p.id, 'year'), q = opsByPeriod(p.id, 'quarter'), ytd = opsByPeriod(p.id, 'ytd'), mo = opsByPeriod(p.id, 'month');
  const last = (m) => { const ks = [...m.keys()].sort(); return ks.length ? [ks[ks.length - 1], m.get(ks[ks.length - 1])] : null; };
  [['Năm', last(y)], ['Quý', last(q)], ['Lũy kế', last(ytd)], ['Tháng', last(mo)]].forEach(([lab, l]) => {
    if (!l) return; const [k, v] = l; const per = fin(v.rev) && fin(v.traffic) && v.traffic > 0 ? v.rev * 1e9 / v.traffic : null;
    out.push([`${lab} ${k}`, [fin(v.rev) ? nf(v.rev, 1) + ' tỷ đồng' + (v.vat === 'incl_vat' ? ' (gồm VAT)' : v.vat === 'excl_vat' ? ' (chưa VAT)' : '') : '', fin(v.traffic) ? nf(v.traffic, 0) + ' lượt xe' : '', fin(per) ? nf(per, 0) + ' đồng/lượt' : '', fin(v.plan) && fin(v.rev) && v.plan > 0 ? 'đạt ' + nf(v.rev / v.plan * 100, 1) + '% phương án' : ''].filter(Boolean).join(' · ')]);
  });
  return out.length ? kv(out) + '<p class="xb-src">Doanh thu và lưu lượng ở cấp dự án hoặc cộng các trạm của dự án (không cộng hai cấp). Số toàn dự án, không phải doanh thu hợp nhất.</p>' : '<p class="xb-na">Chưa công bố số hoạt động cho dự án này.</p>';
}
/* ---- Cơ cấu vốn bổ sung 15/12/2026 (D.cap, D.capex, D.updates): hiển thị từng bản ghi, không cộng chéo giữa các lớp ---- */
const dmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : (s ? String(s) : ''); };
const bn = v => fin(v) ? nf(v, v % 1 ? 2 : 0) + ' tỷ đồng' : '—';
const VERIFY = {
  primary_html_verified: 'nguồn sơ cấp, đã đối chiếu trang',
  verified_government_index_and_pdf_reproduction_visual: 'đã đối chiếu chỉ mục chính phủ và bản PDF',
  verified_original_pdf_visual: 'đã xem bản PDF gốc',
  primary_pdf_visually_verified: 'nguồn sơ cấp, đã xem bản PDF',
  'primary_indexed_text_crosschecked_full_secondary; primary_pdf_open_unavailable': 'đối chiếu bản chỉ mục nguồn sơ cấp với nguồn thứ cấp đầy đủ; chưa mở được PDF gốc',
  'full_text; government_institute_republication_of_transport_press': 'toàn văn; viện nghiên cứu nhà nước đăng lại từ báo ngành giao thông',
  full_primary_pdf_text: 'toàn văn PDF nguồn sơ cấp',
  'full_text; government_institute_republication_of_investment_press': 'toàn văn; viện nghiên cứu nhà nước đăng lại từ báo đầu tư',
  verified_full_text_corroborated_by_official_index: 'toàn văn, khớp chỉ mục chính thức',
  verified_full_text: 'đã đọc toàn văn',
  verified_full_html: 'đã đọc toàn văn trang'
};
const verifyTxt = v => v ? (VERIFY[v] || String(v).replace(/_/g, ' ')) : '';
function srcRefs(ids, loc, extra) {
  const links = (ids || []).map(k => { const s = D.sources && D.sources[k]; if (!s) return esc(k); const t = esc(s.title || k); return s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${t}</a>` : t; });
  const pubs = [...new Set((ids || []).map(k => D.sources && D.sources[k] && D.sources[k].publication_date).filter(Boolean))];
  const parts = [links.join('; '), loc ? 'trang/mục: ' + esc(loc) : '', ...((extra && extra.parts) || [])];
  if (extra && extra.pub) parts.push('công bố ' + esc(dmy(extra.pub)));
  else if (pubs.length) parts.push('công bố ' + pubs.map(x => esc(dmy(x))).join(', '));
  if (extra && extra.period) parts.push('kỳ ' + esc(String(extra.period).replace(/^before_/, 'trước ').replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1')));
  if (extra && extra.verify) parts.push('kiểm chứng: ' + esc(verifyTxt(extra.verify)));
  return `<p class="xb-cp-src">Nguồn: ${parts.filter(Boolean).join(' · ')}</p>`;
}
const CAP_GROUPS = [
  ['financial_plan', 'Phương án tài chính'],
  ['realized_funding_inputs', 'Vốn đã thực hiện (đầu vào dự phóng của DN)'],
  ['audit_reported_funding_snapshot', 'Vốn đã thực hiện (đầu vào dự phóng của DN)'],
  ['credit_facility', 'Hạn mức tín dụng và vốn đã góp'],
  ['debt_balance', 'Số dư tài trợ'],
  ['spv_paid_charter_capital', 'Vốn điều lệ thực góp doanh nghiệp dự án'],
  ['issuer_estimate', 'Ước tính của doanh nghiệp']
];
function capBadge(r) {
  if (r.kind !== 'financial_plan') return '';
  if (r.id === 'V08') return '<span class="xb-cp-b xb-cp-old">Pháp nhân cũ</span>';
  if (r.use === 'current_disclosed_plan') return '<span class="xb-cp-b xb-cp-cur">Hiện hành</span>';
  return `<span class="xb-cp-b xb-cp-old">Lịch sử · phiên bản ${esc(dmy(r.planDate || r.period) || '—')}</span>`;
}
function capRecord(r) {
  const rows = [
    ['Tổng nguồn vốn / TMĐT của phương án', r.total], ['Vốn nhà nước', r.state], ['Vốn chủ sở hữu', r.equity], ['Vốn vay', r.debt],
    ['Vốn vay và vốn khác (gộp)', r.debtOther], ['Vốn BCC', r.bcc], ['Vốn khác', r.other],
    ['Vốn nhà đầu tư/BOT (tổng phụ, đã gồm CSH, không cộng thêm)', r.investor],
    ['Hạn mức tín dụng', r.limit], ['Vốn chủ đã góp', r.paidEq], ['Mục tiêu vốn chủ', r.eqTarget], ['Tổng tham chiếu', r.totalRef],
    ['Dư nợ ngân hàng', r.outBank], ['Dư nợ BCC', r.outBcc], ['Dư nợ trái phiếu', r.outBonds],
    ['Vốn điều lệ thực góp', r.charter], ['Ước tính dư nợ BCC (ước tính của DN)', r.est]
  ];
  const keys = {total: 1, state: 1, equity: 1, debt: 1, debtOther: 1, bcc: 1, other: 1};
  const show = rows.filter((x, i) => r.kind === 'financial_plan' ? i < 8 : i >= 8 || i === 0 && fin(x[1])).filter(x => fin(x[1]) || (r.kind === 'financial_plan' && x[0].startsWith('Vốn nhà đầu tư')));
  const nullRows = r.kind === 'financial_plan' ? rows.slice(0, 8).filter(x => !fin(x[1]) && /chủ sở hữu|Vốn vay$|Vốn nhà nước/.test(x[0])) : [];
  const dl = [...show, ...nullRows].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${bn(v)}</dd></div>`).join('');
  const meta = [r.entity ? 'Pháp nhân: ' + r.entity : '', r.scope ? 'Phạm vi: ' + r.scope : '', r.status ? 'Đối chiếu số: ' + (CAP_STATUS[r.status] || String(r.status).replace(/_/g, ' ')) : '', r.lenders ? 'Bên cho vay: ' + (Array.isArray(r.lenders) ? r.lenders.join(', ') : r.lenders) : '', r.creditDate ? 'Ngày hạn mức: ' + dmy(r.creditDate) : '', r.totalQual ? 'Ghi chú tổng: ' + r.totalQual : ''].filter(Boolean);
  const sp = Array.isArray(r.stateParts) && r.stateParts.length ? `<table class="xb-cp-tb"><caption>Cấu phần vốn nhà nước${fin(r.state) ? ' (tổng ' + nf(r.state, 2) + ' tỷ đồng)' : ''}</caption><tbody>${r.stateParts.map(x => `<tr><td>${esc(x.component)}${x.use ? `<small>${esc(x.use)}</small>` : ''}</td><td>${bn(x.value)}</td></tr>`).join('')}</tbody></table>` : '';
  const rnd = fin(r.round) && r.round !== 0 ? `<p class="xb-cp-note">Chênh làm tròn ${nf(r.round, 2)} tỷ đồng giữa chính văn và phụ lục QĐ397; giữ nguyên số theo nguồn.</p>` : '';
  const stackNote = r.kind === 'financial_plan' && fin(r.investor) && !fin(r.equity) && !fin(r.debt) ? '<p class="xb-cp-note">Vốn nhà đầu tư/BOT: chưa xác minh tách CSH/vay theo phương án này.</p>' : '';
  return `<article class="xb-cp-rec"><header><b>${esc(r.id || '')}</b> ${capBadge(r)}${r.periodLabel || r.period ? `<span class="xb-cp-per">${esc(r.periodLabel || dmy(r.period))}</span>` : ''}</header>${dl ? `<dl class="xb-cp-dl">${dl}</dl>` : ''}${sp}${stackNote}${rnd}${meta.length ? `<p class="xb-cp-meta">${meta.map(esc).join(' · ')}</p>` : ''}${r.note ? `<p class="xb-cp-note">${esc(r.note)}</p>` : ''}${srcRefs(r.src, r.loc, {pub: r.disclosed, period: r.period, verify: r.verify})}</article>`;
}
const CAP_STATUS = {
  investor_funding_not_split: 'vốn nhà đầu tư chưa tách CSH/vay',
  disclosed_components_reconcile: 'các cấu phần công bố khớp tổng',
  issuer_inputs_reconcile_not_audited_in_this_document: 'số doanh nghiệp tự công bố khớp nhau, tài liệu này không phải kiểm toán',
  rounded_components_not_exactly_equal: 'cấu phần làm tròn, không khớp tuyệt đối với tổng',
  investor_total_contains_equity_do_not_stack_both: 'vốn nhà đầu tư đã gồm CSH, không cộng chồng',
  reported_total_missing_do_not_normalize_to_100_percent: 'nguồn không công bố tổng, không quy về 100%'
};
function capexBlock(p) {
  const list = (Array.isArray(D.capex) ? D.capex : D.capex ? [D.capex] : []).filter(x => (x.p || x.project_id) === p.id);
  return list.map(c => {
    const comps = c.cost_components_bn || c.components || [];
    const tot = c.total_bn ?? c.total;
    const note = c.notes || c.note || '';
    return `<section class="xb-cp-grp"><h5>Chi phí đầu tư (phía sử dụng vốn, không cộng vào nguồn vốn)</h5><table class="xb-cp-tb"><tbody>${comps.map(x => `<tr><td>${esc(x.component)}${/dự phòng/i.test(x.component) && x.value === 0 ? '<small>Bằng 0 do nguồn ghi trực tiếp</small>' : ''}${/lãi vay/i.test(x.component) ? '<small>Tạm tính</small>' : ''}</td><td>${bn(x.value)}</td></tr>`).join('')}${fin(tot) ? `<tr class="xb-cp-tot"><td>Tổng chi phí đầu tư đã duyệt</td><td>${bn(tot)}</td></tr>` : ''}</tbody></table>${note ? `<p class="xb-cp-note">${esc(note)}</p>` : ''}${(c.p || c.project_id) === 'chuoi-ham-deo-ca' ? '<p class="xb-cp-note">Chính văn và phụ lục QĐ397 lệch 0,01 tỷ đồng giữa phần BOT và trái phiếu Chính phủ (14.127,27/3.506,62 so với 14.127,26/3.506,63); dùng số chính văn.</p>' : ''}${srcRefs(c.source_ids || c.src, c.page ? 'tr. ' + c.page : c.loc, {pub: c.version_date, verify: c.verify || c.verification_status})}</section>`;
  }).join('');
}
function panelCap(p) {
  const recs = (D.cap || []).filter(r => r.p === p.id);
  const f = D.fin.filter(x => x.p === p.id).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const n = (v, lab) => fin(v) ? [lab, nf(v, 0) + ' tỷ đồng'] : [lab, ''];
  const base = f ? kv([['Thời điểm', esc(dmy(f.date))], n(f.total, 'Tổng mức đầu tư'), n(f.state, 'Vốn nhà nước'), n(f.equity, 'Vốn chủ sở hữu'), n(f.debtOther, 'Vốn vay và vốn khác'), n(f.unclass, 'Vốn chưa tách chi tiết'), n(f.out, 'Dư nợ thực tế'), n(f.committed, 'Hạn mức tín dụng cam kết'), n(f.disb, 'Đã giải ngân')]) : '';
  if (!recs.length && !f) return '<p class="xb-na">Chưa công bố cơ cấu vốn cho dự án này.</p>';
  let html = '';
  const seen = new Set();
  CAP_GROUPS.forEach(([kind, title]) => {
    if (seen.has(title)) return; seen.add(title);
    const kinds = CAP_GROUPS.filter(g => g[1] === title).map(g => g[0]);
    let rs = recs.filter(r => kinds.includes(r.kind));
    if (!rs.length) return;
    if (kinds[0] === 'financial_plan') rs = rs.slice().sort((a, b) => (b.use === 'current_disclosed_plan') - (a.use === 'current_disclosed_plan') || String(b.planDate || b.period || '').localeCompare(String(a.planDate || a.period || '')));
    const hint = kind === 'issuer_estimate' ? '<p class="xb-cp-note">Số ước tính của doanh nghiệp, không phải số thực tế.</p>' : kind === 'credit_facility' ? '<p class="xb-cp-note">Hạn mức tín dụng khác dư nợ; không cộng hạn mức với dư nợ.</p>' : kind === 'spv_paid_charter_capital' ? '<p class="xb-cp-note">Vốn điều lệ thực góp của doanh nghiệp dự án khác vốn chủ sở hữu trong phương án tài chính.</p>' : '';
    html += `<section class="xb-cp-grp"><h5>${esc(title)}</h5>${hint}${rs.map(capRecord).join('')}</section>`;
  });
  const cx = capexBlock(p);
  if (base) {
    const same = recs.length > 0;
    html += `<section class="xb-cp-grp"><h5>${same ? 'Dữ liệu nền 03/12/2026 (đối chiếu)' : 'Cơ cấu vốn đã công bố'}</h5>${base}</section>`;
  }
  return html + cx;
}
function updatesBlock(p) {
  const out = [];
  const ups = (D.updates || []).filter(u => (u.p || u.project_id) === p.id);
  if (p.invNote) out.push(['Phạm vi TMĐT', esc(p.invNote), '']);
  (p.invVersions || []).forEach(v => out.push(['Phiên bản TMĐT', `${bn(v.total)} theo hợp đồng ký ${esc(dmy(v.date))}`, v.note || '', srcRefs(v.src ? [v.src] : [], '', {})]));
  ups.forEach(u => {
    const sid = u.source_id || u.src;
    const sr = srcRefs(sid ? [sid] : [], u.source_page, {pub: u.source_publication_date, verify: u.verification_status, period: ''});
    const bits = [];
    if (u.construction_start_actual) bits.push('Khởi công ' + dmy(u.construction_start_actual) + ' (thực tế)');
    if (u.operation_expected) bits.push('Khai thác ' + String(u.operation_expected).toLowerCase() + (u.operation_date_type === 'forecast' ? ' (dự kiến)' : ''));
    if (fin(u.length_km)) bits.push('Chiều dài ' + nf(u.length_km, 3).replace(/,?0+$/, '') + ' km');
    if (fin(u.total_planned_approx)) bits.push('TMĐT khoảng ' + bn(u.total_planned_approx));
    if (fin(u.total) && !(p.invVersions || []).length) bits.push('TMĐT ' + bn(u.total));
    out.push(['Cập nhật 15/12/2026', esc(bits.join(' · ') || String(u.record_type || '').replace(/_/g, ' ')), u.notes || u.note || '', sr]);
  });
  if (!out.length) return '';
  return `<section class="xb-cp-grp"><h5>Cập nhật bổ sung</h5>${out.map(([k, v, m, s]) => `<div class="xb-cp-up"><b>${esc(k)}:</b> ${v}${m ? `<small>${esc(m)}</small>` : ''}${s || ''}</div>`).join('')}</section>`;
}

/* ---------- Bộ chọn doanh nghiệp + bộ lọc ---------- */
const CORE = ['HHV', 'CII', 'CTI', 'LGC', 'HUT', 'HTI', 'VCG'];
function selector(host) {
  const root = el('div', 'xb-sel');
  const has = t => D.projects.some(p => tickersOf(p).includes(t));
  const core = CORE.filter(has), others = D.companyOrder.filter(t => !CORE.includes(t) && has(t));
  const chips = el('div', 'xb-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Doanh nghiệp');
  const mk = (key, label, color, count, title) => `<button type="button" class="xb-chip-b" data-co="${esc(key)}" aria-pressed="false" style="--c:${color}"${title ? ` title="${esc(title)}"` : ''}>${esc(label)}${count != null ? `<em>${count}</em>` : ''}</button>`;
  const cnt = ts => D.projects.filter(p => tickersOf(p).some(t => ts.includes(t))).length;
  chips.innerHTML = mk('', 'Toàn ngành', '#1D2678', null) + core.map(t => mk(t, t, colorOf(t), cnt([t]))).join('') + (others.length ? mk('__other', 'Khác', '#5c6b7a', cnt(others), others.join(', ')) : '');
  const filt = el('div', 'xb-filters');
  const regs = Object.entries(REGION).filter(([k]) => D.projects.some(p => p.region === k));
  const stats = STATUS_ORDER.filter(k => D.projects.some(p => p.status === k));
  filt.innerHTML = `<div class="xb-f"><label>Khu vực</label><div class="xb-ms" data-f="regions">${regs.map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="false">${t}</button>`).join('')}</div></div>
    <div class="xb-f"><label>Trạng thái dự án</label><div class="xb-ms" data-f="status">${stats.map(k => `<button type="button" data-v="${k}" aria-pressed="false" style="--c:${STATUS[k][1]}">${STATUS[k][0]}</button>`).join('')}</div></div>
    <div class="xb-f xb-f-proj"><label for="xb-proj">Dự án</label><select id="xb-proj"><option value="">Tất cả dự án</option></select></div>
    <button type="button" class="xb-reset" hidden>Đặt lại</button>`;
  root.append(chips, filt);
  const projSel = filt.querySelector('#xb-proj');
  function refresh() {
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.co === '' ? S.cos.size === 0 : b.dataset.co === '__other' ? others.length > 0 && others.every(t => S.cos.has(t)) : S.cos.has(b.dataset.co))));
    filt.querySelectorAll('.xb-ms').forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(S[g.dataset.f].has(b.dataset.v)))));
    const cur = S.project; const list = D.projects.filter(p => (!S.cos.size || tickersOf(p).some(t => S.cos.has(t))) && (!S.regions.size || S.regions.has(p.region)) && (!S.status.size || S.status.has(p.status)));
    projSel.innerHTML = '<option value="">Tất cả dự án</option>' + list.map(p => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
    if (cur && !list.some(p => p.id === cur)) { S.project = ''; projSel.value = ''; }
    filt.querySelector('.xb-reset').hidden = !(S.cos.size || S.regions.size || S.status.size || S.project);
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('[data-co]'); if (!b) return; const k = b.dataset.co;
    if (k === '') S.cos.clear(); else if (k === '__other') { const all = others.every(t => S.cos.has(t)); others.forEach(t => all ? S.cos.delete(t) : S.cos.add(t)); } else if (S.cos.has(k)) S.cos.delete(k); else S.cos.add(k);
    S.project = ''; emit();
  });
  filt.addEventListener('click', e => {
    const b = e.target.closest('.xb-ms button'); if (b) { const set = S[b.parentElement.dataset.f]; set.has(b.dataset.v) ? set.delete(b.dataset.v) : set.add(b.dataset.v); S.project = ''; emit(); return; }
    if (e.target.closest('.xb-reset')) { S.cos.clear(); S.regions.clear(); S.status.clear(); S.project = ''; emit(); }
  });
  projSel.addEventListener('change', () => { S.project = projSel.value; emit(); if (S.project) openPanel(S.project, 'overview'); });
  onChange(refresh); refresh();
  host.append(root);
}

/* ---------- KPI ---------- */
function kpiStrip(host) {
  const strip = el('div', 'xb-kpis'); host.append(strip);
  function latestRev(list) {
    // doanh thu thu phí kỳ năm gần nhất có đủ số cho mọi dự án trong tập đang xét; mỗi dự án một cấp dữ liệu
    const years = periodsOf('year').filter(k => /^\d{4}$/.test(k)).sort().reverse();
    for (const y of years) {
      let sum = 0, n = 0, vat = new Set(), prev = 0, hasPrev = true;
      list.forEach(p => { const m = opsByPeriod(p.id, 'year'); const r = m.get(y); if (r && fin(r.rev)) { sum += r.rev; n++; vat.add(r.vat); const q = m.get(String(+y - 1)); if (q && fin(q.rev)) prev += q.rev; else hasPrev = false; } });
      if (n) return {y, sum, n, vat, yoy: hasPrev && prev > 0 ? (sum / prev - 1) * 100 : null, total: list.length};
    }
    return null;
  }
  function latestTraffic(list) {
    const years = periodsOf('year').filter(k => /^\d{4}$/.test(k)).sort().reverse();
    for (const y of years) {
      let sum = 0, n = 0, prev = 0, hasPrev = true;
      list.forEach(p => { const m = opsByPeriod(p.id, 'year'); const r = m.get(y); if (r && fin(r.traffic)) { sum += r.traffic; n++; const q = m.get(String(+y - 1)); if (q && fin(q.traffic)) prev += q.traffic; else hasPrev = false; } });
      if (n) return {y, sum, n, yoy: hasPrev && prev > 0 ? (sum / prev - 1) * 100 : null, total: list.length};
    }
    return null;
  }
  function render() {
    const L = scope();
    const tolling = L.filter(p => p.status === 'tolling');
    const building = L.filter(p => ['under_construction', 'preparing', 'completed_not_tolling'].includes(p.status));
    const inv = L.filter(p => fin(p.inv)); // mỗi dự án đúng một lần
    const debt = L.map(p => D.fin.filter(x => x.p === p.id && fin(x.out)).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]).filter(Boolean);
    const rev = latestRev(L.filter(p => p.status === 'tolling' || true)), trf = latestTraffic(L);
    const cells = [];
    cells.push(['Dự án đang thu phí', nf(tolling.length), 'dự án', 'hiện tại', null]);
    if (inv.length && inv.length / Math.max(1, L.length) >= .25) cells.push(['Tổng mức đầu tư danh mục', nf(inv.reduce((s, p) => s + p.inv, 0)), 'tỷ đồng', `${inv.length}/${L.length} dự án có số · toàn dự án, không phải vốn doanh nghiệp`, null]);
    if (rev) cells.push(['Doanh thu thu phí', nf(rev.sum), 'tỷ đồng', `năm ${rev.y} · ${rev.n}/${rev.total} dự án có số${rev.vat.size === 1 ? ([...rev.vat][0] === 'incl_vat' ? ' · gồm VAT' : [...rev.vat][0] === 'excl_vat' ? ' · chưa VAT' : '') : ' · cơ sở VAT khác nhau'}`, rev.yoy]);
    if (trf) cells.push(['Lưu lượng phương tiện', nf(trf.sum / 1e6, 1), 'triệu lượt', `năm ${trf.y} · ${trf.n}/${trf.total} dự án có số · lượt qua trạm`, trf.yoy]);
    cells.push(['Dự án đang đầu tư', nf(building.length), 'dự án', 'chuẩn bị, đang xây dựng, chưa thu phí', null]);
    if (debt.length && debt.length / Math.max(1, L.length) >= .25) cells.push(['Tổng dư nợ dự án', nf(debt.reduce((s, f) => s + f.out, 0)), 'tỷ đồng', `${debt.length}/${L.length} dự án có số · dư nợ dự án, không phải nợ vay hợp nhất`, null]);
    strip.innerHTML = cells.slice(0, 6).map(([t, v, u, k, y]) => `<div class="xb-kpi"><small>${esc(t)}</small><b>${esc(v)}<span>${esc(u)}</span></b><i>${esc(k)}</i>${fin(y) ? `<em class="${y >= 0 ? 'up' : 'dn'}">${pct(y)} so với cùng kỳ</em>` : ''}</div>`).join('');
  }
  onChange(render); render();
}

/* ---------- mount ---------- */
const charts = {};
function mount(host) {
  const root = el('div', 'xb-root'); host.append(root); ensureTip(root);
  panelEl = el('aside', 'xb-panel'); panelEl.hidden = true; panelEl.setAttribute('aria-label', 'Chi tiết dự án');
  panelEl.addEventListener('click', e => { const t = e.target.closest('[data-ptab]'); if (t) { S.tabPanel = t.dataset.ptab; renderPanel(); return; } if (e.target.closest('.xb-x')) closePanel(); });
  selector(root); kpiStrip(root);
  const ctx = {S, D, P, el, esc, fin, nf, pct, yr, NOW_Y, STATUS, STATUS_ORDER, DTYPE, REGION, PALETTE, colorOf, owners, tickersOf, scope, ownPct, capOf, opsByPeriod, periodsOf, sourceOf, verifyTxt,
    sec, card, caption, srcLine, segBar, emptyNote, tipRows, onChange, emit, openPanel, closePanel};
  // Mục có fold=true (danh mục, bản đồ, thời hạn) gom vào một khối gập, đóng mặc định, đặt tại vị trí mục fold đầu tiên.
  let fold = null;
  Object.values(charts).sort((a, b) => a.order - b.order).forEach(c => {
    const n = c.build(ctx, root); if (!n) return;
    if (!c.fold) { root.append(n); return; }
    if (!fold) {
      fold = el('details', 'research-fold xb-fold'); fold.id = 'xb-fold'; fold.append(el('summary', '', 'Danh mục dự án và bản đồ')); root.append(fold);
      fold.addEventListener('toggle', () => { if (fold.open) { fold.querySelectorAll('.xb-sec').forEach(x => x.dispatchEvent(new Event('xb-fold-open'))); window.dispatchEvent(new Event('xb-show')); window.dispatchEvent(new Event('resize')); } });
    }
    fold.append(n);
  });
  root.append(panelEl);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.sel) closePanel(); });
  emit();
  return root;
}
window.XdBot = {mount, charts, register(name, order, build, fold) { charts[name] = {order, build, fold: !!fold}; }, state: S};
})();
