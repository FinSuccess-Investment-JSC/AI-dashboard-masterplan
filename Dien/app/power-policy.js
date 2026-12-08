/* Điện · tab Policy / Tax / Trade — cẩm nang cơ chế ngành điện (cập nhật 13/11/2026).
   Sơ đồ khung → 4 tab theo vòng đời dự án (Quy hoạch & Đầu tư → Giá điện & Hợp đồng → Điều độ & Thị trường → Thuế & Môi trường)
   → mỗi module theo khuôn A–G (câu hỏi, hiểu nhanh, cơ chế vận hành, quy định hiện hành, hàm ý kinh tế, ai chịu tác động, nguồn pháp lý)
   → phần Tra cứu (ma trận văn bản – doanh nghiệp). Nội dung, tham số lấy từ data/power-policy.js (window.POWER_POLICY);
   văn bản mới chỉ cần sửa data/power-policy.json. Từ 25/11/2026 nằm ở Bức tranh ngành › 06 Chính sách (?section=policy#mt2; link cũ #mt4 tự chuyển); nhóm đang mở lưu ở ?policy=&m=. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'power') return;
const P = window.POWER_POLICY, root = document.getElementById('power-policy');
if (!root || !P) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const sg = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d);
const dmy = s => !s ? '' : /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : /^\d{4}-\d{2}$/.test(s) ? s.slice(5, 7) + '/' + s.slice(0, 4) : s;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const link = (url, text) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } }};
const GL = P.glossary || {};
// Thuật ngữ trong chuỗi dữ liệu viết dạng [[Qc]] → tooltip giải thích.
const rich = s => esc(s).replace(/\[\[([^\]]+)\]\]/g, (_, t) => GL[t] ? `<abbr class="pp-term" tabindex="0" data-tip="${esc(GL[t])}">${esc(t)}</abbr>` : esc(t));
const groups = Object.fromEntries((P.groups || []).map(g => [g.id, g]));
const techs = Object.fromEntries((P.technologies || []).map(t => [t.id, t]));
const policies = P.policies || [];
const byId = Object.fromEntries(policies.map(p => [p.policy_id, p]));
const STATUS = ['Draft', 'Issued', 'Effective', 'Expired', 'Superseded'];
const DIR = {Positive: 'Tích cực', Negative: 'Tiêu cực', Mixed: 'Trái chiều', Uncertain: 'Chưa rõ'};
// Nhãn tiếng Việt cho trạng thái pháp lý (giá trị trong JSON giữ nguyên tiếng Anh để build kiểm).
const ST_VI = {Draft: 'Dự thảo', Issued: 'Đã ban hành', Effective: 'Có hiệu lực', Expired: 'Hết hiệu lực', Superseded: 'Đã bị thay thế'};
const LEVEL = {High: 'Cao', Medium: 'Trung bình', Low: 'Thấp', nq: 'Chưa định lượng'};
const HORIZON = {short: 'Ngắn hạn (≤12 tháng)', medium: 'Trung hạn (1–3 năm)', long: 'Dài hạn (>3 năm)'};
const ETYPE = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng', none: 'Chưa xác nhận'};
const DRIVER = {revenue: 'Doanh thu', cost: 'Chi phí', capex: 'Vốn đầu tư', cashflow: 'Dòng tiền', receivables: 'Phải thu', volume: 'Sản lượng'};
const badge = (cls, text, title) => `<span class="pp-badge ${cls}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`;
const levelOf = p => p.impact_level && LEVEL[p.impact_level] ? p.impact_level : 'nq';
const yearOf = p => (p.effective_date || p.issue_date || '').slice(0, 4);
const chips = list => (list || []).map(c => `<span class="pp-chip t-${esc(c.type || 'none')}" title="${esc(ETYPE[c.type] || '')}${c.note ? ': ' + esc(c.note) : ''}">${esc(c.ticker)}</span>`).join('');
const srcLine = (sources, checked) => {
  const s = (sources || []).map(x => link(x.url, x.label)).join(' · ');
  return s ? `<div class="pp-src">Nguồn: ${s}${checked ? ` · kiểm ${dmy(checked)}` : ''}</div>` : '';
};

/* ---------- bộ lọc của phần tra cứu ---------- */
const FKEYS = {
  cat: {label: 'Nhóm cơ chế', options: () => (P.groups || []).map(g => [g.id, g.label]), test: (p, v) => p.policy_category === v},
  status: {label: 'Tình trạng pháp lý', options: () => STATUS.filter(s => policies.some(p => p.policy_status === s)).map(s => [s, ST_VI[s] || s]), test: (p, v) => p.policy_status === v},
  year: {label: 'Năm hiệu lực', options: () => [...new Set(policies.map(yearOf).filter(Boolean))].sort().reverse().map(y => [y, y]), test: (p, v) => yearOf(p) === v},
  tech: {label: 'Loại nguồn', options: () => (P.technologies || []).map(t => [t.id, t.label]), test: (p, v) => (p.applicable_technologies || []).includes(v)},
  ticker: {label: 'Mã niêm yết', options: () => [...new Set(policies.flatMap(p => (p.exposed_companies || []).map(c => c.ticker)))].sort().map(t => [t, t]), test: (p, v) => (p.exposed_companies || []).some(c => c.ticker === v)},
  driver: {label: 'Tác động tài chính', options: () => Object.entries(DRIVER), test: (p, v) => (p.financial_drivers || []).includes(v)},
  level: {label: 'Mức tác động', options: () => Object.entries(LEVEL), test: (p, v) => levelOf(p) === v},
  horizon: {label: 'Thời gian tác động', options: () => Object.entries(HORIZON), test: (p, v) => p.impact_horizon === v}
};
const state = {};
const listeners = [];
const matches = (p, keys) => keys.every(k => !state[k] || FKEYS[k].test(p, state[k]));
function filterBar(keys, label) {
  const bar = el('div', 'pp-filters');
  bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', label);
  keys.forEach(k => {
    const l = el('label', '', `<span>${esc(FKEYS[k].label)}</span>`), s = el('select');
    s.dataset.key = k;
    s.append(new Option('Tất cả', ''));
    FKEYS[k].options().forEach(([v, t]) => s.append(new Option(t, v)));
    s.addEventListener('change', () => { state[k] = s.value; sync(); });
    l.append(s); bar.append(l);
  });
  const reset = el('button', '', 'Bỏ lọc'); reset.type = 'button';
  reset.addEventListener('click', () => { Object.keys(state).forEach(k => state[k] = ''); sync(); });
  bar.append(reset);
  return bar;
}
function sync() {
  root.querySelectorAll('.pp-filters select').forEach(s => { s.value = state[s.dataset.key] || ''; });
  listeners.forEach(f => f());
}

