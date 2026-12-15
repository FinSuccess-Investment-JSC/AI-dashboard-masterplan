/* Dầu khí › Thượng nguồn VN (08/12/2026, nâng cấp sub-tab 01 theo prompt mục 1.1 và 1.10). mount(host) do oil-frame.js gọi, PICT dời thẻ vào câu hỏi.
   · #up-projects  1.1 Tiến độ dự án dầu khí mới: timeline (HTML), dữ liệu data/oil-projects.js (scripts/build_oil_projects.py ← data/oil-projects/projects.json).
                   Mốc có ngày → hình thoi; mốc chỉ có tháng/quý/năm → khối phủ hết kỳ đó (không tự gán ngày); kế hoạch viền đứt; định hướng chưa FID màu xám.
                   Lịch sử điều chỉnh tiến độ trong tooltip (không ghi đè kế hoạch cũ). Thay bảng dau-khi-19 (bảng cũ vào "Nội dung khác của tab cũ").
   · #up-export    1.10 Xuất khẩu dầu thô: lượng (cột), đơn giá bình quân (đường), kim ngạch, YoY, mùa vụ; dữ liệu data/oil-crude-export.js
                   (scripts/build_oil_crude_export.py: Hải quan trong data/oil-public-data.js + WiData nguồn Hải quan 2010–nay). Thay #chExpCrude.
   Cơ cấu thị trường xuất khẩu do agent Thương mại làm thẻ riêng. */