/* ---------- detail dialog (What changed → Sources) ---------- */
let dlg;
function openPolicy(id) {
  const p = byId[id]; if (!p) return;
  if (!dlg) {
    dlg = el('dialog', 'pp-dialog'); dlg.setAttribute('aria-labelledby', 'pp-dlg-title'); document.body.append(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
  const lv = levelOf(p);
  const exp = (p.exposed_companies || []).length ? `<div class="tablewrap"><table class="pp-table" style="min-width:420px"><thead><tr><th>Mã</th><th>Loại tác động</th><th>Tài sản / điều kiện áp dụng</th></tr></thead><tbody>${p.exposed_companies.map(c => `<tr><td><b>${esc(c.ticker)}</b></td><td>${esc(ETYPE[c.type] || '—')}</td><td>${rich(c.note || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p>Chưa xác định được doanh nghiệp niêm yết thuộc phạm vi điều chỉnh.</p>';
  dlg.innerHTML = `<div class="pp-dlg-head"><div><div class="pp-badges">${badge('st-' + p.policy_status, ST_VI[p.policy_status] || p.policy_status)}${badge('dir-' + (p.direction || 'Uncertain'), DIR[p.direction] || 'Chưa rõ')}${badge('lv-' + lv, LEVEL[lv])}${p.data_confidence === 'Unverified' ? badge('cf-Unverified', 'Chưa xác minh') : ''}</div>
    <h3 id="pp-dlg-title">${esc(p.policy_name)}</h3><div class="pp-doc" style="font-size:12px;color:#64748B">${esc(p.document_number || 'Chưa có số hiệu')} · ${esc(p.issuing_authority || '')}</div>
    <div class="pp-dates" style="margin-top:4px"><span>Ban hành <b>${dmy(p.issue_date) || 'chưa xác minh'}</b></span><span>Hiệu lực <b>${dmy(p.effective_date) || 'chưa xác minh'}</b></span>${p.expiration_date ? `<span>Hết hiệu lực <b>${dmy(p.expiration_date)}</b></span>` : ''}${p.impact_from ? `<span>Doanh nghiệp chịu tác động từ <b>${rich(p.impact_from)}</b></span>` : ''}</div></div>
    <button type="button" class="pp-close" aria-label="Đóng">×</button></div>
    <div class="pp-dlg-body">
      <section><h4>1. What changed?</h4><div class="pp-cmp"><div><small>Trước</small>${rich(p.previous_regulation || 'Văn bản không nêu / chưa xác minh')}</div><div class="after"><small>Hiện tại</small>${rich(p.regulatory_change)}</div></div></section>
      <section><h4>2. Why does it matter?</h4><p style="margin:0">${rich(p.impact_mechanism)}</p></section>
      <section><h4>3. Financial transmission</h4><div class="pp-chips">${(p.financial_drivers || []).map(d => `<span class="pp-chip">${esc(DRIVER[d] || d)}</span>`).join('')}<span class="pp-chip">${esc(HORIZON[p.impact_horizon] || 'Chưa xác định thời gian')}</span></div>${p.impact_basis ? `<p style="margin:6px 0 0">${rich(p.impact_basis)}</p>` : ''}</section>
      <section><h4>4. Company exposure</h4>${exp}</section>
      <section><h4>5. What to monitor next?</h4><ul style="margin:0;padding-left:18px">${(p.monitoring_indicators || []).map(m => `<li>${rich(m)}</li>`).join('') || '<li>Chưa xác định</li>'}</ul>${p.implementation ? `<p style="margin:6px 0 0"><b>Còn chờ:</b> ${rich(p.implementation)}</p>` : ''}</section>
      <section><h4>6. Source &amp; legal references</h4><ul style="margin:0;padding-left:18px">${(p.sources || []).map(s => `<li>${link(s.url, s.label)}${s.kind ? ` <small style="color:#64748B">(${esc(s.kind)})</small>` : ''}</li>`).join('')}</ul>
        <p style="margin:6px 0 0;font-size:12px;color:#64748B">Xác minh ${dmy(p.last_verified_at)} · độ tin cậy dữ liệu: ${esc(p.data_confidence || '—')}</p></section>
    </div>`;
  dlg.querySelector('.pp-close').addEventListener('click', () => dlg.close());
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}

/* ---------- small SVG kit (sơ đồ, thanh ngang, dải, Gantt) ---------- */
const SVGNS = 'http://www.w3.org/2000/svg';
function hbars(rows, o = {}) {
  // rows: [{label, value, color, note}] · vẽ thanh ngang có nhãn giá trị; không dùng cho chuỗi thời gian.
  const W = 960, lw = o.labelWidth || 220, rh = 30, top = 8, H = top + rows.length * rh + 22;
  const max = Math.max(...rows.map(r => r.value || 0)) * 1.12 || 1, x = v => lw + (W - lw - 70) * v / max;
  const body = rows.map((r, i) => {
    const y = top + i * rh;
    return `<text x="${lw - 8}" y="${y + 18}" text-anchor="end" class="lb">${esc(r.label)}</text><rect x="${lw}" y="${y + 6}" width="${Math.max(0, x(r.value) - lw).toFixed(1)}" height="16" rx="3" fill="${r.color || '#2938A8'}"><title>${esc(r.label)}: ${esc(r.text || nf(r.value))}</title></rect><text x="${(x(r.value) + 6).toFixed(1)}" y="${y + 18}" class="vl" fill="${r.color || '#2938A8'}">${esc(r.text || nf(r.value))}</text>`;
  }).join('');
  return `<svg class="pp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${body}<text x="${lw}" y="${H - 4}" class="ax" style="font-size:11px">${esc(o.unit || '')}</text></svg>`;
}
function ranges(rows, o = {}) {
  // rows: [{label, low, high, year, color}] · dải mục tiêu min–max (một năm mục tiêu mỗi dòng).
  const W = 980, lw = 210, rh = 28, top = 26, H = top + rows.length * rh + 30;
  const top0 = Math.max(...rows.map(r => r.high || r.low || 0)), step = [5000, 10000, 20000, 25000, 50000].find(s => top0 / s <= 5) || 100000, max = Math.ceil(top0 / step) * step, x = v => lw + (W - lw - 170) * v / max;
  const ticks = Array.from({length: Math.round(max / step) + 1}, (_, i) => i * step);
  const grid = ticks.map(t => `<line x1="${x(t)}" x2="${x(t)}" y1="${top - 6}" y2="${H - 26}" class="gl"/><text x="${x(t)}" y="${H - 10}" text-anchor="middle" class="ax" style="font-size:11px">${nf(t)}</text>`).join('');
  const body = rows.map((r, i) => {
    const y = top + i * rh + 4, lo = r.low, hi = r.high ?? r.low, c = r.color || '#2938A8';
    const bar = hi > lo ? `<rect x="${x(lo)}" y="${y + 3}" width="${(x(hi) - x(lo)).toFixed(1)}" height="12" rx="6" fill="${c}" opacity=".35"/><circle cx="${x(lo)}" cy="${y + 9}" r="5" fill="${c}"/><circle cx="${x(hi)}" cy="${y + 9}" r="5" fill="${c}"/>` : `<circle cx="${x(lo)}" cy="${y + 9}" r="5" fill="${c}"/>`;
    const act = r.actual != null ? `<line x1="${x(r.actual)}" x2="${x(r.actual)}" y1="${y - 1}" y2="${y + 19}" stroke="#303540" stroke-width="3"><title>Thực tế cuối 2025: ${nf(r.actual)} MW</title></line>` : '';
    return `<text x="${lw - 8}" y="${y + 13}" text-anchor="end" class="lb">${esc(r.label)}</text>${bar}${act}<text x="${(x(hi) + 10).toFixed(1)}" y="${y + 13}" class="vl" fill="${c}">${hi > lo ? nf(lo) + '–' + nf(hi) : nf(lo)}${r.year ? ' · ' + esc(r.year) : ''}</text><title>${esc(r.label)}</title>`;
  }).join('');
  return `<svg class="pp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${grid}${body}</svg>`;
}
function gantt(rows, o = {}) {
  // rows: [{name, mw, start, end, actual, status, color}] · start/end dạng YYYY hoặc YYYY-MM; thiếu mốc thì không vẽ thanh.
  const toN = s => { if (!s) return null; const m = String(s).match(/^(\d{4})(?:-(\d{2}))?/); return m ? +m[1] + ((+m[2] || 6) - 1) / 12 : null; };
  const ys = rows.flatMap(r => [toN(r.start), toN(r.end), toN(r.actual)]).filter(v => v != null);
  const y0 = Math.floor(Math.min(...ys, 2025)), y1 = Math.ceil(Math.max(...ys, 2030)) + 1;
  const W = 980, lw = 250, rh = 30, top = 24, H = top + rows.length * rh + 12, x = v => lw + (W - lw - 20) * (v - y0) / (y1 - y0);
  const now = toN(P.as_of.slice(0, 7));
  let grid = '';
  for (let y = y0; y <= y1; y++) grid += `<line x1="${x(y)}" x2="${x(y)}" y1="${top - 4}" y2="${H - 8}" class="gl"/><text x="${x(y) + 3}" y="${top - 8}" class="ax" style="font-size:11px">${y}</text>`;
  grid += `<line x1="${x(now)}" x2="${x(now)}" y1="${top - 4}" y2="${H - 8}" stroke="#861C52" stroke-dasharray="3 3"/>`;
  const body = rows.map((r, i) => {
    const y = top + i * rh, s = toN(r.start), e = toN(r.end), a = toN(r.actual), c = r.color || '#2938A8';
    let g = `<text x="${lw - 8}" y="${y + 17}" text-anchor="end" class="lb">${esc(r.name)}${r.mw ? ' · ' + esc(r.mw) + ' MW' : ''}</text>`;
    if (s != null && (e ?? a) != null) g += `<rect x="${x(s)}" y="${y + 7}" width="${Math.max(3, x(e ?? a) - x(s)).toFixed(1)}" height="14" rx="4" fill="${c}" opacity="${r.status === 'COD' ? 1 : .75}"><title>${esc(r.name)}: khởi công ${esc(r.start)} → ${r.actual ? 'COD ' + esc(r.actual) : 'COD kế hoạch ' + esc(r.end)}</title></rect>`;
    else if ((e ?? a) != null) g += `<line x1="${Math.max(lw + 4, x(e ?? a) - 40)}" x2="${x(e ?? a) - 6}" y1="${y + 14}" y2="${y + 14}" stroke="${c}" stroke-dasharray="3 3" opacity=".6"><title>Chưa công bố ngày khởi công</title></line>`;
    if (e != null) g += `<path d="M${x(e)} ${y + 6}l6 8-6 8-6-8z" fill="#fff" stroke="${c}" stroke-width="2"><title>COD kế hoạch ${esc(r.end)}</title></path>`;
    if (a != null) g += `<path d="M${x(a)} ${y + 6}l6 8-6 8-6-8z" fill="#1f7a4d"><title>COD thực tế ${esc(r.actual)}</title></path>`;
    return g;
  }).join('');
  return `<svg class="pp-svg pp-gantt" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${grid}${body}</svg>`;
}
const flow = (steps, cls = '') => `<div class="pp-flow ${cls}">${steps.map((s, i) => `${i ? `<span class="pp-arrow" aria-hidden="true">${cls.includes('vertical') ? '↓' : '→'}</span>` : ''}<div class="pp-step ${s.cls || ''}"><b>${rich(s.t)}</b>${s.d ? `<small>${rich(s.d)}</small>` : ''}</div>`).join('')}</div>`;
const table = (head, rows, o = {}) => `<div class="tablewrap"><table class="pp-table ${o.cls || ''}"${o.min ? ` style="min-width:${o.min}px"` : ''}><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.id ? ` class="pp-row" tabindex="0" data-id="${esc(r.id)}"` : ''}>${r.cells.map(c => `<td${c && c.num ? ' class="num"' : ''}>${c && typeof c === 'object' ? c.html : rich(c ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function mountChart(host, model, kind) {
  // Đi qua ChartTypes (nút đổi kiểu chart, chú giải bấm ẩn/hiện) như mọi chart ngành; không có thì vẽ SVG tĩnh.
  if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, kind); });
}


/* ---------- cẩm nang: dữ liệu ---------- */
const HB = P.handbook || {}, TABS = P.tabs || [];
const LV = {H: ['Cao', 'lv-h'], M: ['Trung bình', 'lv-m'], L: ['Thấp', 'lv-l'], '': ['', '']};
const plain = s => String(s ?? '').replace(/\[\[|\]\]/g, '');
const tip = s => s ? ` title="${esc(plain(s))}"` : '';
const tickers = list => (list || []).map(c => `<span class="pp-tk"><span class="pp-chip">${esc(c.t)}</span>${c.n ? `<small>${rich(c.n)}</small>` : ''}</span>`).join('');
// Ô số: nhãn + số lớn; ghi chú nguồn rút một dòng, đủ chữ khi rê chuột.
const kpis = items => (items || []).some(k => k.group) ? [...new Set(items.map(k => k.group || ''))].map(g => `<div class="pp-kgrp">${g ? `<span>${esc(g)}</span>` : ''}${kpis1(items.filter(k => (k.group || '') === g))}</div>`).join('') : kpis1(items);
const kpis1 = items => `<div class="pp-kpis pp-kpis-row">${(items || []).map(k => `<div class="pp-kpi${k.hl ? ' hl' : ''}"><span>${rich(k.label)}</span><b>${esc(k.value)}<small> ${esc(k.unit || '')}</small></b>${k.sub ? `<em${tip(k.sub)}>${rich(k.sub)}</em>` : ''}</div>`).join('')}</div>`;
const policyRow = p => `<li><button type="button" class="pp-more pp-open" data-id="${esc(p.policy_id)}">${esc(p.document_number || p.policy_name)}</button> ${badge('st-' + p.policy_status, ST_VI[p.policy_status] || p.policy_status)} ${esc(p.short_name || p.policy_name)}${p.effective_date ? ` · hiệu lực ${dmy(p.effective_date)}` : p.issue_date ? ` · ban hành ${dmy(p.issue_date)}` : ''}${p.data_confidence === 'Low' ? ' · <em>độ tin cậy thấp</em>' : ''} · ${link(p.primary_source_url, 'nguồn ↗')}</li>`;
// Dải bước gọn: chỉ tên bước, mô tả hiện khi rê chuột.
const strip = (steps, cls = '') => `<div class="pp-strip ${cls}">${steps.map((s, i) => `${i ? '<span class="pp-sarr" aria-hidden="true">›</span>' : ''}<span class="pp-sstep ${s.cls || ''}"${tip(s.d)}>${rich(s.t)}${s.d ? '<i class="pp-i" aria-hidden="true">ⓘ</i>' : ''}</span>`).join('')}</div>`;
const timeline = ms => `<div class="pp-tl">${ms.map(([dte, t]) => `<div class="pp-tl-i"><b>${esc(dte)}</b><span>${rich(t)}</span></div>`).join('')}</div>`;

/* ---------- hình chính của từng mục ---------- */
const VIS = {
  directions: h => `<div class="pp-dchips">${h.items.map(i => `<span class="pp-dc d-${i.dir}"${tip(i.text)}><b aria-hidden="true">${i.dir === 'up' ? '▲' : i.dir === 'down' ? '▼' : '►'}</b>${esc(i.src)}<small>${esc(i.label)}</small></span>`).join('')}</div>`,
  process: h => `<ol class="pp-steps">${h.steps.map((s, i) => `<li${tip(s.d + (s.stop ? ' · Điểm nghẽn: ' + s.stop : ''))}${s.stop ? ' class="stop"' : ''}><span class="pp-sn">${i + 1}</span><b>${rich(s.t)}</b></li>`).join('')}</ol><div class="pp-key"><span><i class="pp-dot"></i>bước đang có dự án bị nghẽn (rê chuột để xem)</span></div>`,
  flow: h => strip(h.steps),
  stages: () => '',
  pricemap: () => {
    const T = Object.fromEntries((P.price_types || []).map(t => [t.type.replace(/\[\[|\]\]/g, ''), t]));
    const tag = (k, label) => `<span class="pp-ptag"${tip(T[k]?.nature)}><span>${rich(label)}</span><small>${esc(T[k]?.short || '')}</small></span>`;
    return `<div class="pp-pmap">
      <div class="pp-pcol"><h5>Nhà máy bán</h5>${tag('FIT', '[[FIT]]')}${tag('Giá PPA thực tế', 'Giá [[PPA]]')}${tag('Giá thị trường (FMP)', 'Giá thị trường [[FMP]]')}</div>
      <span class="pp-arrow">→</span>
      <div class="pp-pcol"><h5>EVN mua</h5><span class="pp-pnode"><span>${rich('[[EPTC]] theo PPA')}</span></span><span class="pp-pnode"><span>${rich('Thị trường ([[NSMO]])')}</span></span>${tag('Giá mua điện bình quân EVN', 'Giá mua bình quân')}</div>
      <span class="pp-arrow">→</span>
      <div class="pp-pcol"><h5>Lưới</h5><span class="pp-pnode">Truyền tải, phân phối</span></div>
      <span class="pp-arrow">→</span>
      <div class="pp-pcol"><h5>Khách hàng</h5>${tag('Giá bán lẻ bình quân', 'Giá bán lẻ bình quân')}</div></div>`;
  },
  ppa_cards: h => {
    const rows = h.cards.map(c => { const m = 100 - (c.contract ?? 100);
      return `<div class="pp-pr"><div class="pp-pr-t"><b>${esc(c.title)}</b><small>${esc(c.tickers)}</small></div>
        <div class="pp-pr-bar"${tip(`${c.qty} · Phần giá thị trường: ${c.market}`)}><i style="width:${100 - m}%"><span>${esc(c.contract_s || '')}</span></i>${m ? `<i class="mk" style="width:${m}%"><span>${m}%</span></i>` : ''}</div>
        <span class="pp-pr-c"${tip(c.pass)}>${esc(c.pass_s || '')}</span><span class="pp-pr-r"${tip(c.risk)}>${esc(c.risk_s || '')}</span></div>`; }).join('');
    return `<div class="pp-ppa"><div class="pp-pr pp-pr-h"><span>Loại nhà máy</span><span>Sản lượng: giá hợp đồng <i class="k1"></i> · giá thị trường <i class="k2"></i></span><span>Nhiên liệu chuyển vào giá</span><span>Rủi ro chính</span></div>${rows}</div>`;
  },
  dppa: h => dppaViz(h),
  ladder: h => {
    const S = h.scale || [], lo = S[0]?.from ?? 0, hi = S.at(-1)?.to ?? 1, x = v => (v - lo) / (hi - lo) * 100;
    return `<div class="pp-scale"><div class="pp-sc-cap">Giá bán lẻ bình quân tính ra so với hiện hành → ai quyết điều chỉnh</div><div class="pp-sc-bar">${S.map(s => `<div class="pp-sc-seg" style="left:${x(s.from)}%;width:${x(s.to) - x(s.from)}%;background:${s.c}"${tip(s.label + ': ' + s.who)}><b>${esc(s.who)}</b></div>`).join('')}</div>
      <div class="pp-sc-ax">${[...new Set(S.flatMap(s => [s.from, s.to]))].slice(1, -1).map(v => `<span style="left:${x(v)}%">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%</span>`).join('')}</div></div>${h.after ? strip(h.after) : ''}`;
  },
  funnel: h => `<div class="pp-funnel">${h.levels.map((l, i) => `${l.cut ? `<div class="pp-cuts">${l.cut.map(c => `<span>− ${esc(c)}</span>`).join('')}</div>` : ''}<div class="pp-fl" style="width:${100 - i * 22}%"${tip(l.d)}><b>${rich(l.t)}</b></div>`).join('')}</div>`,
  example: h => {
    const B = h.bars || [], max = Math.max(...B.map(b => b.parts.reduce((a, p) => a + p[1], 0)));
    return `<div class="pp-exb">${B.map(b => { const tot = b.parts.reduce((a, p) => a + p[1], 0);
      return `<div class="pp-exr"><span class="pp-exl">${esc(b.label)}</span><div class="pp-exbar" style="width:${tot / max * 100}%">${b.parts.map((p, i) => `<i class="p${i}" style="flex:${p[1]}"${tip(p[0] + ' = ' + nf(p[1], 1) + ' triệu đồng')}>${nf(p[1], 0)}</i>`).join('')}</div><b>${nf(tot, 0)} tr · ${esc(b.avg)}</b></div>`; }).join('')}
      <div class="pp-key"><span><i class="k1"></i>Qc × giá hợp đồng</span><span><i class="k2"></i>phần còn lại × FMP</span><span>triệu đồng · ${esc(h.assume || '')}</span></div></div>`;
  },
  settle: h => `<div class="pp-settle">${h.rows.map(r => `<div class="pp-se"><b>${rich(r.t)}</b><span class="pp-se-f">${rich(r.rule)}</span><span class="pp-arrow" aria-hidden="true">→</span><span class="pp-se-c">${rich(r.cash)}</span></div>`).join('')}</div>`,
  techmatrix: h => `<div class="tablewrap"><table class="pp-heat" style="min-width:640px"><thead><tr><th></th>${h.axes.map(a => `<th>${esc(a)}</th>`).join('')}</tr></thead><tbody>${h.rows.map(r => `<tr><th>${esc(r.t)}</th>${r.v.map(([l, t]) => l ? `<td class="${LV[l][1]}"${tip(t)}>${LV[l][0]}</td>` : `<td class="lv-n">${rich(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="pp-key"><span><i class="lv-h"></i>Cao</span><span><i class="lv-m"></i>Trung bình</span><span><i class="lv-l"></i>Thấp</span><span>đánh giá định tính · rê chuột để xem lý do</span></div>`,
  taxcards: h => `<div class="pp-taxs">${h.cards.map(c => `<div class="pp-tax"${tip(c.items.join(' · '))}><small>${esc(c.t)}</small><b>${esc(c.big || '')}</b><span>${esc(c.big_s || '')}</span><em>${esc(c.tag)}</em></div>`).join('')}</div>`,
  channels: h => `<div class="pp-chs">${h.channels.map(c => `<div class="pp-ch"><span class="pp-ch-k">${esc(c.title)}</span>${strip(c.steps)}</div>`).join('')}</div>`,
  carbon: () => `${strip([{t: 'Phân bổ hạn ngạch', d: 'theo cường độ phát thải (QĐ 263, QĐ 699)'}, {t: 'Kiểm kê phát thải thực'}, {t: 'So với hạn ngạch', cls: 'hl'}, {t: 'Nộp trả', d: 'trước 31/12 năm kế tiếp giai đoạn'}])}
    <div class="pp-two pp-cb"><div class="pp-cbx short"><b>Thiếu hạn ngạch</b><span>mua trên sàn</span><span>tín chỉ ≤30%</span><span>vay kỳ sau ≤15%</span><span>không nộp đủ: phạt</span></div><div class="pp-cbx surplus"><b>Dư hạn ngạch</b><span>bán trên sàn</span><span>chuyển kỳ sau (đến 2030)</span></div></div>`
};
// Bản đầy đủ (chữ) của sơ đồ, chỉ nằm trong phần gập.
const FULL = {
  directions: h => `<div class="pp-dirs">${h.items.map(i => `<div class="pp-dir d-${i.dir}"><span class="pp-dir-ic" aria-hidden="true">${i.dir === 'up' ? '▲' : i.dir === 'down' ? '▼' : '►'}</span><div><b>${esc(i.src)}</b> <em>${esc(i.label)}</em><small>${rich(i.text)}</small></div></div>`).join('')}</div>`,
  process: h => `<ol class="pp-proc">${h.steps.map((s, i) => `<li><span class="pp-proc-n">${i + 1}</span><div><b>${rich(s.t)}</b><small>${rich(s.d)}</small>${s.stop ? `<em class="pp-stop">Điểm nghẽn: ${rich(s.stop)}</em>` : ''}</div></li>`).join('')}</ol>`,
  ppa_cards: h => table(['Loại nhà máy', ...h.fields.map(f => f[1])], h.cards.map(c => ({cells: [{html: `<b>${esc(c.title)}</b><br><small>${esc(c.tickers)}</small>`}, ...h.fields.map(([k]) => c[k] || '—')]})), {min: 980}),
  ladder: h => table(['Mức giá tính ra so với hiện hành', 'Ai quyết'], h.rows.map(r => ({cells: [r.cond, r.act]})), {min: 420}),
  example: h => `<div class="tablewrap"><table class="pp-table pp-example" style="min-width:420px"><tbody>${h.rows.map((r, i) => `<tr${i >= h.rows.length - 2 ? ' class="pp-ex-sum"' : ''}><td>${rich(r[0])}</td><td class="num"><b>${rich(r[1])}</b></td><td>${rich(r[2])}</td></tr>`).join('')}</tbody></table></div>`,
  taxcards: h => `<div class="pp-cards">${h.cards.map(c => `<div class="pp-mini"><h4>${esc(c.t)}</h4><div class="pp-cardtick">${esc(c.tag)}</div><ul>${c.items.map(i => `<li>${rich(i)}</li>`).join('')}</ul></div>`).join('')}</div>`,
  techmatrix: h => table(['', ...h.axes], h.rows.map(r => ({cells: [{html: `<b>${esc(r.t)}</b>`}, ...r.v.map(([l, t]) => ({html: `${l ? LV[l][0] + ': ' : ''}${rich(t || '')}`}))]})), {min: 760}),
  dppa: h => `<ul>${h.models.map(m => `<li><b>${esc(m.title)}</b> · rủi ro: ${rich(m.risk)}</li>`).join('')}</ul>`
};

/* ---------- 2.4 DPPA: sơ đồ giao dịch tương tác (25/11/2026) ----------
   Ba lớp đường nối: dòng điện (xanh dương, liền), dòng tiền (xanh ngọc, liền), hợp đồng (vàng trầm, nét đứt).
   Trên hình chỉ để nhãn ngắn; vai trò, cơ chế giá, căn cứ nằm trong tooltip khi rê chuột/chạm/Tab.
   Số và điều kiện lấy từ P.dppa và handbook['2.4'] (không tự thêm số). Bộ mô phỏng CfD dùng số giả định. */
const DP_ICON = {
  plant: '<path d="M-10 19V-5"/><path d="M-10-5L-10-20M-10-5L-22 1M-10-5L1 1"/><circle cx="-10" cy="-5" r="1.6" class="dp-fill"/><path d="M2 8h15l3 9H5z"/><path d="M9.5 8l1.6 9M3.5 12.5h15"/><path d="M-22 19h44"/>',
  line: '<path d="M-14 19V-12M14 19V-12M-19-10h10M9-10h10"/><path d="M-14-10Q0-1 14-10"/><path d="M-22 19h44"/>',
  grid: '<path d="M-12 19L-4-19h8l8 38"/><path d="M-17-9h34M-13-15h26"/><path d="M-9 7L7-5M9 7L-7-5"/><path d="M-22 19h44"/>',
  cust: '<path d="M-19 19V-3l9 6v-6l9 6v-6l9 6v-13h7v29z"/><path d="M-13 12h4M-4 12h4M5 12h4"/><path d="M-22 19h44"/>',
  market: '<rect x="-17" y="-14" width="34" height="28" rx="4"/><path d="M-11 7l7-7 5 4 9-10"/><path d="M-11 10h22" class="dp-thin"/>',
  tct: '<rect x="-14" y="-13" width="28" height="32" rx="2"/><path d="M2-7l-6 9h5l-3 8 8-11H1z" class="dp-fill"/><path d="M-22 19h44"/>',
  doc: '<path d="M-7-9h10l5 5v13H-7z" class="dp-doc"/><path d="M-4-3h8M-4 1h8M-4 5h6" class="dp-thin"/>'
};
function dppaViz(h) {
  const D = P.dppa || {}, A = D.models?.[0] || {}, B = D.models?.[1] || {}, fact = (m, k) => (m.facts || []).find(f => f.k === k)?.v || '';
  const law = (HB['2.4']?.framework || []).find(r => r[0] === 'Văn bản')?.[1] || 'NĐ 57/2025/NĐ-CP';
  const cA = A.flow?.[2]?.d || '', sB = B.flow?.[0]?.t || 'Nhà máy NLTT', cB = B.flow?.[2]?.d || '';
  const node = (id, x, y, ic, label, tipText, below = true) => `<g class="dp-n" data-id="${id}" transform="translate(${x} ${y})" tabindex="0" role="img" aria-label="${esc(label)}" data-tip="${esc(tipText)}">
    <circle r="31" class="dp-nb"/><g class="dp-ic">${DP_ICON[ic]}</g><text y="${below ? 47 : -40}" class="dp-nl">${esc(label)}</text></g>`;
  const edge = (k, n, d, label, lx, ly, tipText, o = {}) => `<g class="dp-e" data-k="${k}" data-n="${n}" tabindex="0" role="img" aria-label="${esc(label)}" data-tip="${esc(tipText)}">
    <path class="dp-hit" d="${d}"/><path class="dp-line" d="${d}"${o.end === false ? '' : ` marker-end="url(#dp-a-${k}${o.sfx || ''})"`}${o.both ? ` marker-start="url(#dp-a-${k}${o.sfx || ''})"` : ''}/>
    ${k === 'contract' ? '' : `<path class="dp-flow" d="${d}"/>`}
    ${label ? `<text x="${lx}" y="${ly}" class="dp-el${o.anchor ? ' a-' + o.anchor : ''}">${label}</text>` : ''}</g>`;
  const defs = sfx => `<defs>${[['power', '#2938A8'], ['money', '#16898c'], ['contract', '#a8701a']].map(([k, c]) => `<marker id="dp-a-${k}${sfx}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}</defs>`;
  const doc = (x, y) => `<g transform="translate(${x} ${y})" class="dp-docg"><circle r="13" class="dp-nb"/><g class="dp-ic">${DP_ICON.doc}</g></g>`;
  const svgA = `<svg class="dp-svg" viewBox="0 -4 520 262" aria-label="DPPA qua đường dây riêng">${defs('A')}
    ${edge('contract', 'plant cust', 'M88 92C150 14 370 14 432 92', 'Hợp đồng mua bán điện (PPA)', 260, 4, `Hợp đồng mua bán điện giữa nhà máy và khách hàng. ${fact(A, 'Giá')}. Căn cứ: ${law}.`, {end: false, sfx: 'A'})}
    ${doc(260, 33)}
    ${edge('power', 'plant line cust', 'M104 120H226M294 120H414', 'Điện truyền trực tiếp', 165, 108, 'Dòng điện vật lý · nhà máy → khách hàng qua đường dây riêng, không qua lưới quốc gia.', {sfx: 'A'})}
    ${edge('money', 'cust plant', 'M450 178C450 238 70 238 70 182', 'Thanh toán theo giá thỏa thuận', 260, 250, `Dòng tiền · khách hàng → nhà máy. ${fact(A, 'Giá')}. ${fact(A, 'Phí lưới')}.`, {sfx: 'A'})}
    ${node('plant', 70, 120, 'plant', 'Nhà máy NLTT', 'Nhà máy năng lượng tái tạo: bán điện thẳng cho khách hàng; doanh thu = sản lượng × giá thỏa thuận.')}
    ${node('line', 260, 120, 'line', 'Đường dây riêng', `Đường dây kết nối riêng: ${A.flow?.[1]?.d || 'không qua lưới quốc gia'}. ${fact(A, 'Giới hạn')}.`)}
    ${node('cust', 450, 120, 'cust', 'Khách hàng', `Khách hàng ${cA}: nhận điện trực tiếp, trả tiền điện cho nhà máy theo giá thỏa thuận.`)}</svg>`;
  const svgB = `<svg class="dp-svg" viewBox="0 -4 520 322" aria-label="DPPA qua lưới điện quốc gia">${defs('B')}
    ${edge('contract', 'plant cust', 'M88 92C150 14 370 14 432 92', 'Hợp đồng kỳ hạn (CfD)', 260, 4, `Hợp đồng kỳ hạn (CfD) · nhà máy ⇄ khách hàng: thanh toán chênh lệch giữa giá thỏa thuận và giá thị trường cho phần sản lượng trong hợp đồng; chiều thanh toán đổi theo giá thị trường cao hay thấp hơn giá thỏa thuận. Không có đường điện riêng giữa hai bên. Căn cứ: ${law}.`, {both: true, sfx: 'B'})}
    ${doc(260, 33)}
    ${edge('power', 'plant grid', 'M104 120H224', 'Phát lên lưới', 164, 108, `Dòng điện vật lý · ${sB} ${B.flow?.[0]?.d || ''} qua lưới quốc gia.`, {sfx: 'B'})}
    ${edge('power', 'grid cust tct', 'M296 120H414', 'Cấp điện qua hệ thống', 355, 108, 'Dòng điện vật lý · khách hàng nhận điện từ hệ thống qua tổng công ty điện lực, không phải điện đi thẳng từ nhà máy.', {sfx: 'B'})}
    ${edge('money', 'market plant', 'M150 232C150 205 70 214 70 182', 'FMP', 98, 214, `Dòng tiền · thị trường → nhà máy. Giá: ${B.flow?.[1]?.d || 'giá FMP'} theo từng chu kỳ giao dịch.`, {sfx: 'B', anchor: 'end'})}
    ${edge('money', 'cust tct', 'M450 182C450 214 370 205 370 232', 'giá giao ngay + phí hệ thống', 410, 206, `Dòng tiền · khách hàng → tổng công ty điện lực. ${fact(B, 'Khách trả')}.`, {sfx: 'B', anchor: 'end'})}
    ${edge('money', 'tct market', 'M336 268H186', 'mua điện giao ngay', 260, 258, 'Dòng tiền · tổng công ty điện lực mua điện năng trên thị trường giao ngay để cấp cho khách hàng.', {sfx: 'B'})}
    ${node('plant', 70, 120, 'plant', 'Nhà máy NLTT', `${sB}: bán toàn bộ điện vào thị trường, nhận FMP; phần chênh với giá thỏa thuận thanh toán qua CfD với khách hàng. Doanh thu = FMP × sản lượng ± khoản CfD.`)}
    ${node('grid', 260, 120, 'grid', 'Lưới điện quốc gia', 'Hạ tầng truyền tải: điện của nhà máy hòa vào hệ thống; lưới không mua bán điện.')}
    ${node('cust', 450, 120, 'cust', 'Khách hàng', `Khách hàng lớn ${cB}: nhận điện qua hệ thống, trả tổng công ty điện lực; thanh toán chênh lệch với nhà máy theo CfD.`)}
    ${node('market', 150, 268, 'market', 'Thị trường điện', 'Thị trường điện giao ngay: xác định giá FMP (giá điện năng + giá công suất) theo chu kỳ giao dịch.')}
    ${node('tct', 370, 268, 'tct', 'Tổng công ty điện lực', 'Đơn vị bán điện cho khách hàng: thu tiền điện theo giá giao ngay và phí dịch vụ hệ thống.')}</svg>`;
  const cards = list => `<div class="dp-cards">${list.filter(c => c[1]).map(([k, v]) => `<div class="dp-card"><span>${esc(k)}</span><b>${rich(v)}</b></div>`).join('')}</div>`;
  return `<div class="dp-wrap" data-f="all">
    <div class="dp-ctl" role="group" aria-label="Lọc luồng giao dịch">${[['all', 'Tất cả'], ['power', 'Dòng điện'], ['money', 'Dòng tiền'], ['contract', 'Hợp đồng']].map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === 'all'}">${k === 'all' ? '' : `<i class="dp-sw s-${k}"></i>`}${l}</button>`).join('')}</div>
    <div class="dp-two">
      <section class="dp-p"><h4>A. Qua đường dây riêng</h4>${svgA}${cards([['Bên mua', cA ? 'Khách hàng ' + cA : ''], ['Giá', fact(A, 'Giá')], ['Phí lưới', fact(A, 'Phí lưới')]])}</section>
      <section class="dp-p"><h4>B. Qua lưới điện quốc gia</h4>${svgB}${cards([['Bên bán', sB], ['Bên mua', cB ? 'Khách hàng ' + cB : ''], ['Rủi ro', fact(B, 'Rủi ro')]])}</section>
    </div>
    <div class="dp-sim">
      <div class="dp-sim-h"><b>Mô phỏng thanh toán CfD</b><span class="dp-tag">Số giả định · không phải dữ liệu giao dịch</span></div>
      <div class="dp-sim-in">
        <label><span>Giá hợp đồng giả định</span><input type="range" data-v="c" min="500" max="3500" step="10"><output data-o="c"></output></label>
        <label><span>Giá thị trường giả định</span><input type="range" data-v="m" min="500" max="3500" step="10"><output data-o="m"></output></label>
        <label><span>Sản lượng trong hợp đồng</span><input type="range" data-v="q" min="1" max="100" step="1"><output data-o="q"></output></label>
      </div>
      <div class="dp-sim-out">
        <svg class="dp-sim-svg" viewBox="0 0 360 96" aria-hidden="true"><defs><marker id="dp-a-sim" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#a8701a"/></marker></defs>
          <g transform="translate(40 46)"><circle r="26" class="dp-nb"/><g class="dp-ic">${DP_ICON.plant}</g><text y="42" class="dp-nl">Nhà máy</text></g>
          <g transform="translate(320 46)"><circle r="26" class="dp-nb"/><g class="dp-ic">${DP_ICON.cust}</g><text y="42" class="dp-nl">Khách hàng</text></g>
          <path class="dp-sim-a" d="M78 46H282"/><text class="dp-sim-l" x="180" y="34"></text></svg>
        <div class="dp-sim-k"></div>
        <div class="dp-sim-bars"></div>
      </div>
      <p class="dp-note">Ví dụ đơn giản hóa cho phần sản lượng ghi trong hợp đồng: chưa tính phí dịch vụ hệ thống, lệch giữa sản lượng phát và tiêu thụ; không phải toàn bộ sản lượng đều được phòng hộ bằng CfD. Cách tính thực tế theo hợp đồng và ${esc(law)}.</p>
    </div>
    <div class="dp-tip" role="tooltip" hidden></div>
  </div>`;
}
function dppaInit(host) {
  const w = host.querySelector('.dp-wrap'); if (!w) return;
  const tipEl = w.querySelector('.dp-tip');
  // Lọc luồng
  w.querySelectorAll('.dp-ctl button').forEach(b => b.addEventListener('click', () => { w.dataset.f = b.dataset.f; w.querySelectorAll('.dp-ctl button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  // Rê chuột: chủ thể → sáng các giao dịch liên quan; đường nối → sáng hai đầu
  const clear = () => { w.classList.remove('dp-focus'); w.querySelectorAll('.on').forEach(n => n.classList.remove('on')); tipEl.hidden = true; };
  const focus = el => {
    const svg = el.closest('svg'); clear(); w.classList.add('dp-focus'); el.classList.add('on');
    if (el.classList.contains('dp-n')) { const id = el.dataset.id; svg.querySelectorAll('.dp-e').forEach(e => { if (e.dataset.n.split(' ').includes(id)) { e.classList.add('on'); e.dataset.n.split(' ').forEach(n => svg.querySelector(`.dp-n[data-id="${n}"]`)?.classList.add('on')); } }); }
    else el.dataset.n.split(' ').forEach(n => svg.querySelector(`.dp-n[data-id="${n}"]`)?.classList.add('on'));
    svg.querySelectorAll('.dp-docg').forEach(d => d.classList.add('on'));
  };
  const show = (el, x, y) => { const r = w.getBoundingClientRect(); tipEl.textContent = el.dataset.tip; tipEl.hidden = false; const tw = tipEl.offsetWidth; tipEl.style.left = Math.max(4, Math.min(x - r.left + 14, r.width - tw - 4)) + 'px'; tipEl.style.top = (y - r.top + 16) + 'px'; };
  w.querySelectorAll('.dp-n, .dp-e').forEach(el => {
    el.addEventListener('mouseenter', e => { focus(el); show(el, e.clientX, e.clientY); });
    el.addEventListener('mousemove', e => show(el, e.clientX, e.clientY));
    el.addEventListener('mouseleave', clear);
    el.addEventListener('focus', () => { focus(el); const b = el.getBoundingClientRect(); show(el, b.left + b.width / 2, b.bottom); });
    el.addEventListener('blur', clear);
    el.addEventListener('click', e => { focus(el); show(el, e.clientX, e.clientY); });
  });
  // Mô phỏng CfD: giá thị trường mặc định = FMP gần nhất nếu trang có; còn lại là số giả định.
  let fl = window.POWER_CORE?.fmpLast, touched = false; const inp = k => w.querySelector(`[data-v="${k}"]`), out = k => w.querySelector(`[data-o="${k}"]`);
  inp('c').value = 1600; inp('m').value = fl?.fmp ? Math.round(fl.fmp / 10) * 10 : 1500; inp('q').value = 10;
  const f0 = v => Number(v).toLocaleString('vi-VN'), f1 = v => Number(v).toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const arrow = w.querySelector('.dp-sim-a'), al = w.querySelector('.dp-sim-l'), k = w.querySelector('.dp-sim-k'), bars = w.querySelector('.dp-sim-bars');
  const calc = () => {
    const c = +inp('c').value, m = +inp('m').value, q = +inp('q').value, d = c - m, pay = Math.abs(d) * q / 1000, rev = m * q / 1000, tot = c * q / 1000;
    out('c').textContent = f0(c) + ' đ/kWh'; out('m').textContent = f0(m) + ' đ/kWh' + (fl?.fmp && Math.abs(m - fl.fmp) < 10 ? ' · ≈ FMP T' + Number(String(fl.period).slice(5, 7)) + '/' + String(fl.period).slice(0, 4) : ''); out('q').textContent = q + ' triệu kWh';
    const dir = d > 0 ? 'Khách hàng trả nhà máy' : d < 0 ? 'Nhà máy trả khách hàng' : 'Không phát sinh thanh toán';
    arrow.removeAttribute('marker-start'); arrow.removeAttribute('marker-end'); arrow.classList.toggle('zero', d === 0);
    if (d > 0) arrow.setAttribute('marker-start', 'url(#dp-a-sim)'); else if (d < 0) arrow.setAttribute('marker-end', 'url(#dp-a-sim)');
    al.textContent = d ? `${f1(pay)} tỷ đồng` : '0';
    k.innerHTML = `<div><span>Chênh lệch giá</span><b>${d > 0 ? '+' : d < 0 ? '−' : ''}${f0(Math.abs(d))} <small>đ/kWh</small></b></div><div><span>Giá trị thanh toán chênh lệch</span><b>${f1(pay)} <small>tỷ đồng</small></b></div><div><span>Hướng thanh toán</span><b class="dp-dir">${dir}</b></div>`;
    const mx = Math.max(rev, tot, 1e-9), pc = v => (v / mx * 100).toFixed(1) + '%';
    bars.innerHTML = `<div class="dp-bar"><span>Doanh thu từ thị trường (giá thị trường × sản lượng)</span><div class="dp-bt"><i class="b-m" style="width:${pc(rev)}"></i></div><b>${f1(rev)}</b></div>
      <div class="dp-bar"><span>Sau điều chỉnh CfD (${d >= 0 ? '+' : '−'}${f1(pay)})</span><div class="dp-bt"><i class="b-m" style="width:${pc(Math.min(rev, tot))}"></i>${d > 0 ? `<i class="b-c" style="width:${pc(tot - rev)}"></i>` : d < 0 ? `<i class="b-x" style="width:${pc(rev - tot)}"></i>` : ''}</div><b>${f1(tot)}</b></div>
      <p class="dp-eq">Nhà máy nhận tổng cộng = giá hợp đồng × sản lượng trong hợp đồng (tỷ đồng).</p>`;
  };
  w.querySelectorAll('.dp-sim input').forEach(i => i.addEventListener('input', () => { touched = true; calc(); })); calc();
  // POWER_CORE (FMP) có thể nạp sau tab Chính sách: lấy FMP gần nhất làm giá thị trường mặc định khi có, nếu người dùng chưa chỉnh.
  const useFmp = () => { const f = window.POWER_CORE?.fmpLast; if (!f?.fmp || touched) return; fl = f; inp('m').value = Math.round(f.fmp / 10) * 10; calc(); };
  if (!fl) DienBoot.add(1500, useFmp); // dien-boot.js
}

/* ---------- 1.1 Quy hoạch điện VIII thay đổi thế nào? (dự thảo điều chỉnh so với phương án trước) ----------
   Dữ liệu: P.plan.revision (data/power-policy.json). Chart vẽ SVG theo bề rộng thật của khung để chữ không co nhỏ trên điện thoại. */
const gw = v => nf(v / 1000, 1);
const RV_GROUP = {re: 'Tái tạo', storage: 'Lưu trữ', thermal: 'Nhiệt điện', other: 'Hạt nhân, nhập khẩu'};
const RV_CAT = {lng: 'LNG', gas: 'Khí nội địa', coal: 'Than', nuclear: 'Hạt nhân'};
const RV_STAGE = {op: 'Đã vận hành', build: 'Đang xây dựng', prep: 'Chuẩn bị đầu tư', reserve: 'Dự phòng trong QH'};
// Mốc: "2028" · "2027–2028" · "2029-10" (tháng) · "từ 2031" (mô hình chọn, mở về phía sau)
function rvMs(s) {
  let m;
  if ((m = String(s).match(/^từ (\d{4})$/))) return {open: true, a: +m[1], text: `từ ${m[1]}, do mô hình chọn`};
  if ((m = String(s).match(/^(\d{4})[–-](\d{4})$/))) return {a: +m[1], b: +m[2] + 1, text: `${m[1]}–${m[2]}`};
  if ((m = String(s).match(/^(\d{4})-(\d{2})$/))) return {pt: +m[1] + (+m[2] - .5) / 12, a: +m[1], text: `T${m[2]}/${m[1]}`};
  if ((m = String(s).match(/^(\d{4})$/))) return {pt: +m[1] + .5, a: +m[1], text: m[1]};
  return null;
}
const rvStart = s => { const m = rvMs(s); return m ? m.a : 9999; };
function rvTip(host) {
  // Một tooltip nổi dùng chung cho các chart của mục; mở bằng chuột hoặc focus bàn phím.
  let t = host.querySelector('.pp-rv-tip');
  if (!t) { t = el('div', 'pp-rv-tip'); t.setAttribute('role', 'tooltip'); t.hidden = true; host.append(t); }
  const show = (html, target, ev) => {
    t.innerHTML = html; t.hidden = false;
    const hb = host.getBoundingClientRect(), r = ev && ev.clientX != null ? {x: ev.clientX, y: ev.clientY} : (() => { const b = target.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top}; })();
    const w = t.offsetWidth, h = t.offsetHeight;
    let x = r.x - hb.left + 14, y = r.y - hb.top + 14;
    if (x + w > hb.width - 4) x = Math.max(4, r.x - hb.left - w - 14);
    if (y + h > hb.height + 40) y = Math.max(4, r.y - hb.top - h - 10);
    t.style.left = x + 'px'; t.style.top = y + 'px';
  };
  const hide = () => { t.hidden = true; };
  return {show, hide};
}
function rvDumbbell(rows, year, width, sel) {
  const narrow = width < 620, W = Math.max(300, width), lw = narrow ? 12 : 190, rw = narrow ? 8 : (width < 820 ? 84 : 176), rh = narrow ? 46 : 32, top = 8;
  const vals = rows.flatMap(r => [r.v[year].old, r.v[year].new]).filter(v => v != null);
  const top0 = Math.max(...vals) / 1000, step = [5, 10, 20, 25, 50].find(s => top0 / s <= (narrow ? 4 : 6)) || 50, max = Math.ceil(top0 / step) * step;
  const x0 = lw, x1 = W - rw - (narrow ? 16 : 8), x = v => x0 + (x1 - x0) * (v / 1000) / max, H = top + rows.length * rh + 22;
  let grid = '';
  for (let t = 0; t <= max; t += step) grid += `<line x1="${x(t * 1000)}" x2="${x(t * 1000)}" y1="${top}" y2="${H - 20}" class="gl"/><text x="${x(t * 1000)}" y="${H - 6}" text-anchor="middle" class="ax" style="font-size:11px">${nf(t)}</text>`;
  const body = rows.map((r, i) => {
    const o = r.v[year].old, n = r.v[year].new, y = top + i * rh, cy = narrow ? y + 31 : y + 16, miss = o == null || n == null, d = miss ? null : n - o;
    const dtxt = miss ? 'không có số' : d === 0 ? '0 GW' : `${sg(d / 1000, 1)} GW`;
    const lab = narrow
      ? `<text x="${x0}" y="${y + 14}" class="lb" style="font-weight:600">${esc(r.label)}</text><text x="${W - 8}" y="${y + 14}" text-anchor="end" class="vl rv-d">${esc(dtxt)}</text>`
      : `<text x="${lw - 10}" y="${cy + 4}" text-anchor="end" class="lb">${esc(r.label)}</text><text x="${x1 + 14}" y="${cy + 4}" class="vl rv-d">${esc(dtxt)}</text>${miss || width < 820 ? '' : `<text x="${x1 + 84}" y="${cy + 4}" class="ax" style="font-size:10.5px;font-weight:500">${gw(o)} → ${gw(n)}</text>`}`;
    const dots = miss ? `<text x="${x0}" y="${cy + 4}" class="ax" style="font-size:11px;font-weight:500">Bảng nguồn không có dòng này</text>`
      : `<line x1="${x(o)}" x2="${x(n)}" y1="${cy}" y2="${cy}" class="rv-link"/><circle cx="${x(o)}" cy="${cy}" r="5.5" class="rv-old"/><circle cx="${x(n)}" cy="${cy}" r="6" class="rv-new g-${r.group}"/>`;
    return `<g class="rv-row${r.gantt ? ' rv-click' : ''}${sel === r.id ? ' on' : ''}" data-id="${esc(r.id)}" tabindex="0" role="button" aria-label="${esc(r.label)} ${year}: ${miss ? 'không có số' : `${gw(o)} → ${gw(n)} GW, ${dtxt}`}"><rect x="0" y="${y}" width="${W}" height="${rh}" class="rv-hit"/>${lab}${dots}</g>`;
  }).join('');
  return `<svg class="pp-svg pp-rv-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Công suất ${year} theo loại nguồn: phương án trước và dự thảo">${grid}${body}${narrow ? '' : `<text x="${x1 + 14}" y="${H - 6}" class="ax" style="font-size:10.5px;font-weight:500">GW</text>`}</svg>`;
}
function rvGantt(list, width, asOf) {
  const narrow = width < 620, W = Math.max(300, width), lw = narrow ? 8 : 250, y0 = 2025, y1 = 2041, rh = narrow ? 58 : 44, top = 22;
  const x = v => lw + (W - 12 - lw) * (Math.min(Math.max(v, y0), y1) - y0) / (y1 - y0), H = top + list.length * rh + 6;
  let grid = '';
  for (let y = y0; y <= y1; y++) { const lab = !narrow || (y - y0) % 3 === 0; grid += `<line x1="${x(y)}" x2="${x(y)}" y1="${top - 4}" y2="${H - 4}" class="gl"/>${lab && y < y1 ? `<text x="${x(y) + 2}" y="${top - 8}" class="ax" style="font-size:10.5px">${y}</text>` : ''}`; }
  const nx = x(+asOf.slice(0, 4) + (+asOf.slice(5, 7) - .5) / 12);
  grid += `<line x1="${nx}" x2="${nx}" y1="${top - 4}" y2="${H - 4}" class="rv-now"/>`;
  const mark = (ms, cy, cls) => {
    if (!ms) return '';
    if (ms.open) { const a = x(ms.a), b = Math.min(x(y1), a + (narrow ? 46 : 70)); return `<line x1="${a}" x2="${b}" y1="${cy}" y2="${cy}" class="rv-open ${cls}"/><path d="M${b - 7} ${cy - 5}L${b} ${cy}L${b - 7} ${cy + 5}" class="rv-open ${cls}" fill="none"/><circle cx="${a}" cy="${cy}" r="3.5" class="rv-open-s ${cls}"/><text x="${b + 4}" y="${cy + 4}" class="rv-mtxt ${cls}">mô hình chọn</text>`; }
    if (ms.pt != null) return `<circle cx="${x(ms.pt)}" cy="${cy}" r="5.5" class="rv-pt ${cls}"/>`;
    return `<rect x="${x(ms.a)}" y="${cy - 5}" width="${Math.max(6, x(ms.b) - x(ms.a))}" height="10" rx="5" class="rv-bar ${cls}"/>`;
  };
  const body = list.map((p, i) => {
    const y = top + i * rh, oy = narrow ? y + 32 : y + 14, ny = narrow ? y + 46 : y + 30, mo = rvMs(p.old), mn = rvMs(p.new);
    const st = RV_STAGE[p.stage] + (mn && mn.open ? ' · mốc do mô hình chọn' : '');
    const lab = narrow
      ? `<text x="${lw}" y="${y + 13}" class="lb" style="font-weight:600">${esc(p.name)} <tspan class="rv-mw">· ${nf(p.mw)} MW</tspan></text><text x="${lw}" y="${y + 25}" class="rv-st st-${mn && mn.open ? 'model' : p.stage}">${esc(st)}</text>`
      : `<text x="${lw - 10}" y="${y + 18}" text-anchor="end" class="lb" style="font-weight:600">${esc(p.name)} <tspan class="rv-mw">· ${nf(p.mw)} MW</tspan></text><text x="${lw - 10}" y="${y + 32}" text-anchor="end" class="rv-st st-${mn && mn.open ? 'model' : p.stage}">${esc(st)}</text>`;
    return `<g class="rv-prow" data-id="${esc(p.id)}" tabindex="0" aria-label="${esc(p.name)}, ${nf(p.mw)} MW: ${esc(mo ? mo.text : p.old)} → ${esc(mn ? mn.text : p.new)}"><rect x="0" y="${y}" width="${W}" height="${rh}" class="rv-hit"/>${lab}${mark(mo, oy, 'o')}${mark(mn, ny, 'n')}</g>`;
  }).join('');
  return `<svg class="pp-svg pp-rv-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Mốc vận hành dự án: mốc trước và mốc trong dự thảo">${grid}${body}</svg>`;
}
function rvCsv(name, head, rows) {
  const q = v => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const blob = new Blob(['﻿' + [head, ...rows].map(r => r.map(q).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'});
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
let rvDlg;
function openRevision(year) {
  const R = P.plan.revision, D = R.doc, MX = R.mix, G = R.gantt;
  if (!rvDlg) {
    rvDlg = el('dialog', 'pp-dialog pp-drawer'); rvDlg.setAttribute('aria-labelledby', 'pp-rv-dlg-t'); document.body.append(rvDlg);
    rvDlg.addEventListener('click', e => { if (e.target === rvDlg) rvDlg.close(); });
  }
  const rowsY = MX.rows.map(r => ({cells: [r.label, {html: nf(r.v[year].old), num: 1}, {html: nf(r.v[year].new), num: 1}, {html: r.v[year].old == null ? '—' : sg(r.v[year].new - r.v[year].old, 0), num: 1}]}));
  rvDlg.innerHTML = `<div class="pp-dlg-head"><div><div class="pp-badges">${badge('st-Draft', 'Dự thảo')}${badge('', D.scenario)}</div><h3 id="pp-rv-dlg-t">Giải thích &amp; căn cứ</h3><div style="font-size:12px;color:#64748B">${esc(D.round)} · ${esc(D.version)} · ${dmy(D.date)}</div></div><button type="button" class="pp-close" aria-label="Đóng">×</button></div>
    <div class="pp-dlg-body">
      <section><h4>Hồ sơ</h4><dl class="pp-kv"><dt>Tài liệu</dt><dd>${esc(D.name)}</dd><dt>Đơn vị lập</dt><dd>${esc(D.author)}</dd><dt>Phiên bản</dt><dd>${esc(D.version)} · ${dmy(D.date)} <small style="color:#64748B">(${esc(D.date_note)})</small></dd><dt>Trạng thái</dt><dd>${esc(D.status)}</dd><dt>Kịch bản áp dụng</dt><dd>${esc(D.scenario_text)}</dd><dt>Mốc đã phê duyệt</dt><dd>${link(R.baseline.url, R.baseline.label)} ngày ${dmy(R.baseline.date)}</dd></dl></section>
      <section><h4>Ba loại mốc trên trang</h4><ul style="margin:0;padding-left:18px"><li><b>Chỉ tiêu QĐ 768</b>: mức pháp lý đang hiệu lực, dạng dải thấp–cao (chế độ “Mục tiêu QĐ 768”).</li><li><b>${esc(MX.old_label)}</b>: ${esc(MX.old_def)}.</li><li><b>${esc(MX.new_label)}</b>: kết quả kịch bản chính của dự thảo.</li></ul></section>
      <section><h4>Đọc đúng chart</h4><ul style="margin:0;padding-left:18px">${R.reading.map(s => `<li>${esc(s)}</li>`).join('')}</ul><p style="margin:6px 0 0">${esc(R.lng_reason)}</p></section>
      <section><h4>Bảng và trang trong PDF</h4><ul style="margin:0;padding-left:18px"><li>Phụ tải: ${esc(R.demand.source)}</li><li>Cơ cấu nguồn: ${esc(MX.sources['2030'].table)} (2030, tr. ${esc(MX.sources['2030'].page)}), ${esc(MX.sources['2035'].table)} (2035, tr. ${esc(MX.sources['2035'].page)})</li><li>Mốc dự án: Bảng 5.2–5.4 (tr. 182–183), 5.6 (tr. 185), 5.7 (tr. 187–188)</li><li>Vốn đầu tư: Bảng 9.1 (tr. 404)</li><li>Chọn kịch bản chính: mục 5.3.3 (tr. 233)</li></ul></section>
      <section><h4>Dữ liệu gốc</h4><details><summary>Cơ cấu công suất ${year} (MW)</summary>${table(['Loại nguồn', MX.old_label, MX.new_label, 'Chênh lệch'], rowsY, {min: 420})}</details>
        <details><summary>Mốc ${G.projects.length} dự án</summary>${table(['Dự án', 'MW', 'Mốc trước', 'Dự thảo', 'Nguồn'], G.projects.map(p => ({cells: [p.name, {html: nf(p.mw), num: 1}, p.old, p.new, `${p.table}, tr. ${p.page}`]})), {min: 520})}</details>
        <p style="margin:8px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pp-rv-btn" data-csv="mix">Tải CSV cơ cấu nguồn</button><button type="button" class="pp-rv-btn" data-csv="prj">Tải CSV mốc dự án</button></p></section>
    </div>`;
  rvDlg.querySelector('.pp-close').addEventListener('click', () => rvDlg.close());
  rvDlg.querySelectorAll('[data-csv]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.csv === 'mix') rvCsv('qhd8-co-cau-nguon.csv', ['loai_nguon', 'nam', 'phuong_an_truoc_mw', 'du_thao_kb2a_mw', 'bang', 'trang'], MX.rows.flatMap(r => ['2030', '2035'].map(y => [r.label, y, r.v[y].old, r.v[y].new, MX.sources[y].table, MX.sources[y].page])));
    else rvCsv('qhd8-moc-du-an.csv', ['du_an', 'nhom', 'mw', 'chu_dau_tu', 'moc_truoc', 'moc_du_thao', 'tinh_trang', 'vuong_mac', 'bang', 'trang'], G.projects.map(p => [p.name, RV_CAT[p.cat], p.mw, p.owner, p.old, p.new, p.status, p.issue || '', p.table, p.page]));
  }));
  if (typeof rvDlg.showModal === 'function') rvDlg.showModal(); else rvDlg.setAttribute('open', '');
}
function planRevision(host, mod) {
  const R = P.plan.revision, Q = P.plan, MX = R.mix, G = R.gantt, DM = R.demand, CX = R.capex, D = R.doc;
  const st = {mode: 'cmp', year: '2030', all: false, sel: null, cat: '', gall: false};
  // Nhãn phiên bản cạnh tiêu đề mục; câu dẫn đã là kết luận của mục.
  const head = mod.querySelector('.pp-mh');
  if (head && !head.querySelector('.pp-rv-ver')) head.insertAdjacentHTML('beforeend', `<span class="pp-rv-ver" title="${esc(D.name)} · ${esc(D.status)}">${esc(D.version)} · ${dmy(D.date)} · ${esc(D.scenario)}</span><span class="pp-badge st-Draft">Chưa phê duyệt</span>`);
  const pct = (a, b) => sg((b - a) / a * 100, 1) + '%';
  host.innerHTML = `<div class="pp-rv-demand" tabindex="0"><span>${esc(DM.label)}</span><b>${nf(DM.high.old, 1)} → ${nf(DM.high.new, 1)}</b><small>${esc(DM.unit)} · ${pct(DM.high.old, DM.high.new)}</small></div>
    <div class="viz-block pp-rv-block" data-b="mix"><div class="pp-rv-h"><div><div class="chart-title">Nguồn điện nào tăng, nguồn nào giảm?</div><div class="chart-sub pp-rv-sub"></div></div>
      <div class="pp-rv-ctl"><div class="pp-seg" role="group" aria-label="Chế độ xem"><button type="button" data-mode="cmp">So sánh hai phương án</button><button type="button" data-mode="qd">Mục tiêu QĐ 768</button></div><div class="pp-seg" role="group" aria-label="Năm"><button type="button" data-year="2030">2030</button><button type="button" data-year="2035">2035</button></div></div></div>
      <p class="pp-rv-ins"></p><div class="pp-rv-chart"></div><div class="pp-legend pp-rv-leg"></div><div class="pp-rv-more"></div><div class="pp-src pp-rv-src"></div></div>
    <div class="viz-block pp-rv-block" data-b="gantt"><div class="pp-rv-h"><div><div class="chart-title">Dự án nào đổi mốc vận hành?</div><div class="chart-sub">năm vận hành · trên: ${esc(G.old_label)} · dưới: ${esc(G.new_label)}</div></div>
      <div class="pp-rv-ctl"><div class="pp-seg pp-rv-cats" role="group" aria-label="Lọc loại dự án"><button type="button" data-cat="">Tất cả</button>${Object.entries(RV_CAT).map(([k, v]) => `<button type="button" data-cat="${k}">${esc(v)}</button>`).join('')}</div></div></div>
      <p class="pp-rv-ins">${esc(G.insight)}</p><div class="pp-rv-gantt"></div>
      <div class="pp-legend"><span><i class="rv-k o"></i>mốc trước</span><span><i class="rv-k n"></i>mốc dự thảo (điểm: một năm · thanh: khoảng năm)</span><span><i class="rv-k a"></i>→ từ năm X, do mô hình chọn</span><span><i class="rv-k now"></i>${dmy(P.as_of)}</span></div>
      <div class="pp-rv-gmore"></div><div class="pp-src">Nguồn: ${esc(D.version)} · Bảng 5.2–5.4, 5.6, 5.7 (tr. 182–188), phương án 1 dùng cho kịch bản chính</div></div>
    <div class="viz-block pp-rv-block pp-rv-capex" data-b="capex"><div class="chart-title">Vốn nguồn và vốn lưới thay đổi thế nào?</div><div class="chart-sub">${esc(CX.unit)} · ${esc(CX.period)}</div><p class="pp-rv-ins">${esc(CX.insight)}</p>
      <div class="pp-rv-cx">${(() => { const mx = Math.max(...CX.rows.map(r => r.total)); return CX.rows.map(r => `<div class="pp-rv-cxr" tabindex="0" title="${esc(r.label)}: nguồn ${nf(r.source, 1)} + lưới ${nf(r.grid, 1)} = ${nf(r.total, 1)} tỷ USD (${esc(r.ref)})"><span class="lb">${esc(r.label)}</span><div class="bar" style="width:${(r.total / mx * 100).toFixed(1)}%"><i class="s" style="flex:${r.source}"></i><i class="g" style="flex:${r.grid}"><em>lưới ${nf(r.grid, 1)}</em></i></div><b>${nf(r.total, 1)}</b></div>`).join(''); })()}</div>
      <div class="pp-legend"><span><i style="background:var(--pp-navy)"></i>Nguồn điện</span><span><i style="background:var(--pp-teal)"></i>Lưới truyền tải</span></div>
      <div class="pp-src">Nguồn: ${link(R.baseline.url, 'QĐ 768/QĐ-TTg')} · ${esc(D.version)}, Bảng 9.1 (tr. 404)</div></div>`;
  const tip = rvTip(host), byRow = Object.fromEntries(MX.rows.map(r => [r.id, r])), byPrj = Object.fromEntries(G.projects.map(p => [p.id, p]));
  const dm = host.querySelector('.pp-rv-demand'), dmTip = `<b>${esc(DM.label)}</b><br>${nf(DM.high.old, 1)} → ${nf(DM.high.new, 1)} ${esc(DM.unit)} (${sg(DM.high.diff, 1)})<br>Kịch bản cơ sở: ${nf(DM.base.old, 1)} → ${nf(DM.base.new, 1)} (${sg(DM.base.diff, 1)}; ${pct(DM.base.old, DM.base.new)})<br>Pmax 2030: ${nf(DM.pmax.old, 1)} → ${nf(DM.pmax.new, 1)} GW<br><small>${esc(DM.note)} ${esc(DM.source)}.</small>`;
  dm.addEventListener('mouseenter', e => tip.show(dmTip, dm, e)); dm.addEventListener('focus', () => tip.show(dmTip, dm)); dm.addEventListener('mouseleave', tip.hide); dm.addEventListener('blur', tip.hide);
  const mixBlock = host.querySelector('[data-b=mix]'), chart = mixBlock.querySelector('.pp-rv-chart');
  const width = node => Math.floor(node.getBoundingClientRect().width || node.parentElement.getBoundingClientRect().width || 900);
  function drawMix() {
    mixBlock.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)));
    mixBlock.querySelectorAll('[data-year]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.year === st.year)); b.disabled = st.mode === 'qd'; b.title = st.mode === 'qd' ? 'Chỉ áp dụng cho chế độ so sánh hai phương án' : ''; });
    const sub = mixBlock.querySelector('.pp-rv-sub'), ins = mixBlock.querySelector('.pp-rv-ins'), leg = mixBlock.querySelector('.pp-rv-leg'), more = mixBlock.querySelector('.pp-rv-more'), src = mixBlock.querySelector('.pp-rv-src');
    if (st.mode === 'qd') {
      sub.textContent = 'MW · dải thấp–cao theo QĐ 768 · vạch đen: thực tế cuối 2025 · gió ngoài khơi, hạt nhân: mốc 2030–2035';
      ins.textContent = R.qd768_insight || '';
      chart.innerHTML = `<div class="pp-rv-scroll">${ranges((Q.targets || []).map(t => ({label: t.source, low: t.low, high: t.high, year: t.year, color: t.color, actual: t.actual})), {aria: 'Công suất mục tiêu QĐ 768 theo nguồn'})}</div>`;
      leg.innerHTML = (Q.legend || []).map(l => `<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join('');
      more.innerHTML = ''; src.innerHTML = `Nguồn: ${link(R.baseline.url, 'QĐ 768/QĐ-TTg (15/04/2025)')} · công suất cuối 2025: ${link('https://nhandan.vn/post-933828.html', 'Nhân Dân 29/12/2025')}`;
      return;
    }
    const y = st.year, T = MX.totals[y], s = MX.sources[y];
    const sorted = [...MX.rows].sort((a, b) => { const da = a.v[y].old == null ? -1 : Math.abs(a.v[y].new - a.v[y].old), db = b.v[y].old == null ? -1 : Math.abs(b.v[y].new - b.v[y].old); return db - da; });
    const shown = st.all ? sorted : sorted.slice(0, 8);
    sub.textContent = `GW · công suất đặt năm ${y} · tổng ${gw(T.old)} → ${gw(T.new)} GW`;
    ins.textContent = MX.insight[y];
    chart.innerHTML = rvDumbbell(shown, y, width(chart), st.sel);
    leg.innerHTML = `<span><i class="rv-k o"></i>${esc(MX.old_label)}</span><span><i class="rv-k n"></i>${esc(MX.new_label)}</span><span class="pp-rv-hint">Bấm LNG, khí, than, hạt nhân để lọc dự án bên dưới</span>`;
    more.innerHTML = sorted.length > 8 ? `<button type="button" class="pp-rv-btn" data-more="mix">${st.all ? 'Thu gọn' : `Xem tất cả nguồn (${sorted.length})`}</button>` : '';
    src.innerHTML = `Nguồn: ${esc(D.version)} (${esc(D.author)}, ${dmy(D.date)}), ${esc(s.table)}, tr. ${esc(s.page)} · cột “ĐC QHĐ VIII” và KB2A · ${link(R.baseline.url, 'QĐ 768')}`;
  }
  const gHost = host.querySelector('.pp-rv-gantt'), gBlock = host.querySelector('[data-b=gantt]');
  function ganttList() {
    let ps = G.projects.filter(p => !st.cat || p.cat === st.cat);
    if (!st.gall) {
      // Thu gọn: cụm Cá Voi Xanh gộp một hàng; "Tất cả" chỉ hiện dự án trọng tâm.
      const grp = {};
      ps = ps.filter(p => { if (p.group) { (grp[p.group] = grp[p.group] || []).push(p); return false; } return true; });
      Object.entries(grp).forEach(([g, kids]) => { const info = G.groups[g] || {}, olds = kids.map(k => rvMs(k.old)), news = kids.map(k => rvMs(k.new));
        ps.push({id: 'grp:' + g, name: info.name, cat: kids[0].cat, mw: kids.reduce((a, k) => a + k.mw, 0), stage: kids[0].stage, key: info.key, kids, sub: info.sub,
          old: `${Math.min(...olds.map(m => m.a))}–${Math.max(...olds.map(m => (m.b || m.a + 1) - 1))}`, new: `${Math.min(...news.map(m => m.a))}–${Math.max(...news.map(m => (m.b || m.a + 1) - 1))}`}); });
      if (!st.cat) ps = ps.filter(p => p.key);
    }
    return ps.sort((a, b) => rvStart(a.new) - rvStart(b.new) || b.mw - a.mw);
  }
  function drawGantt() {
    gBlock.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === st.cat)));
    const all = G.projects.filter(p => !st.cat || p.cat === st.cat), list = ganttList(), shown = st.gall ? list : list.slice(0, 8);
    gHost.innerHTML = shown.length ? rvGantt(shown, width(gHost), P.as_of) : '<div class="pp-empty">Không có dự án.</div>';
    gHost._list = shown;
    const more = gBlock.querySelector('.pp-rv-gmore');
    more.innerHTML = `${all.length > shown.length || st.gall ? `<button type="button" class="pp-rv-btn" data-more="gantt">${st.gall ? 'Thu gọn' : `Xem toàn bộ ${all.length} dự án${st.cat ? '' : ' có mốc đối chiếu'}`}</button>` : ''}${st.cat ? ` <button type="button" class="pp-rv-btn ghost" data-clear>Bỏ lọc ${esc(RV_CAT[st.cat])}</button>` : ''}`;
  }
  const rowTip = r => {
    const y = st.year, v = r.v[y], s = MX.sources[y], parts = (r.parts || {})[y], note = (r.note || {})[y];
    if (v.old == null) return `<b>${esc(r.label)} · ${y}</b><br>${esc(note || 'Không có số')}`;
    return `<b>${esc(r.label)} · ${y}</b> <small>${esc(RV_GROUP[r.group])}</small><br>${esc(MX.old_label)}: <b>${nf(v.old)} MW</b><br>${esc(MX.new_label)}: <b>${nf(v.new)} MW</b><br>Chênh lệch: <b>${sg(v.new - v.old, 0)} MW</b>${parts ? `<br><small>${parts.map(p => `${esc(p[0])}: ${nf(p[1])} → ${nf(p[2])}`).join(' · ')}</small>` : ''}${note ? `<br><small>${esc(note)}</small>` : ''}<br><small>${esc(s.table)}, tr. ${esc(s.page)}${r.gantt ? ' · bấm để lọc dự án' : ''}</small>`;
  };
  const prjTip = p => {
    const mo = rvMs(p.old), mn = rvMs(p.new);
    if (p.kids) return `<b>${esc(p.name)}</b> · ${nf(p.mw)} MW<br><small>${esc(p.sub || '')}</small><br>${p.kids.map(k => `${esc(k.name)} (${nf(k.mw)} MW, ${esc(k.owner)}): ${esc(rvMs(k.old).text)} → ${esc(rvMs(k.new).text)}`).join('<br>')}<br><small>Vướng mắc: ${esc(p.kids[0].issue || '—')} · ${esc(p.kids[0].table)}, tr. ${esc(p.kids[0].page)} · bấm “Xem toàn bộ” để tách từng dự án</small>`;
    return `<b>${esc(p.name)}</b> · ${nf(p.mw)} MW <small>${esc(RV_CAT[p.cat])}</small><br>Mốc trước: <b>${esc(mo ? mo.text : p.old)}</b><br>Dự thảo: <b>${esc(mn ? mn.text : p.new)}</b>${p.owner ? `<br>Chủ đầu tư: ${esc(p.owner)}` : ''}<br>Tình trạng (theo hồ sơ): ${esc(p.status)}${p.issue ? `<br>Vướng mắc: ${esc(p.issue)}` : ''}<br><small>${esc(p.table)}, tr. ${esc(p.page)}</small>`;
  };
  const prjOf = id => id.startsWith('grp:') ? (gHost._list || []).find(p => p.id === id) : byPrj[id];
  host.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && host.contains(b)) {
      if (b.dataset.mode) { st.mode = b.dataset.mode; drawMix(); }
      else if (b.dataset.year && !b.disabled) { st.year = b.dataset.year; drawMix(); }
      else if (b.dataset.more === 'mix') { st.all = !st.all; drawMix(); }
      else if (b.dataset.more === 'gantt') { st.gall = !st.gall; drawGantt(); }
      else if (b.dataset.cat != null) { st.cat = b.dataset.cat; st.gall = false; st.sel = Object.values(byRow).find(r => r.gantt === st.cat)?.id || null; drawGantt(); drawMix(); }
      else if ('clear' in b.dataset) { st.cat = ''; st.gall = false; st.sel = null; drawGantt(); drawMix(); }
      return;
    }
    const g = e.target.closest('.rv-row');
    if (g && byRow[g.dataset.id]?.gantt) { const r = byRow[g.dataset.id], off = st.sel === r.id; st.sel = off ? null : r.id; st.cat = off ? '' : r.gantt; st.gall = false; drawMix(); drawGantt(); tip.hide(); }
  });
  host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.rv-row')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', {bubbles: true})); } if (e.key === 'Escape') tip.hide(); });
  const over = (e, focus) => {
    const g = e.target.closest?.('.rv-row,.rv-prow'); if (!g) { if (!focus) tip.hide(); return; }
    if (g.classList.contains('rv-row')) tip.show(rowTip(byRow[g.dataset.id]), g, focus ? null : e);
    else { const p = prjOf(g.dataset.id); if (p) tip.show(prjTip(p), g, focus ? null : e); }
  };
  host.addEventListener('mousemove', e => over(e)); host.addEventListener('mouseleave', tip.hide);
  host.addEventListener('focusin', e => over(e, true)); host.addEventListener('focusout', tip.hide);
  drawMix(); drawGantt();
  // Vẽ lại theo bề rộng mới (xoay màn hình, mở sidebar, đổi tab).
  let lastW = 0;
  const ro = new ResizeObserver(() => { const w = width(chart); if (w && Math.abs(w - lastW) > 8) { lastW = w; drawMix(); drawGantt(); } });
  ro.observe(host);
}