(() => {
'use strict';
if (window.OilUpstream) return;
window.OilUpstream = {mount: () => null};
const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const pc = v => v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '') + nf(v, 1) + '%';
const dmy = iso => { const [y, m, d] = iso.split('-'); return d ? `${d}/${m}/${y}` : m ? `${m}/${y}` : y; };

function style() {
  if ($('#up-style')) return; const st = el('style'); st.id = 'up-style';
  st.textContent = `.up-ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:2px 0 8px}
.up-seg{display:inline-flex;border:1px solid #d5daea;border-radius:8px;overflow:hidden;background:#fff}
.up-seg button,.up-tb{appearance:none;border:0;background:transparent;font:600 12px/1 Inter,system-ui,sans-serif;color:#46526e;padding:7px 11px;cursor:pointer;white-space:nowrap}
.up-seg button+button{border-left:1px solid #e3e7f2}.up-seg button:hover:not(:disabled),.up-tb:hover{background:#eef1fb}.up-seg button.on,.up-seg button.on:hover{background:#2938A8;color:#fff}.up-seg button:disabled{opacity:.4;cursor:not-allowed}
.up-tb{border:1px solid #d5daea;border-radius:8px;background:#fff;margin-left:auto}.up-tb[aria-pressed=true]{background:#eef1fb;border-color:#2938A8;color:#2938A8}
.up-leg{display:flex;flex-wrap:wrap;gap:6px 14px;font:600 12px Inter,system-ui,sans-serif;color:#46526e;margin:2px 0 8px}.up-leg span{display:inline-flex;align-items:center;gap:6px}
.up-leg i{display:inline-block;width:18px;height:10px;border-radius:3px}.up-leg i.l{height:3px;width:16px;border-radius:2px}.up-leg i.dm{width:10px;height:10px;transform:rotate(45deg);border-radius:2px}
.gp{border:1px solid #E6E9F2;border-radius:10px;background:#fff;overflow:hidden}.gp-head,.gp-row{display:grid;grid-template-columns:minmax(170px,27%) 1fr}
.gp-head{background:#F5F7FC;border-bottom:1px solid #DCE1EE}.gp-axis{position:relative;height:30px}.gp-axis span{position:absolute;top:8px;text-align:center;font:600 11.5px Inter,sans-serif;color:#6B7392;border-left:1px solid #E6E9F2;box-sizing:border-box}
.gp-sec{grid-column:1/-1;background:#F8F9FD;border-bottom:1px solid #EDF0F7;padding:5px 12px;font:700 11.5px Inter,sans-serif;color:#46526e;letter-spacing:.02em}
.gp-row{min-height:54px;border-bottom:1px solid #F0F2F8}.gp-row:last-child{border-bottom:0}.gp-row[hidden]{display:none}
.gp-name{padding:6px 12px;display:flex;flex-direction:column;justify-content:center;border-right:1px solid #DCE1EE;gap:1px}
.gp-name b{font:700 13px/1.3 Inter,sans-serif;color:#1F2A5C}.gp-name small{font-size:11.5px;color:#6B7392;line-height:1.35}
.gp-tag{display:inline-block;font:700 10px/1 Inter,sans-serif;padding:3px 5px;border-radius:4px;margin-right:5px;vertical-align:1px}.gp-tag.oil{background:#E8EAF8;color:#2938A8}.gp-tag.gas{background:#DDF3F2;color:#0E7F7B}
.gp-lane{position:relative;height:54px}.gp-g{position:absolute;top:0;bottom:0;border-left:1px solid #F0F2F8}.gp-now{position:absolute;top:0;bottom:0;border-left:2px dashed #E5484D;opacity:.7;z-index:2;pointer-events:none}
.gp-x{position:absolute;box-sizing:border-box;cursor:pointer;z-index:3;outline:none}.gp-x:focus-visible{box-shadow:0 0 0 2px #2938A8}
.gp-dm{top:20px;width:14px;height:14px;margin-left:-7px;transform:rotate(45deg);border-radius:2px}
.gp-blk{top:15px;height:24px;border-radius:6px;min-width:8px}
.gp-x.done{background:#2E8B6E}.gp-x.ongoing{background:#2938A8}.gp-x.plan{background:repeating-linear-gradient(135deg,#E4DEF7 0 5px,#F1EEFB 5px 10px);border:2px dashed #8B7FD0}
.gp-x.unconfirmed{background:#FFF6E0;border:2px dashed #C9A64A}.gp-x.indicative{background:repeating-linear-gradient(135deg,#ECEEF3 0 5px,#F7F8FA 5px 10px);border:2px dashed #A3AABD}
.gp-ghost{position:absolute;top:15px;height:24px;border-radius:6px;border:1.5px dotted #9AA3B8;box-sizing:border-box;pointer-events:none;z-index:1}
.gp-lb{position:absolute;top:17px;font:600 11.5px/1.3 Inter,sans-serif;color:#3B4256;white-space:nowrap;pointer-events:none;z-index:2}
.gp-lb.r{transform:translateX(-100%)}
.up-tip{position:fixed;z-index:9999;max-width:min(380px,calc(100vw - 16px));box-sizing:border-box;background:#fff;color:#3B4256;border:1px solid #D9DEF0;border-radius:10px;box-shadow:0 8px 28px rgba(31,42,92,.2);padding:10px 14px;font:12.5px/1.5 Inter,sans-serif}
.up-tip b{color:#1F2A5C}.up-tip .h{font-size:13.5px;margin-bottom:3px;display:block}.up-tip .s{font-size:11.5px;color:#6B7392;border-top:1px solid #EDF0F7;padding-top:5px;margin-top:6px}
.up-tbl{max-height:360px;overflow:auto;border:1px solid #e3e7f2;border-radius:8px}.up-tbl[hidden]{display:none}.up-tbl table{width:100%;border-collapse:collapse;font:12px Inter,system-ui,sans-serif;color:#2d3652}
.up-tbl th{position:sticky;top:0;background:#f1f3f9;text-align:left;font-weight:700;padding:7px 9px}.up-tbl td{padding:6px 9px;border-top:1px solid #edf0f7;vertical-align:top}
.up-note{font-size:12px;color:#6b7691;margin-top:6px;line-height:1.5}
.gp-axis .s{display:none}
@media (max-width:700px){.gp-head,.gp-row{grid-template-columns:118px 1fr}.gp-lb{display:none}.gp-name small.d{display:none}.gp-name small{font-size:10.5px}.gp-name b{font-size:12px}.gp-axis span{font-size:10px}.gp-axis .f{display:none}.gp-axis .s{display:inline}.gp-axis span:nth-child(even) .s{visibility:hidden}}`;
  document.head.append(st);
}
const seg = (opts, cur, on) => { const g = el('div', 'up-seg'); g.setAttribute('role', 'group');
  opts.forEach(([v, t, tip]) => { const b = el('button', v === cur ? 'on' : '', t); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', String(v === cur)); if (tip) b.title = tip;
    b.addEventListener('click', () => { if (b.disabled || b.classList.contains('on')) return; g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); on(v); }); g.append(b); });
  return g; };
const tipEl = () => { let t = $('.up-tip'); if (!t) { t = el('div', 'up-tip'); t.hidden = true; document.body.append(t); } return t; };
const bindTip = (root) => root.querySelectorAll('[data-tip]').forEach(n => {
  const show = e => { const t = tipEl(); t.innerHTML = n.dataset.tip; t.hidden = false; const r = (e.currentTarget || n).getBoundingClientRect();
    t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2)) + 'px';
    t.style.top = (r.bottom + t.offsetHeight + 12 > innerHeight ? r.top - t.offsetHeight - 8 : r.bottom + 8) + 'px'; };
  const hide = () => { const t = $('.up-tip'); if (t) t.hidden = true; };
  n.addEventListener('mouseenter', show); n.addEventListener('focus', show); n.addEventListener('mouseleave', hide); n.addEventListener('blur', hide); });

/* ---------- 1.1 Timeline dự án ---------- */
const STATUS = {done: ['Đã thực hiện', '#2E8B6E'], ongoing: ['Đang triển khai', '#2938A8'], planned: ['Kế hoạch', '#8B7FD0'], undetermined: ['Chưa xác định', '#A3AABD']};
const STATE_VI = {done: 'đã thực hiện', ongoing: 'đang triển khai', plan: 'kế hoạch', unconfirmed: 'kế hoạch đã qua hạn, chưa thấy xác nhận', indicative: 'định hướng, chưa có quyết định đầu tư'};
// Khoảng thời gian của một mốc theo đúng độ chính xác nguồn công bố: [bắt đầu, kết thúc] (ms), và nhãn kỳ.
function span(s) {
  const U = (y, m, d) => Date.UTC(y, m, d);
  let r;
  if ((r = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) { const t = U(+r[1], +r[2] - 1, +r[3]); return {a: t, b: t, day: true, lab: dmy(s)}; }
  if ((r = s.match(/^(\d{4})-(\d{2})$/))) return {a: U(+r[1], +r[2] - 1, 1), b: U(+r[1], +r[2], 1), lab: `tháng ${r[2]}/${r[1]}`};
  if ((r = s.match(/^(\d{4})-Q([1-4])$/))) return {a: U(+r[1], (+r[2] - 1) * 3, 1), b: U(+r[1], +r[2] * 3, 1), lab: `quý ${r[2]}/${r[1]}`};
  if ((r = s.match(/^(\d{4})\/(\d{4})$/))) return {a: U(+r[1], 0, 1), b: U(+r[2] + 1, 0, 1), lab: `${r[1]}–${r[2]}`};
  if ((r = s.match(/^(\d{4})$/))) return {a: U(+r[1], 0, 1), b: U(+r[1] + 1, 0, 1), lab: `năm ${r[1]}`};
  return null;
}
function projectsCard(card) {
  const D = window.OIL_PROJECTS; if (!D) return;
  const SRC = D.sources, PJ = D.projects;
  const Y0 = 2025, Y1 = 2035, SPAN = Y1 - Y0 + 1, T0 = Date.UTC(Y0, 0, 1), T1 = Date.UTC(Y1 + 1, 0, 1);
  const X = t => Math.min(Math.max((t - T0) / (T1 - T0) * 100, 0), 100);
  const now = Date.now();
  const sLink = id => { const s = SRC[id]; return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.name)}">${esc(s.name.split(' · ')[0])}</a> ${dmy(s.date)}` : ''; };
  const sTxt = id => { const s = SRC[id]; return s ? `${esc(s.name)} · ${dmy(s.date)}` : ''; };
  const field = (k, v) => v ? `<div><b>${k}:</b> ${esc(v)}</div>` : '';
  const firstOf = p => p.milestones.find(m => m.kind === 'first');
  const msDate = m => m.date ? span(m.date) : {a: span(m.from).a, b: span(m.to).b, lab: `${dmy(m.from)} → ${dmy(m.to)}`};
  const projTip = (p, m) => {
    const M = m ? [m] : p.milestones;
    return esc(`<span class="h"><b>${esc(p.name)}</b></span>${field('Loại', p.product === 'oil' ? 'dầu' : 'khí')}${field('Lô / bể', `${p.block} (${p.basin})`)}${field('Chủ đầu tư, nhà điều hành', p.operator)}${field('Trữ lượng', p.reserves)}${field('Công suất / sản lượng thiết kế', p.capacity)}${field('Vốn đầu tư', p.capex)}
      ${M.map(x => `<div><b>${esc(x.label)}:</b> ${msDate(x).lab} · ${STATE_VI[x.state]}${x.note ? ` · ${esc(x.note)}` : ''}</div>`).join('')}
      ${p.revisions?.length ? `<div style="margin-top:4px"><b>Lịch sử điều chỉnh:</b>${p.revisions.map(r => `<div>${dmy(r.published)}: ${esc(r.plan)} (${esc(SRC[r.src]?.name.split(' · ')[0] || '')})</div>`).join('')}</div>` : ''}
      <div class="s">Trạng thái dự án: ${STATUS[p.status][0]} · kế hoạch cập nhật ${dmy(p.plan_updated)}<br>Nguồn: ${[...new Set(M.map(x => x.src))].map(sTxt).join('; ')}</div>`);
  };
  const S = {prod: 'all', tbl: false};
  const ctl = el('div', 'up-ctl'), leg = el('div', 'up-leg'), box = el('div', 'gp'), tbl = el('div', 'up-tbl'), note = el('div', 'up-note'), src = el('div', 'pw-src');
  const bT = el('button', 'up-tb fs-hide-tool', 'Bảng'); bT.type = 'button'; bT.setAttribute('aria-pressed', 'false'); tbl.hidden = true;
  ctl.append(seg([['all', 'Tất cả'], ['gas', 'Khí'], ['oil', 'Dầu']], S.prod, v => { S.prod = v; filter(); }), bT);
  leg.innerHTML = `<span><i class="dm" style="background:#2E8B6E"></i>Mốc đã thực hiện (có ngày)</span><span><i style="background:#2E8B6E"></i>Đã thực hiện, nguồn chỉ có tháng</span><span><i style="background:#2938A8"></i>Đang triển khai</span>
    <span><i style="background:#E4DEF7;border:1.5px dashed #8B7FD0"></i>Kế hoạch (phủ cả quý/năm nguồn nêu)</span><span><i style="background:#FFF6E0;border:1.5px dashed #C9A64A"></i>Quá hạn, chưa xác nhận</span>
    <span><i style="background:#F2F3F6;border:1.5px dashed #A3AABD"></i>Định hướng, chưa FID</span><span><i style="width:16px;height:10px;border:1.5px dotted #9AA3B8"></i>Kế hoạch trước điều chỉnh</span><span><i class="l" style="background:#E5484D"></i>Hôm nay</span>`;
  const axis = Array.from({length: SPAN}, (_, i) => `<span style="left:${i / SPAN * 100}%;width:${100 / SPAN}%"><b class="f">${Y0 + i}</b><b class="s">'${String(Y0 + i).slice(2)}</b></span>`).join('');
  const grid = Array.from({length: SPAN}, (_, i) => `<i class="gp-g" style="left:${i / SPAN * 100}%"></i>`).join('');
  const lane = p => {
    let html = grid + `<i class="gp-now" style="left:${X(now)}%"></i>`;
    // kế hoạch trước điều chỉnh (chỉ khi revision có mốc kỳ đọc được, khác mốc hiện tại): khung chấm
    const f = firstOf(p);
    (p.revisions || []).forEach(r => { const mm = r.plan.match(/[Qq]uý (\d)\/(\d{4})/); if (!mm || !f) return; const s0 = span(`${mm[2]}-Q${mm[1]}`), cur = msDate(f);
      if (s0 && (s0.a !== cur.a || s0.b !== cur.b) && f.state === 'done') html += `<i class="gp-ghost" style="left:${X(s0.a)}%;width:${X(s0.b) - X(s0.a)}%"></i>`; });
    let lab = null, xmax = 0;
    p.milestones.forEach(m => {
      const s = msDate(m), tip = projTip(p, m);
      if (s.day && m.date) html += `<span class="gp-x gp-dm ${m.state}" tabindex="0" style="left:${X(s.a)}%" data-tip="${tip}" aria-label="${esc(m.label)} ${s.lab}"></span>`;
      else html += `<span class="gp-x gp-blk ${m.state}" tabindex="0" style="left:${X(s.a)}%;width:max(8px,${X(s.b) - X(s.a)}%)" data-tip="${tip}" aria-label="${esc(m.label)} ${s.lab}"></span>`;
      if (m.kind === 'first' || !lab) lab = {m, s};
      xmax = Math.max(xmax, X(s.b));
    });
    if (lab) { const x0 = Math.min(...p.milestones.map(m => X(msDate(m).a))), right = xmax > 70, txt = `${lab.m.label.replace(/ \(.*\)$/, '')}: ${lab.s.lab}`;
      html += `<span class="gp-lb${right ? ' r' : ''}" style="left:calc(${right ? x0 : xmax}% ${right ? '- 8px' : '+ 12px'})">${esc(txt)}</span>`; }
    return `<div class="gp-lane">${html}</div>`;
  };
  const order = ['done', 'ongoing', 'planned', 'undetermined'];
  const key = p => { const f = firstOf(p) || p.milestones[0]; return msDate(f).a; };
  const rowsHtml = order.map(st => { const ps = PJ.filter(p => p.status === st).sort((a, b) => key(a) - key(b)); if (!ps.length) return '';
    return `<div class="gp-sec" data-sec="${st}" style="border-left:3px solid ${STATUS[st][1]}">${STATUS[st][0]}</div>` + ps.map(p => {
      const f = firstOf(p), fl = f ? `${p.product === 'oil' ? 'Dòng dầu đầu tiên' : 'Dòng khí đầu tiên'}: ${msDate(f).lab}${f.state === 'done' ? '' : ' (' + STATE_VI[f.state].split(',')[0] + ')'}` : (p.milestones[0] ? `${p.milestones[0].label}: ${msDate(p.milestones[0]).lab}` : '');
      return `<div class="gp-row" data-prod="${p.product}" data-st="${st}"><div class="gp-name" tabindex="0" data-tip="${projTip(p)}"><b><span class="gp-tag ${p.product}">${p.product === 'oil' ? 'DẦU' : 'KHÍ'}</span>${esc(p.name)}</b><small class="d">${esc(p.block)} · ${esc(p.basin)}${p.capacity ? ' · ' + esc(p.capacity.split(';')[0]) : ''}</small><small>${esc(fl)}</small></div>${lane(p)}</div>`; }).join(''); }).join('');
  box.innerHTML = `<div class="gp-head"><div></div><div class="gp-axis">${axis}</div></div>${rowsHtml}`;
  tbl.innerHTML = `<table><thead><tr><th>Dự án</th><th>Loại</th><th>Lô / bể</th><th>Chủ đầu tư</th><th>Trữ lượng</th><th>Công suất thiết kế</th><th>Vốn đầu tư</th><th>Mốc</th><th>Trạng thái</th><th>Cập nhật</th></tr></thead><tbody>${PJ.map(p => `<tr data-prod="${p.product}"><td><b>${esc(p.name)}</b></td><td>${p.product === 'oil' ? 'Dầu' : 'Khí'}</td><td>${esc(p.block)} (${esc(p.basin)})</td><td>${esc(p.operator || '—')}</td><td>${esc(p.reserves || '—')}</td><td>${esc(p.capacity || '—')}</td><td>${esc(p.capex || '—')}</td><td>${p.milestones.map(m => `${esc(m.label)}: ${msDate(m).lab} (${STATE_VI[m.state]})`).join('<br>')}</td><td>${STATUS[p.status][0]}</td><td>${dmy(p.plan_updated)}</td></tr>`).join('')}</tbody></table>`;
  bT.addEventListener('click', () => { S.tbl = !S.tbl; tbl.hidden = !S.tbl; box.hidden = S.tbl; bT.setAttribute('aria-pressed', String(S.tbl)); bT.textContent = S.tbl ? 'Timeline' : 'Bảng'; });
  function filter() { box.querySelectorAll('.gp-row').forEach(r => { r.hidden = S.prod !== 'all' && r.dataset.prod !== S.prod; });
    box.querySelectorAll('.gp-sec').forEach(sc => { sc.hidden = ![...box.querySelectorAll(`.gp-row[data-st="${sc.dataset.sec}"]`)].some(r => !r.hidden); });
    tbl.querySelectorAll('tbody tr').forEach(r => { r.hidden = S.prod !== 'all' && r.dataset.prod !== S.prod; }); }
  const used = [...new Set(PJ.flatMap(p => [...p.milestones.map(m => m.src), ...(p.revisions || []).map(r => r.src)]))];
  note.textContent = 'Mốc chỉ có tháng, quý hoặc năm được vẽ phủ hết kỳ đó, không gán ngày cụ thể. Công suất thiết kế không phải sản lượng khai thác dự kiến. Kế hoạch có thể đổi; rê chuột vào thanh để xem lịch sử điều chỉnh và nguồn từng mốc.';
  src.innerHTML = 'Nguồn: ' + used.map(sLink).join(' · ');
  const sub = el('div', 'chart-sub', `Mốc FID, khởi công, khoan, dòng dầu/khí đầu tiên theo công bố · ${PJ.length} dự án · kiểm tra kế hoạch ${dmy(D.plan_checked)}`);
  card.append(sub, ctl, leg, box, tbl, note, src);
  bindTip(card); filter();
}