/* ---------- số liệu minh họa ---------- */
const DATA = {
  kpis: (host, m) => { host.innerHTML = kpis(m.data.items); },
  plan: (host, m) => {
    const Q = P.plan || {};
    if (Q.revision) { planRevision(host, host.closest('.pp-module') || host.parentElement.parentElement); return; }
    host.innerHTML = `<div class="viz-block"><div class="chart-title">Công suất mục tiêu 2030 so với cuối 2025</div><div class="chart-sub">MW · dải thấp–cao theo QĐ 768 · vạch đen: thực tế cuối 2025</div>${ranges((Q.targets || []).map(t => ({label: t.source, low: t.low, high: t.high, year: t.year, color: t.color, actual: t.actual})), {aria: 'Công suất mục tiêu QĐ 768 theo nguồn'})}<div class="pp-legend">${(Q.legend || []).map(l => `<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join('')}</div></div>`;
  },
  pipeline: host => {
    const PL = P.pipeline || [], ST = P.pipeline_status || [], tl = [...new Set(PL.map(p => p.tech_label))], pal = ['#1D2678', '#2938A8', '#59C5C8', '#861C52', '#8997D6', '#c29100'];
    host.innerHTML = `<div class="viz-block"><div class="chart-title">MW theo giai đoạn triển khai</div><div class="chart-sub">MW · ${PL.length} dự án lớn đã xác minh</div><div id="chPolicyPipeline"></div></div>`;
    mountChart(document.getElementById('chPolicyPipeline'), {categories: ST.map(s => s.label), series: tl.map((t, i) => ({name: t, color: pal[i % pal.length], values: ST.map(s => PL.filter(p => p.status === s.id && p.tech_label === t).reduce((a, p) => a + (+p.mw || 0), 0) || null)})), unit: 'MW', digits: 0, stackable: true, key: 'pp-14-pipe', aria: 'MW dự án theo giai đoạn'}, 'stack');
  },
  ceilings: host => {
    const F = P.price_frameworks || [], fams = [...new Set(F.map(f => f.family))];
    const REG = {'Bắc Bộ': 'Bắc', 'Nam Trung Bộ': 'Trung', 'Nam Bộ': 'Nam'}, rg = f => REG[f.region] || f.region;
    host.innerHTML = `<div class="pp-controls"><label>Công nghệ <select data-k="fam">${fams.map(f => `<option>${esc(f)}</option>`).join('')}</select></label><label>Vùng <select data-k="reg"></select></label><label>Loại dự án <select data-k="kind"></select></label><label>Năm <select data-k="year"></select></label></div>
      <div class="viz-block"><div class="chart-title">Trần khung giá phát điện theo năm</div><div class="chart-sub">đ/kWh, chưa VAT · trần đàm phán, không phải giá PPA</div><div id="chPolicyCeilingYoY"></div><div class="pp-dchips pp-yoy"></div></div>`;
    const [fam, reg, kind, year] = ['fam', 'reg', 'kind', 'year'].map(k => host.querySelector(`[data-k=${k}]`)), out = host.querySelector('.pp-yoy');
    fam.value = fams.includes(store.get('pp-22-fam')) ? store.get('pp-22-fam') : 'Điện gió';
    const opts = () => {
      const rows = F.filter(f => f.family === fam.value), regs = [...new Set(rows.map(rg))], main = ['Bắc', 'Trung', 'Nam'].filter(r => regs.includes(r));
      reg.innerHTML = (main.length ? main : regs).map(r => `<option>${esc(r)}</option>`).join(''); reg.disabled = reg.options.length < 2;
      kind.innerHTML = '<option value="">Tất cả</option>' + [...new Set(rows.map(r => r.label))].map(l => `<option>${esc(l)}</option>`).join('');
      year.innerHTML = '<option value="">So sánh các năm</option>' + [...new Set(rows.map(r => r.year))].sort().map(y => `<option>${y}</option>`).join('');
    };
    const draw = () => {
      let rows = F.filter(f => f.family === fam.value && (rg(f) === reg.value || f.region === 'Toàn quốc')).map(f => REG[f.region] ? {...f, label: f.label + ' (vùng biển ' + f.region + ')', base: f.label} : f.region === 'Toàn quốc' && reg.value !== 'Toàn quốc' ? {...f, label: f.label + ' (cả nước)', base: f.label} : {...f, base: f.label});
      if (kind.value) rows = rows.filter(r => r.base === kind.value);
      if (year.value) rows = rows.filter(r => String(r.year) === year.value);
      const kinds = [...new Set(rows.map(r => r.label))], years = [...new Set(rows.map(r => r.year))].sort(), pal = ['#8997D6', '#2938A8'];
      const h = document.getElementById('chPolicyCeilingYoY'); h.innerHTML = '';
      if (!rows.length) { h.innerHTML = '<div class="pp-empty">Không có khung giá khớp lựa chọn.</div>'; out.innerHTML = ''; return; }
      mountChart(h, {categories: kinds, series: years.map((y, i) => ({name: String(y), color: years.length > 1 ? pal[i % 2] : '#2938A8', values: kinds.map(k => rows.find(r => r.label === k && r.year === y)?.ceiling ?? null)})), unit: 'đ/kWh', digits: 0, labels: true, key: 'pp-22-' + fam.value + reg.value + kind.value + year.value, aria: 'Trần khung giá phát điện'}, 'bar');
      // Thay đổi so với khung năm trước: một chip mỗi loại hình, văn bản khi rê chuột.
      out.innerHTML = year.value ? '' : kinds.map(k => {
        const a = rows.filter(r => r.label === k).sort((x, y) => x.year - y.year), prev = a.length > 1 ? a.at(-2) : null, cur = a.at(-1);
        if (!prev) return '';
        const pc = (cur.ceiling - prev.ceiling) / prev.ceiling * 100;
        return `<span class="pp-dc ${pc >= 0 ? 'd-up' : 'd-down'}"${tip(`${nf(prev.ceiling, 2)} (${prev.year}) → ${nf(cur.ceiling, 2)} (${cur.year}) đ/kWh · ${cur.decision}`)}><b aria-hidden="true">${pc >= 0 ? '▲' : '▼'}</b>${esc(k)}<small>${sg(pc, 1)}%</small></span>`;
      }).join('');
      store.set('pp-22-fam', fam.value);
    };
    fam.addEventListener('change', () => { opts(); draw(); });
    [reg, kind, year].forEach(s => s.addEventListener('change', draw));
    opts(); draw();
  },
  transitional: host => {
    const T = P.transitional || {};
    host.innerHTML = `<div class="viz-block"><div class="chart-title">Dự án tái tạo chuyển tiếp theo tình trạng giá</div><div class="chart-sub">MW · ${esc(T.as_of_label || '')} · các nhóm chồng lấn</div>${hbars((T.rows || []).map(r => ({label: `${r.label} (${r.projects} dự án)`, value: r.mw, text: r.mw_text || nf(r.mw) + ' MW', color: r.color})), {labelWidth: 300, unit: 'MW', aria: 'Dự án chuyển tiếp theo tình trạng giá'})}</div>`;
  },
  retail: host => {
    const R = P.retail_tariff || [];
    host.innerHTML = `<div class="viz-block"><div class="chart-title">Giá bán lẻ bình quân qua các lần điều chỉnh</div><div class="chart-sub">đ/kWh, chưa VAT</div><div id="chPolicyRetail"></div></div>`;
    mountChart(document.getElementById('chPolicyRetail'), {categories: R.map(r => dmy(r.date)), series: [{name: 'Giá bán lẻ bình quân', color: '#2938A8', values: R.map(r => r.price)}], unit: 'đ/kWh', digits: 0, labels: true, zeroBase: false, key: 'pp-25-retail', aria: 'Giá bán lẻ điện bình quân'}, 'line');
  },
  qcmix: host => {
    const mix = (P.market || {}).mix || [], W = 900, lw = 190, rh = 40, top = 22, H2 = top + mix.length * rh + 8, x = v => lw + (W - lw - 20) * v / 100;
    const seg = (x0, w, fill, ink, text) => `<rect x="${x0.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="22" rx="4" fill="${fill}"/>` + (text ? `<text x="${(x0 + 8).toFixed(1)}" y="15" class="vl" fill="${ink}">${esc(text)}</text>` : '');
    const rows = mix.map((r, i) => { const mt = `${r.market_text || (100 - r.contract) + '%'} giá thị trường`, small = x(100) - x(r.contract) < 90;
      return `<g transform="translate(0 ${top + i * rh})"><text x="${lw - 10}" y="15" text-anchor="end" class="lb" style="font-weight:600">${esc(r.label)}</text>${seg(x(0), x(r.contract) - x(0) - 1, '#1D2678', '#fff', `${r.contract_text || r.contract + '%'} giá hợp đồng${small ? ' · ' + mt : ''}`)}${seg(x(r.contract) + 1, x(100) - x(r.contract) - 1, r.market_fill || '#F2B8A2', '#7a2e1c', small ? '' : mt)}<title>${esc(r.label)}: ${esc(r.note || '')}</title></g>`; }).join('');
    host.innerHTML = `<div class="viz-block"><div class="chart-title">Mỗi kWh được trả theo giá nào?</div><div class="chart-sub">${rich('% sản lượng năm 2026 · vạch: sàn [[Qc]] 60%')}</div><svg class="pp-svg" viewBox="0 0 ${W} ${H2}" role="img" aria-label="Tỷ lệ sản lượng theo giá hợp đồng và giá thị trường"><line x1="${x(60)}" x2="${x(60)}" y1="${top - 8}" y2="${H2 - 4}" stroke="#861C52" stroke-dasharray="4 3"/>${rows}</svg></div>`;
  },
  quota: host => {
    const C2 = P.carbon || {};
    host.innerHTML = `<div class="viz-block"><div class="chart-title">${esc(C2.intensity_title || '')}</div><div class="chart-sub">${esc(C2.intensity_sub || '')}</div>${hbars((C2.intensity || []).map(r => ({label: r.label, value: r.value, text: r.text, color: r.color})), {labelWidth: 220, unit: C2.intensity_unit || '', aria: 'Hạn ngạch phát thải theo nhà máy'})}</div>`;
  }
};
/* ---------- nội dung tra cứu thêm theo mục (trong phần gập) ---------- */
const REF = {
  pipeline: () => { const PL = [...(P.pipeline || [])].sort((a, b) => (a.cod_actual || a.cod_plan || '9').localeCompare(b.cod_actual || b.cod_plan || '9')), ST = P.pipeline_status || [];
    return `<div class="viz-block"><div class="chart-title">Tiến độ từng dự án: khởi công → COD</div><div class="chart-sub">◇ COD kế hoạch · ◆ COD thực tế · đường đỏ: ${dmy(P.as_of)}</div>${gantt(PL.map(p => ({name: p.name, mw: p.mw_label || nf(p.mw), start: p.start, end: p.cod_plan, actual: p.cod_actual, status: p.status, color: (P.tech_colors || {})[p.tech]})), {aria: 'Tiến độ dự án'})}</div>`
      + table(['Dự án', 'MW', 'Công nghệ', 'Chủ đầu tư', 'Giai đoạn', 'COD', 'Nguồn'], PL.map(p => ({cells: [p.name, {html: esc(p.mw_label || nf(p.mw)), num: 1}, p.tech_label, p.owner, (ST.find(s => s.id === p.status) || {}).label || p.status, p.cod_actual ? 'thực tế ' + p.cod_actual : p.cod_plan || '—', {html: link(p.source_url, p.source_label || 'nguồn')}]})), {min: 820}); },
  ceilings: () => { const F = P.price_frameworks || [];
    const all = [...new Set(F.map(f => f.family + '|' + f.label))].map(key => { const [fa, lb] = key.split('|'), a = F.filter(f => f.family === fa && f.label === lb), y = Math.max(...a.map(r => r.year)), cur = a.filter(r => r.year === y);
      return {cells: [fa, lb, String(y), cur.map(r => (cur.length > 1 ? r.region + ' ' : '') + nf(r.ceiling, 2)).join(' · '), cur[0].decision + (cur[0].decision_date ? ' (' + dmy(cur[0].decision_date) + ')' : '')]}; });
    return `<p><b>Khung mới nhất từng loại hình</b> (đ/kWh, chưa VAT)</p>${table(['Nhóm', 'Loại hình', 'Năm', 'Trần theo vùng', 'Văn bản'], all, {min: 620})}<p><b>Chưa có khung năm hiện tại:</b></p><ul>${(P.pending_frameworks || []).map(x => `<li>${rich(x)}</li>`).join('')}</ul>`; },
  price_types: () => table(['Loại giá', 'Bản chất', 'Đơn vị · kỳ', 'Mức gần nhất', 'Áp dụng cho'], (P.price_types || []).map(t => ({cells: [{html: `<b>${rich(t.type)}</b>`}, t.nature, t.unit, {html: rich(t.latest || '—')}, t.applies]})), {min: 720}),
  dppa: () => { const D = P.dppa || {};
    return `<p><b>PPA truyền thống so với DPPA</b></p>${table(['Khía cạnh', 'PPA với EVN/EPTC', 'DPPA qua lưới quốc gia'], (D.compare || []).map(r => ({cells: [{html: `<b>${rich(r.aspect)}</b>`}, r.ppa, r.dppa]})), {min: 620})}<p><b>Thay đổi theo văn bản</b></p>${table(['Nội dung', 'Trước', 'Sau', 'Văn bản'], (D.changes || []).map(r => ({cells: [r.item, r.before, {html: `<b>${rich(r.after)}</b>`}, r.doc]})), {min: 620})}`; },
  plan: () => { const Q = P.plan || {};
    return `<p><b>Chỉ tiêu 2030</b></p>${table(['Chỉ tiêu', 'Mục tiêu'], (Q.headline || []).map(r => ({cells: [r[0], r[1]]})), {min: 420})}<p><b>Đợt điều chỉnh lần 2 (chưa phê duyệt)</b></p>${table(['Chỉ tiêu', 'QĐ 768', 'Đề xuất', 'Trạng thái'], (Q.revisions || []).map(r => ({cells: [r.item, r.current, r.proposal, r.status]})), {min: 620})}`; },
  market: () => table(['Thành phần', 'Cơ chế', 'Mức đã xác minh'], ((P.market || {}).components || []).map(c => ({cells: [{html: `<b>${rich(c.item)}</b>`}, c.rule, {html: rich(c.value || '—')}]})), {min: 520}),
  taxes: () => table(['Thuế / phí', 'Phân khúc', 'Trước', 'Hiện hành', 'Loại chi phí'], (P.taxes || []).map(t => ({cells: [{html: `<b>${rich(t.item)}</b>`}, t.segment, {html: rich(t.previous)}, {html: rich(t.current)}, t.cost_type]})), {min: 760}),
  trade: () => table(['Chỉ tiêu / văn bản', 'Nội dung', 'Lưu ý'], ((P.trade || {}).facts || []).map(f => ({cells: [{html: `<b>${rich(f.item)}</b>`}, {html: rich(f.value)}, f.caveat || '—']})), {min: 620}),
  carbon: () => table(['Nội dung', 'Quy định', 'Kênh tới doanh nghiệp'], ((P.carbon || {}).facts || []).map(f => ({cells: [{html: `<b>${rich(f.item)}</b>`}, {html: rich(f.value)}, f.channel || '—']})), {min: 620}),
  grid: () => table(['Chỉ tiêu / văn bản', 'Nội dung', 'Kênh tới doanh nghiệp'], ((P.grid || {}).facts || []).map(f => ({cells: [{html: `<b>${rich(f.item)}</b>`}, {html: rich(f.value)}, {html: rich(f.channel || '—')}]})), {min: 620})
};
const REF_BY_MODULE = {'1.1': 'plan', '2.1': 'price_types', '2.2': 'ceilings', '2.4': 'dppa'};
// Thứ tự trong khung hình: số liệu (chart) trước sơ đồ ở các mục mà chart là câu trả lời chính.
const DATA_FIRST = new Set(['1.1', '2.2']);

/* ---------- mục: câu hỏi · kết luận · hình · doanh nghiệp · phần gập ---------- */
function renderModule(m) {
  const host = document.getElementById('pp-m-' + m.id.replace('.', '-')); if (!host) return;
  const af = m.affected || {}, cos = ['direct', 'indirect', 'potential'].flatMap(k => (af[k] || []).map(c => ({...c, k})));
  const drafts = (m.drafts || []).map(id => byId[id]).filter(Boolean), pols = (m.policies || []).map(id => byId[id]).filter(Boolean), type = m.how?.type;
  // 1.1 có so sánh dự thảo: bỏ dải badge định hướng cũ (lặp ý với chart cơ cấu nguồn); nút dự thảo mở ngăn Giải thích & căn cứ.
  const rev = m.data?.type === 'plan' && P.plan?.revision;
  const how = !rev && VIS[type] ? VIS[type](m.how) : '', full = FULL[type] ? FULL[type](m.how) : '';
  const vis = `${how ? `<div class="pp-howv">${how}</div>` : ''}`, data = m.data ? '<div class="pp-data"></div>' : '';
  host.innerHTML = `<header class="pp-mh"><span class="pp-code">${esc(m.id)}</span><h3 class="pp-title">${rich(m.title)}</h3></header>
    <p class="pp-concl">${rich(m.conclusion)}</p>
    <div class="pp-vis">${DATA_FIRST.has(m.id) ? data + vis : vis + data}${m.milestones ? timeline(m.milestones) : ''}</div>
    <div class="pp-foot">${(m.implication?.channels || []).map(c => `<span class="pp-chan">${esc(c)}</span>`).join('')}${cos.length ? `<span class="pp-sep"></span>${cos.map(c => `<span class="pp-chip t-${c.k}" title="${esc(ETYPE[c.k])}${c.n ? ': ' + esc(plain(c.n)) : ''}">${esc(c.t)}</span>`).join('')}` : ''}${rev ? `<button type="button" class="pp-draftb pp-rv-open" title="Hồ sơ, kịch bản, định nghĩa mốc, bảng/trang PDF và dữ liệu gốc">Dự thảo: ${esc(rev.doc.round)} · Giải thích &amp; căn cứ</button>` : drafts.map(p => `<button type="button" class="pp-draftb pp-open" data-id="${esc(p.policy_id)}"${tip(p.radar_change || p.regulatory_change)}>Dự thảo: ${esc(p.short_name || p.policy_name)}</button>`).join('')}</div>
    <details class="research-fold pp-detail"><summary>Giải thích & căn cứ</summary><div class="research-detail">
      <p class="pp-x">${rich(m.quick)}</p>${m.pitfall ? `<p class="pp-pit"><b>Điều dễ nhầm:</b> ${rich(m.pitfall)}</p>` : ''}
      ${m.implication?.text ? `<p class="pp-x"><b>Hàm ý kinh tế:</b> ${rich(m.implication.text)}</p>` : ''}
      ${full ? `<div class="pp-full">${full}</div>` : ''}
      ${cos.some(c => c.n) ? `<div class="pp-who">${['direct', 'indirect', 'potential'].filter(k => (af[k] || []).length).map(k => `<div class="pp-tier t-${k}"><span class="pp-tier-l">${ETYPE[k]}</span><div>${tickers(af[k])}</div></div>`).join('')}${af.note ? `<p class="pp-pnote">${rich(af.note)}</p>` : ''}</div>` : ''}
      <dl class="pp-kv">${(m.framework || []).map(([k, v]) => `<dt>${rich(k)}</dt><dd>${rich(v)}</dd>`).join('')}</dl>
      ${drafts.length ? `<div class="pp-drafts"><b>Đang được xem xét, chưa áp dụng</b>${drafts.map(p => `<p><button type="button" class="pp-more pp-open" data-id="${esc(p.policy_id)}">${esc(p.short_name || p.policy_name)}</button>: ${rich(p.radar_change || p.regulatory_change)}</p>`).join('')}</div>` : ''}
      ${m.gap ? `<div class="pp-gap data-gap"><b>Thiếu dữ liệu:</b> ${rich(m.gap)}</div>` : ''}
      ${REF_BY_MODULE[m.id] ? `<div class="pp-ref">${REF[REF_BY_MODULE[m.id]]()}</div>` : ''}${pols.length ? `<p><b>Văn bản</b> (bấm để mở phân tích chi tiết):</p><ul class="pp-pols">${pols.map(policyRow).join('')}</ul>` : ''}${srcLine(m.sources, P.as_of)}</div></details>`;
  // Chart không nằm trong mục thu gọn: khối hình (vd. tiến độ dự án) đưa vào khung hình; bảng vẫn ở trong.
  host.querySelectorAll('.pp-detail .viz-block').forEach(v => { if (v.querySelector('svg, canvas')) host.querySelector('.pp-vis').append(v); });
  if (m.data && DATA[m.data.type]) { try { DATA[m.data.type](host.querySelector('.pp-data'), m); } catch (e) { console.error('power-policy data', m.id, e); } }
  if (type === 'dppa') { try { dppaInit(host); } catch (e) { console.error('power-policy dppa', e); } }
}