/* ---------- 1.10 Xuất khẩu dầu thô ---------- */
function exportCard(card) {
  const E = window.OIL_CRUDE_EXPORT; if (!E || !window.Chart) return;
  const R = E.meta, BY = new Map(E.monthly.map(r => [r[0], {v: r[1], q: r[2], p: r[3], s: r[4], f: r[5] || []}]));
  const shift = (m, n) => { const t = +m.slice(0, 4) * 12 + (+m.slice(5) - 1) + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
  const MONTHS = []; for (let m = R.first; m <= R.last; m = shift(m, 1)) MONTHS.push(m);
  const LASTN = +R.last.slice(5), LASTY = +R.last.slice(0, 4);
  const C = '#D4A72C', CP = '#1F2A5C', CV = '#B07F12';
  const S = {per: 'm', met: 'qp', range: '5Y'};
  const sub = el('div', 'chart-sub'), ctl = el('div', 'up-ctl'), box = el('div', 'ct-canvas'), lg = el('div', 'up-leg'), note = el('div', 'up-note'), src = el('div', 'pw-src');
  box.style.cssText = 'position:relative;height:310px'; box.innerHTML = '<canvas id="chUpExport" role="img" aria-label="Xuất khẩu dầu thô Việt Nam: lượng và đơn giá bình quân"></canvas>';
  const perSeg = seg([['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm'], ['ytd', 'YTD', `Lũy kế T1–T${LASTN} các năm`], ['season', 'Mùa vụ']], S.per, v => { S.per = v; draw(); });
  const metSeg = seg([['qp', 'Lượng & đơn giá'], ['val', 'Kim ngạch'], ['yoy', 'YoY (%)']], S.met, v => { S.met = v; draw(); });
  const rngSeg = seg([['3Y', '3Y'], ['5Y', '5Y'], ['10Y', '10Y'], ['ALL', 'ALL']], S.range, v => { S.range = v; draw(); });
  ctl.append(perSeg, metSeg, rngSeg);
  card.append(sub, ctl, box, lg, note, src);
  const agg = ms => { let v = 0, q = 0, d = false, src = new Set(); for (const m of ms) { const r = BY.get(m); if (!r || r.v == null) return null; v += r.v; q += r.q; d = d || r.f.includes('qty_derived'); src.add(r.s); } return {v, q, p: q ? v * 1e6 / q : null, d, src}; };
  const gr = (a, b) => a == null || b == null || !b ? null : (a / b - 1) * 100;
  const SRCN = s => s === 'cus' ? 'Hải quan (file 2X trong repo)' : 'WiData, nguồn Hải quan';
  function rows() {
    const N = {'3Y': 3, '5Y': 5, '10Y': 10, ALL: 99}[S.range];
    const mk = (p, l, ms, prevMs) => { const a = agg(ms), b = agg(prevMs); return {p, l, v: a?.v ?? null, q: a ? a.q / 1000 : null, pr: a?.p ?? null, yq: gr(a?.q, b?.q), yv: gr(a?.v, b?.v), d: !!a?.d, s: a ? [...a.src].map(SRCN).join(', ') : ''}; };
    if (S.per === 'm') return MONTHS.map(m => mk(`T${+m.slice(5)}/${m.slice(0, 4)}`, `${m.slice(5)}/${m.slice(2, 4)}`, [m], [shift(m, -12)])).slice(-N * 12);
    if (S.per === 'q') { const out = []; for (let y = +R.first.slice(0, 4); y <= LASTY; y++) for (let n = 1; n <= 4; n++) { const ms = [1, 2, 3].map(i => `${y}-${String((n - 1) * 3 + i).padStart(2, '0')}`); if (ms[2] > R.last || ms[0] < R.first) continue; out.push(mk(`Q${n}/${y}`, `Q${n}/${String(y).slice(2)}`, ms, ms.map(m => shift(m, -12)))); } return out.slice(-N * 4); }
    if (S.per === 'y') { const out = []; for (let y = +R.first.slice(0, 4); y <= LASTY; y++) { const ms = Array.from({length: 12}, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`); if (ms[11] > R.last) continue; out.push(mk(String(y), String(y), ms, ms.map(m => shift(m, -12)))); } return out; }
    if (S.per === 'ytd') { const out = []; for (let y = +R.first.slice(0, 4); y <= LASTY; y++) { const ms = Array.from({length: LASTN}, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`); out.push(mk(`${LASTN}T/${y}`, `${LASTN}T/${String(y).slice(2)}`, ms, ms.map(m => shift(m, -12)))); } return out; }
    return [];
  }
  const view = {rows: []};
  const chart = new Chart($('canvas', card), {type: 'bar', data: {labels: [], datasets: []},
    options: {responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, plugins: {legend: {display: false}, tooltip: {filter: i => i.parsed.y != null, callbacks: {
      title: items => S.per === 'season' ? `Tháng ${items[0].label.slice(1)}` : (view.rows[items[0].dataIndex]?.p || ''),
      label: c => { if (S.per === 'season') return ` ${c.dataset.label}: ${nf(c.parsed.y, 1)} nghìn tấn`; const r = view.rows[c.dataIndex];
        if (S.met === 'yoy') return c.datasetIndex === 0 ? ` Lượng: ${pc(r.yq)} so cùng kỳ` : ` Kim ngạch: ${pc(r.yv)} so cùng kỳ`;
        if (c.datasetIndex === 0 && S.met === 'qp') return ` Lượng: ${nf(r.q, 1)} nghìn tấn${r.d ? ' (suy từ kim ngạch ÷ đơn giá)' : ''}`;
        if (c.datasetIndex === 0) return ` Kim ngạch: ${nf(r.v, 1)} triệu USD`;
        return ` Đơn giá bình quân: ${nf(r.pr)} USD/tấn`; },
      footer: items => { if (S.per === 'season') return 'Nguồn: Hải quan; tháng 2022-02 → 2025-03 qua WiData'; const r = view.rows[items[0].dataIndex]; if (!r || r.v == null) return '';
        return [`Kim ngạch ${nf(r.v, 1)} triệu USD · lượng ${nf(r.q, 1)} nghìn tấn · đơn giá ${nf(r.pr)} USD/tấn`, 'Nguồn: ' + r.s]; }}}},
      scales: {x: {grid: {display: false}, ticks: {color: '#6B7392', font: {size: 12}, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}},
        y: {position: 'left', beginAtZero: true, grid: {color: ctx => S.met === 'yoy' && ctx.tick.value === 0 ? '#8A93A8' : '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}}, title: {display: true, text: '', color: '#6B7392', font: {size: 12, weight: 600}}},
        y2: {position: 'right', beginAtZero: true, grid: {display: false}, ticks: {color: CP, font: {size: 12}}, title: {display: true, text: 'USD/tấn', color: CP, font: {size: 12, weight: 600}}}}}});
  const YEARC = ['#E6E1CF', '#D8CDA4', '#C9B574', '#B79A45', '#9C7F2A'];
  function draw() {
    rngSeg.style.display = ['m', 'q'].includes(S.per) ? '' : 'none';
    metSeg.querySelectorAll('button').forEach(b => { b.disabled = S.per === 'season' && b.dataset.v !== 'qp'; });
    const ds = chart.data.datasets, sc = chart.options.scales; ds.length = 0;
    if (S.per === 'season') {
      const yrs = [...new Set(MONTHS.map(m => +m.slice(0, 4)))].slice(-6);
      chart.data.labels = Array.from({length: 12}, (_, i) => 'T' + (i + 1)); view.rows = [];
      yrs.forEach((y, i) => { const cur = i === yrs.length - 1, col = cur ? '#8A5A00' : YEARC[i];
        ds.push({type: 'line', label: String(y), data: Array.from({length: 12}, (_, j) => { const r = BY.get(`${y}-${String(j + 1).padStart(2, '0')}`); return r && r.q != null ? r.q / 1000 : null; }), borderColor: col, backgroundColor: col, borderWidth: cur ? 3 : 1.6, pointRadius: cur ? 3 : 0, tension: 0, spanGaps: false, yAxisID: 'y'}); });
      sc.y2.display = false; sc.y.min = 0; delete sc.y.max; delete sc.y.ticks.stepSize; sc.y.ticks.callback = v => nf(v); sc.y.title.text = 'Lượng (nghìn tấn)';
      chart.update();
      sub.textContent = `nghìn tấn/tháng · mỗi đường một năm, năm ${yrs.at(-1)} đậm · tháng thiếu để trống`;
      lg.innerHTML = yrs.map((y, i) => `<span><i class="l" style="background:${ds[i].borderColor}"></i>${y}</span>`).join('');
    } else {
      const rs = rows(); view.rows = rs; chart.data.labels = rs.map(r => r.l);
      const light = (c) => rs.map(r => r.d ? c + '88' : c);
      if (S.met === 'yoy') {
        ds.push({type: 'bar', label: 'Lượng YoY', data: rs.map(r => r.yq), backgroundColor: rs.map(r => (r.yq ?? 0) >= 0 ? C : '#B4535B'), borderRadius: 2, yAxisID: 'y', order: 2},
          {type: 'line', label: 'Kim ngạch YoY', data: rs.map(r => r.yv), borderColor: CP, backgroundColor: CP, borderWidth: 1.8, pointRadius: rs.length <= 24 ? 3 : 0, tension: 0, spanGaps: false, yAxisID: 'y', order: 1});
        const mx = Math.max(10, ...rs.flatMap(r => [r.yq, r.yv]).filter(v => v != null).map(Math.abs).map(v => Math.min(v, 300)));
        sc.y2.display = false; sc.y.min = -Math.min(100, Math.ceil(mx / 20) * 20); sc.y.max = Math.ceil(mx / 20) * 20; sc.y.ticks.callback = v => nf(v) + '%'; sc.y.title.text = 'So cùng kỳ năm trước (%)';
      } else if (S.met === 'val') {
        ds.push({type: 'bar', label: 'Kim ngạch', data: rs.map(r => r.v), backgroundColor: CV, borderRadius: 2, yAxisID: 'y'});
        sc.y2.display = false; sc.y.min = 0; delete sc.y.max; sc.y.ticks.callback = v => nf(v); sc.y.title.text = 'Kim ngạch (triệu USD)';
      } else {
        ds.push({type: 'bar', label: 'Lượng', data: rs.map(r => r.q), backgroundColor: light(C), borderRadius: 2, yAxisID: 'y', order: 2},
          {type: 'line', label: 'Đơn giá', data: rs.map(r => r.pr), borderColor: CP, backgroundColor: CP, borderWidth: 2, pointRadius: rs.length <= 24 ? 3 : 0, tension: 0, spanGaps: false, yAxisID: 'y2', order: 1});
        sc.y2.display = true; sc.y.min = 0; delete sc.y.max; sc.y.ticks.callback = v => nf(v); sc.y.title.text = 'Lượng (nghìn tấn)'; sc.y2.min = 0; sc.y2.ticks.callback = v => nf(v);
      }
      chart.update();
      const P = {m: 'theo tháng', q: 'theo quý', y: 'theo năm (năm đủ 12 tháng)', ytd: `lũy kế T1–T${LASTN}`}[S.per];
      const last = rs.filter(r => r.v != null).at(-1);
      sub.textContent = S.met === 'yoy' ? `so cùng kỳ năm trước, % · ${P} · cột: lượng, đường: kim ngạch` : S.met === 'val' ? `triệu USD · ${P}${last ? ` · ${last.p}: ${nf(last.v, 1)} triệu USD` : ''}`
        : `nghìn tấn (cột) · USD/tấn (đường, trục phải) · ${P}${last ? ` · ${last.p}: ${nf(last.q, 1)} nghìn tấn, ${nf(last.pr)} USD/tấn` : ''}`;
      lg.innerHTML = S.met === 'yoy' ? `<span><i style="background:${C}"></i>Lượng (cột)</span><span><i class="l" style="background:${CP}"></i>Kim ngạch (đường)</span>` : S.met === 'val' ? `<span><i style="background:${CV}"></i>Kim ngạch</span>`
        : `<span><i style="background:${C}"></i>Lượng</span><span><i style="background:${C}88"></i>Lượng suy từ kim ngạch ÷ đơn giá</span><span><i class="l" style="background:${CP}"></i>Đơn giá bình quân</span>`;
    }
    note.textContent = `Đơn giá bình quân = kim ngạch ÷ lượng của cả nước trong kỳ, không phải giá bán của từng mỏ. Tháng 02/2022–03/2025 thiếu file Hải quan trong repo: kim ngạch và đơn giá lấy từ WiData (nguồn Hải quan), lượng = kim ngạch ÷ đơn giá (cột nhạt). Một số tháng từ 09/2025 lượng của file Hải quan lệch WiData, giữ số Hải quan.`;
    src.innerHTML = `Nguồn: <a href="${esc(R.sources.cus.url)}" target="_blank" rel="noopener">Cục Hải quan · số liệu thống kê hằng tháng</a> (2019–2022, 04/2025–nay) · WiData, nguồn Hải quan (2010–2026, chỉ tiêu 83513 và 92100, lấy ${dmy(R.sources.wi.retrieved)})`;
  }
  draw();
}

function mount(host) {
  if (!host) return;
  style();
  const out = [];
  if (window.OIL_PROJECTS && !$('#up-projects')) { const c = el('div', 'card of-wide'); c.id = 'up-projects'; c.dataset.ofAdded = c.id; c.innerHTML = '<div class="chart-title">Tiến độ các dự án dầu khí mới</div>'; host.append(c); projectsCard(c); out.push(c); }
  if (window.OIL_CRUDE_EXPORT && window.Chart && !$('#up-export')) { const c = el('div', 'card of-wide'); c.id = 'up-export'; c.dataset.ofAdded = c.id; c.innerHTML = '<div class="chart-title">Xuất khẩu dầu thô Việt Nam</div>'; host.append(c); exportCard(c); out.push(c); }
  return out;
}
window.OilUpstream = {mount};
})();