/* ---------- tab, mục lục, trạng thái URL ---------- */
const panes = [...root.querySelectorAll('.pp-tabpane')];
const tabbar = document.getElementById('pp-tabs');
function setParam(tab, mod) {
  try { const u = new URL(location.href); u.searchParams.set('policy', tab); if (mod) u.searchParams.set('m', mod); else u.searchParams.delete('m'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function showTab(id, opts = {}) {
  const i = panes.findIndex(p => p.dataset.pane === id); if (i < 0) return;
  panes.forEach((p, k) => { p.hidden = k !== i; });
  [...tabbar.querySelectorAll('button')].forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('pp-tab', id);
  if (!opts.silent) setParam(id, opts.mod);
  if (opts.mod) { const t = document.getElementById('pp-m-' + opts.mod.replace('.', '-')); if (t) requestAnimationFrame(() => t.scrollIntoView({block: 'start'})); }
  else if (opts.scroll) tabbar.scrollIntoView({block: 'start'});
  window.dispatchEvent(new Event('resize'));
}
function buildNav() {
  tabbar.setAttribute('role', 'tablist'); tabbar.setAttribute('aria-label', 'Nhóm cơ chế');
  // 25/11/2026: chỉ còn 2 tab chính (bỏ Cẩm nang cơ chế và Tra cứu theo yêu cầu người dùng).
  TABS.map(t => [t.id, `${t.n}. ${t.label}`]).forEach(([id, label]) => {
    const b = el('button', '', esc(label)); b.type = 'button'; b.dataset.go = id; b.setAttribute('role', 'tab'); b.id = 'pp-tabbtn-' + id;
    const pane = panes.find(p => p.dataset.pane === id); if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); }
    tabbar.append(b);
  });
  tabbar.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...tabbar.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.click(); n.focus(); });
  TABS.forEach(t => {
    const pane = panes.find(p => p.dataset.pane === t.id), toc = pane?.querySelector('.pp-toc'); if (!toc) return;
    toc.innerHTML = `<ol>${t.modules.map(id => `<li><a href="#pp-m-${id.replace('.', '-')}" data-mod="${id}"><span>${id}</span>${esc(HB[id]?.short || '')}</a></li>`).join('')}</ol>`;
    toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); document.getElementById('pp-m-' + a.dataset.mod.replace('.', '-'))?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(t.id, a.dataset.mod); });
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod, toc = e.target.closest('.pp-tabpane')?.querySelector('.pp-toc'); toc?.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.pp-module[data-mod]').forEach(m => io.observe(m));
  }
}

/* ---------- chạy ---------- */
root.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { showTab(g.dataset.go, {scroll: true}); return; }
  if (e.target.closest('a')) return;
  if (e.target.closest('.pp-rv-open')) { const y = root.querySelector('#pp-m-1-1 [data-year][aria-pressed="true"]')?.dataset.year || '2030'; openRevision(y); return; }
  const t = e.target.closest('.pp-row,.pp-open'); if (t) openPolicy(t.dataset.id);
});
root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pp-row')) { e.preventDefault(); openPolicy(e.target.dataset.id); } });
Object.values(HB).forEach(m => { try { renderModule(m); } catch (e) { console.error('power-policy', m.id, e); } });
buildNav();
const q = new URLSearchParams(location.search), qt = q.get('policy'), qm = q.get('m');
const start = panes.some(p => p.dataset.pane === qt) ? qt : qm ? (TABS.find(t => t.modules.includes(qm)) || {}).id : store.get('pp-tab');
showTab(panes.some(p => p.dataset.pane === start) ? start : TABS[0]?.id, {silent: true});
// Link sâu ?m=2.4: cuộn sau khi các script chung đã chọn tab lớn và đưa trang về đầu.
if (qm && HB[qm]) { const go = () => setTimeout(() => { const pol = document.getElementById('mt2-pp-policy'); if ((pol && !pol.hidden) || document.querySelector('.majorpane.active')?.dataset.tab === 'mt4') document.getElementById('pp-m-' + qm.replace('.', '-'))?.scrollIntoView({block: 'start'}); }, 400); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
})();
