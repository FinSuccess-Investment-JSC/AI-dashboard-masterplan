/* Cảng & kho bãi · Bức tranh ngành › 06 Chính sách (02/12/2026, làm lại theo flow Dien/app/power-policy.js).
   Nhóm (nút .pp-subnav do app/port-frame.js dựng, ?sub=plan|price#mt2) → cột trái liệt kê module của nhóm → mỗi module:
   số + câu hỏi · 1 dòng nhận định có số · 1 hình SVG (vẽ theo bề rộng thật, chạy chế độ tối, vừa 390px) + dòng "Nguồn:" góc phải
   · chip hướng tác động / kênh tài chính / mã niêm yết · "Giải thích & căn cứ" gập.
   Dữ liệu: data/port/policy.json → scripts/build_port_policy.py → data/port-policy.js (window.PORT_POLICY). Module sâu: &m=1.2. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'port') return;
const P = window.PORT_POLICY;
if (!P) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const nfa = v => nf(v, Number.isInteger(v) ? 0 : 1);
const link = (url, text) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
const MODS = Object.fromEntries((P.modules || []).map(m => [m.id, m]));
const GROUP_OF = Object.fromEntries((P.groups || []).flatMap(g => g.modules.map(id => [id, g.id])));
const STATUS = {Draft: ['Dự thảo', 'st-draft'], Issued: ['Đã ban hành', 'st-issued'], Effective: ['Đang hiệu lực', 'st-on']};
const DIR = {up: ['▲', 'Có lợi'], down: ['▼', 'Bất lợi'], flat: ['←', 'Trung tính']};
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#59C5C8', plum: '#861C52', grey: '#B8BED3', green: '#1f7a4d', red: '#b8443a'};
const narrow = W => W < 560;
// Bước trục đẹp: 1, 2, 2,5, 5 × 10^n, ~5 vạch.
function niceMax(v, n = 5) {
  const raw = v / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw);
  return {max: Math.ceil(v / step) * step, step};
}
const svgOpen = (W, H, aria) => `<svg class="cgp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(aria)}">`;

/* ---------- hình: dải mục tiêu (1.1 quy hoạch, 2.1 khung giá) ---------- */
function ranges(W, rows, o = {}) {
  // rows: {label, sub, low, high, color, actual, delta}
  const nar = narrow(W), lw = nar ? 0 : (o.labelWidth || 250), rh = nar ? 46 : 34, top = 10, axisH = 26;
  const H = top + rows.length * rh + axisH;
  const {max, step} = niceMax(Math.max(...rows.map(r => Math.max(r.high ?? r.low, r.actual ?? 0))) * 1.08);
  const x0 = lw + 6, x1 = W - (nar ? 12 : 96), x = v => x0 + (x1 - x0) * v / max;
  let g = '';
  for (let t = 0; t <= max + 1e-9; t += step) g += `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - axisH + 2}" class="gl"/><text x="${x(t)}" y="${H - 8}" text-anchor="middle" class="ax">${nfa(+t.toFixed(2))}</text>`;
  rows.forEach((r, i) => {
    const y0 = top + i * rh, yb = nar ? y0 + 30 : y0 + rh / 2, c = r.color || C.blue, lo = r.low, hi = r.high ?? r.low;
    g += nar ? `<text x="${x0}" y="${y0 + 13}" class="lb">${esc(r.label)}</text>` : `<text x="${lw - 8}" y="${yb + 4}" text-anchor="end" class="lb">${esc(r.label)}</text>`;
    g += `<g><title>${esc(r.label)}: ${nfa(lo)}–${nfa(hi)} ${esc(o.unit || '')}${r.sub ? ' · ' + esc(r.sub) : ''}</title><rect x="${x(lo)}" y="${yb - 6}" width="${Math.max(2, x(hi) - x(lo)).toFixed(1)}" height="12" rx="6" fill="${c}" opacity=".32"/><circle cx="${x(lo)}" cy="${yb}" r="5.5" fill="${c}"/><circle cx="${x(hi)}" cy="${yb}" r="5.5" fill="${c}"/></g>`;
    const vt = `${nfa(lo)}–${nfa(hi)}${r.delta ? ' · ' + r.delta : ''}`;
    const fits = x(hi) + 9 + vt.length * 6.6 <= W - 2;
    g += `<text x="${fits ? x(hi) + 9 : x(lo) - 9}" y="${yb + 4}" class="vl"${fits ? '' : ' text-anchor="end"'} fill="${c}">${esc(vt)}</text>`;
    if (r.actual != null) {
      g += `<line x1="${x(r.actual)}" x2="${x(lo) - 7}" y1="${yb}" y2="${yb}" class="cgp-need"/><line x1="${x(r.actual)}" x2="${x(r.actual)}" y1="${yb - 11}" y2="${yb + 11}" class="cgp-act"><title>${esc(o.actualTitle || '')}</title></line>`;
      g += `<text x="${x(r.actual)}" y="${yb - 14}" text-anchor="middle" class="cgp-actl">${esc(o.actualLabel || nfa(r.actual))}</text>`;
      if (o.need) g += `<text x="${(x(r.actual) + x(lo)) / 2}" y="${yb + 22}" text-anchor="middle" class="cgp-needl">${esc(o.need)}</text>`;
    }
  });
  return svgOpen(W, H + (rows.some(r => r.actual != null) && o.need ? 6 : 0), o.aria || '') + g + '</svg>';
}

/* ---------- hình: thanh ngang (công suất, thủ tục, số điều xếp chồng) ---------- */
function hbars(W, rows, o = {}) {
  // rows: {label, parts:[[name, value, color]]} hoặc {label, value, color}
  const nar = narrow(W), lw = nar ? 0 : (o.labelWidth || 210), rh = nar ? 44 : 32, top = 6, H = top + rows.length * rh + 4;
  const tot = r => r.parts ? r.parts.reduce((a, p) => a + p[1], 0) : r.value;
  const max = Math.max(...rows.map(tot), 1) * 1.04, x0 = lw + 4, x1 = W - (nar ? 70 : 120), x = v => x0 + (x1 - x0) * v / max;
  let g = '';
  rows.forEach((r, i) => {
    const y0 = top + i * rh, yb = nar ? y0 + 20 : y0 + 7, bh = 18;
    g += nar ? `<text x="${x0}" y="${y0 + 13}" class="lb">${esc(r.label)}</text>` : `<text x="${lw - 8}" y="${yb + 13}" text-anchor="end" class="lb">${esc(r.label)}</text>`;
    let cx = x0;
    (r.parts || [[r.label, r.value, r.color]]).forEach(([n, v, c]) => {
      const w = x(v) - x0;
      g += `<rect x="${cx.toFixed(1)}" y="${yb}" width="${Math.max(v ? 2 : 0, w - (r.parts && r.parts.length > 1 ? 1 : 0)).toFixed(1)}" height="${bh}" rx="3" fill="${c}"${r.ref ? ' opacity=".9"' : ''}><title>${esc(n)}: ${nfa(v)} ${esc(o.unit || '')}</title></rect>`;
      if (r.parts && r.parts.length > 1 && w > 46) g += `<text x="${(cx + 6).toFixed(1)}" y="${yb + 13}" class="vl" fill="#fff">${nfa(v)}</text>`;
      cx += w;
    });
    g += `<text x="${(cx + 7).toFixed(1)}" y="${yb + 13}" class="vl" fill="${r.ink || (r.parts ? r.parts.at(-1)[2] : r.color) || C.blue}">${esc(r.text || nfa(tot(r)) + (o.suffix || ''))}</text>`;
  });
  return svgOpen(W, H, o.aria || '') + g + '</svg>';
}

/* ---------- hình: cột đứng (phí hạ tầng: đã thu → miễn) ---------- */
function feeBars(W, D) {
  const B = D.bars, nar = narrow(W), top = 46, bot = nar ? 52 : 40, H = 300, ph = H - top - bot;
  const {max, step} = niceMax(Math.max(...B.map(b => b.value)) * 1.05, 4), x0 = nar ? 36 : 52, x1 = W - 8, bw = (x1 - x0) / B.length;
  const y = v => top + ph - ph * v / max;
  let g = '';
  for (let t = 0; t <= max + 1e-9; t += step) g += `<line x1="${x0}" x2="${x1}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${x0 - 6}" y="${y(t) + 4}" text-anchor="end" class="ax">${nf(t)}</text>`;
  g += `<defs><pattern id="cgp-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${C.teal}" stroke-width="2.2"/></pattern></defs>`;
  B.forEach((b, i) => {
    const cx = x0 + bw * i + bw / 2, w = Math.min(bw * .62, 64), paid = b.kind === 'paid';
    g += `<rect x="${(cx - w / 2).toFixed(1)}" y="${y(b.value).toFixed(1)}" width="${w.toFixed(1)}" height="${(top + ph - y(b.value)).toFixed(1)}" rx="3" fill="${paid ? C.navy : 'url(#cgp-hatch)'}" ${paid ? '' : `stroke="${C.teal}" stroke-width="1.5"`}><title>${esc(b.label)}${b.sub ? ' (' + esc(b.sub) + ')' : ''}: ${paid ? 'đã thu' : 'miễn, số thu dự kiến'} ${nf(b.value)} tỷ đồng</title></rect>`;
    g += `<text x="${cx}" y="${y(b.value) - 6}" text-anchor="middle" class="vl" fill="${paid ? C.navy : '#16898c'}"${nar ? ' style="font-size:10.5px"' : ''}>${nf(b.value)}</text>`;
    const lab = nar && !paid ? b.label.replace(/^0?7\/(\d{4})–0?6\/(\d{4})$/, '$1–$2').replace(/20(\d\d)–20(\d\d)/, "'$1–'$2") : b.label;
    g += `<text x="${cx}" y="${top + ph + 16}" text-anchor="middle" class="ax">${esc(lab)}</text>`;
    if (b.sub) g += `<text x="${cx}" y="${top + ph + 30}" text-anchor="middle" class="ax cgp-axs">${esc(b.sub)}</text>`;
  });
  // ngoặc nhóm: đã thu | miễn
  const iw = B.findIndex(b => b.kind === 'waived'), xa = x0 + 6, xb = x0 + bw * iw - 6, xc = x0 + bw * iw + 6, xd = x1 - 4;
  g += `<line x1="${x0 + bw * iw}" x2="${x0 + bw * iw}" y1="${top - 30}" y2="${top + ph}" class="cgp-split"/>`;
  g += `<path d="M${xa} ${top - 14}v-8H${xb}v8" class="cgp-br"/><text x="${(xa + xb) / 2}" y="${top - 28}" text-anchor="middle" class="cgp-brl" fill="${C.navy}">${nar ? 'Đã thu ~' : 'Đã thu 04/2022–10/2025: ~'}${nf(D.total_paid)} tỷ</text>`;
  g += `<path d="M${xc} ${top - 14}v-8H${xd}v8" class="cgp-br t"/><text x="${(xc + xd) / 2}" y="${top - 28}" text-anchor="middle" class="cgp-brl" fill="#16898c">${nar ? 'Miễn ' : 'Miễn 100% 07/2026–06/2029: '}${nf(D.total_waived)} tỷ</text>`;
  return svgOpen(W, H, 'Phí hạ tầng cảng biển TP.HCM: số đã thu theo năm và số được miễn') + g + '</svg>';
}

/* ---------- hình: mốc thời gian ---------- */
const timeline = ms => `<ol class="cgp-tl">${ms.map(([d, t, s]) => `<li class="${s === 'next' ? 'next' : 'done'}"><b>${esc(d)}</b><span>${esc(t)}</span></li>`).join('')}</ol>`;
const legend = items => `<div class="cgp-legend">${items.map(([c, t, cls]) => `<span><i class="${cls || ''}" style="${cls ? '' : 'background:' + c}"></i>${esc(t)}</span>`).join('')}</div>`;

/* ---------- từng hình ---------- */
const VIZ = {
  plan: (m, W) => {
    const D = m.data, nat = D.rows.find(r => r.actual != null), lo = (nat.low / nat.actual) ** .2 - 1, hi = (nat.high / nat.actual) ** .2 - 1;
    return {title: 'Mục tiêu container 2030 theo nhóm cảng so sản lượng 2025', sub: 'triệu TEU/năm · dải thấp – cao theo QĐ 442/QĐ-TTg, chưa gồm trung chuyển quốc tế · vạch đen: sản lượng 2025',
      html: ranges(W, D.rows, {unit: D.unit, labelWidth: 260, actualLabel: `2025: ${nf(nat.actual, 2)}`, actualTitle: D.actual.label, need: `cần +${nf(lo * 100, 1)}–${nf(hi * 100, 1)}%/năm`, aria: 'Mục tiêu container 2030 theo nhóm cảng biển'})
        + legend([[C.navy, 'Cả nước'], [C.blue, 'Nhóm cảng có cảng nước sâu cửa ngõ'], ['#8997D6', 'Nhóm cảng khác'], ['', 'Sản lượng 2025', 'k-act']])};
  },
  tariff: (m, W, host) => {
    const D = m.data, view = host.dataset.view || D.views[0].id;
    const rows = D.rows.map((r, i) => {
      const prev = i ? D.rows[i - 1] : null, same = prev && /Cái Mép/.test(prev.label) && /Cái Mép/.test(r.label);
      return {label: r.label, sub: r.doc, low: r[view][0], high: r[view][1], color: r.color, delta: same ? `+${nf((r[view][0] / prev[view][0] - 1) * 100, 1)}% sàn` : ''};
    });
    return {title: 'Khung giá bốc dỡ container: sàn – trần theo khu vực', sub: `${D.unit} · ${D.views.find(v => v.id === view).label.toLowerCase()} · mỗi dải: mức sàn → mức trần`,
      ctl: `<div class="cgp-ctl" role="group" aria-label="Loại container">${D.views.map(v => `<button type="button" data-view="${v.id}" aria-pressed="${v.id === view}">${esc(v.label)}</button>`).join('')}</div>`,
      html: ranges(W, rows, {unit: D.unit, labelWidth: 280, aria: 'Khung giá bốc dỡ container theo khu vực'})
        + legend([['#8997D6', 'TT 39/2023 · từ 15/02/2024'], [C.teal, 'Cảng nước sâu, khung 2024'], [C.navy, 'Cảng nước sâu, QĐ 2506 · từ 01/02/2026']])};
  },
  cangio: (m, W) => {
    const D = m.data, nar = narrow(W), half = nar ? W : Math.floor((W - 24) / 2);
    const own =`<div class="cgp-own" role="img" aria-label="Cơ cấu sở hữu liên doanh Cần Giờ">${D.owners.map(o => `<i style="flex:${o.pct};background:${o.color}" title="${esc(o.label)}: ${o.pct}%"><b>${o.pct}%</b></i>`).join('')}</div>`
      + legend(D.owners.map(o => [o.color, o.label]));
    const cap = hbars(half, D.capacity.map(c => ({label: c.label, value: c.value, color: c.color, ref: c.ref, ink: c.ref ? '#6B7392' : c.color})), {unit: 'triệu TEU', suffix: ' tr TEU', labelWidth: 190, aria: 'Công suất Cần Giờ so sản lượng Cái Mép'});
    return {title: 'Cảng trung chuyển Cần Giờ: ai góp vốn, công suất bao nhiêu', sub: `vốn ${nf(D.capital)} tỷ đồng · công suất: triệu TEU/năm`,
      html: `<div class="cgp-two"><div><div class="cgp-h5">Tỷ lệ góp vốn liên doanh</div>${own}<div class="cgp-note-k">SGP góp <b>${nf(D.sgp.total)} tỷ đồng</b>, trong đó gần <b>${nf(D.sgp.to2030)} tỷ</b> giai đoạn 2026–2030</div></div><div><div class="cgp-h5">Công suất theo kế hoạch so sản lượng Cái Mép</div>${cap}</div></div>${timeline(D.milestones)}`};
  },
  law: (m, W) => {
    const D = m.data, nar = narrow(W), half = nar ? W : Math.floor((W - 24) / 2);
    const art = hbars(half, D.articles.map(a => ({label: a.label, parts: a.parts.map(p => [p[0], p[1], p[2]])})), {unit: 'điều', suffix: ' điều', labelWidth: 170, aria: 'Số điều luật: hai luật hiện hành so dự thảo'});
    const proc = hbars(half, D.procedures.map(p => ({label: p.label, value: p.value, color: p.color, text: p.value ? nf(p.value) + ' thủ tục' : '0 · không thêm'})), {labelWidth: 130, aria: 'Thủ tục hành chính bãi bỏ, sửa đổi, thêm mới'});
    return {title: 'Bộ luật Hàng hải và Đường thủy (sửa đổi): gọn đi bao nhiêu', sub: 'số điều luật · số thủ tục hành chính theo bản trình Quốc hội 11/11/2026',
      html: `<div class="cgp-two"><div><div class="cgp-h5">Số điều: hai luật hiện hành → dự thảo</div>${art}${legend([[C.navy, 'Bộ luật Hàng hải 2015'], ['#8997D6', 'Luật Giao thông đường thủy nội địa']])}</div><div><div class="cgp-h5">Thủ tục hành chính</div>${proc}</div></div>${timeline(D.milestones)}`};
  },
  fee: (m, W) => ({title: 'Phí hạ tầng cảng biển TP.HCM: đã thu và được miễn', sub: 'tỷ đồng · năm 2025 tính đến 31/10 · cột gạch: số thu dự kiến được miễn mỗi năm',
    html: feeBars(W, m.data) + legend([[C.navy, 'Đã thu'], ['', 'Miễn theo NQ 12/2026/NQ-HĐND (số thu dự kiến)', 'k-hatch']])})
};

/* ---------- module ---------- */
function shell(m) {
  const host = document.getElementById('cgp-m-' + m.id.replace('.', '-')); if (!host || host.dataset.built) return host;
  const st = STATUS[m.status] || STATUS.Effective;
  host.innerHTML = `<header class="cgp-mh"><span class="cgp-code">${esc(m.id)}</span><h3 class="cgp-title">${esc(m.title)}</h3><span class="cgp-badge ${st[1]}">${esc(m.badge || st[0])}</span></header>
    <p class="cgp-concl">${esc(m.insight)}</p>
    <div class="viz-block cgp-vis"><div class="chart-title"></div><div class="chart-sub"></div><div class="cgp-ctlh"></div><div class="cgp-viz"></div><div class="source-note cgp-src">Nguồn: ${esc(m.source_line)}</div></div>
    <div class="cgp-foot"><span class="cgp-fk">Tác động</span>${m.impacts.map(i => `<span class="cgp-dc d-${i.dir}" title="${esc(DIR[i.dir][1] + ': ' + i.note)}"><b aria-hidden="true">${DIR[i.dir][0]}</b>${esc(i.who)}</span>`).join('')}
      <span class="cgp-sep"></span><span class="cgp-fk">Kênh</span>${m.channels.map(c => `<span class="cgp-chan">${esc(c)}</span>`).join('')}
      <span class="cgp-sep"></span><span class="cgp-fk">Mã</span>${m.tickers.map(t => `<span class="cgp-chip">${esc(t)}</span>`).join('')}</div>
    <details class="research-fold cgp-detail"><summary>Giải thích &amp; căn cứ</summary><div class="research-detail">
      <p>${esc(m.explain)}</p>
      <div class="cgp-who">${m.impacts.map(i => `<p><span class="cgp-dc d-${i.dir}"><b aria-hidden="true">${DIR[i.dir][0]}</b>${esc(i.who)}</span> ${esc(i.note)}</p>`).join('')}</div>
      ${(m.legal || []).length ? `<dl class="cgp-kv">${m.legal.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      <p class="cgp-srcs">Nguồn: ${m.sources.map(s => link(s.url, s.label)).join(' · ')} · kiểm ${esc(P.as_of.split('-').reverse().join('/'))}</p>
    </div></details>`;
  host.dataset.built = '1';
  host.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; host.dataset.view = b.dataset.view; draw(m, true); });
  return host;
}
function draw(m, force) {
  const host = shell(m); if (!host) return;
  const box = host.querySelector('.cgp-viz'), W = Math.round(Math.min(1000, box.clientWidth));
  if (!W || (!force && +host.dataset.w === W && host.dataset.drawn)) return;
  try {
    const v = VIZ[m.viz](m, Math.max(300, W), host);
    host.querySelector('.chart-title').textContent = v.title; host.querySelector('.chart-sub').textContent = v.sub;
    host.querySelector('.cgp-ctlh').innerHTML = v.ctl || '';
    box.innerHTML = v.html; host.dataset.w = W; host.dataset.drawn = '1';
  } catch (e) { console.error('port-policy', m.id, e); }
}
const drawAll = force => (P.modules || []).forEach(m => draw(m, force));

/* ---------- cột trái: module của nhóm ---------- */
function toc() {
  (P.groups || []).forEach(g => {
    const pane = document.getElementById('of-mt2-' + g.id), aside = pane?.querySelector('.cgp-toc'); if (!aside || aside.dataset.built) return;
    aside.dataset.built = '1';
    aside.innerHTML = `<p class="cgp-toc-q">${esc(g.stage)}</p><ol>${g.modules.map(id => `<li><a href="#cgp-m-${id.replace('.', '-')}" data-mod="${id}"><span>${id}</span>${esc(MODS[id].short)}</a></li>`).join('')}</ol>`;
    aside.addEventListener('click', e => {
      const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); e.stopPropagation();
      document.getElementById('cgp-m-' + a.dataset.mod.replace('.', '-'))?.scrollIntoView({block: 'start', behavior: 'smooth'});
      try { const u = new URL(location.href); u.searchParams.set('m', a.dataset.mod); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
    });
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.pol-pane')?.querySelectorAll('.cgp-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    document.querySelectorAll('.cgp-module[data-mod]').forEach(s => io.observe(s));
  }
}

/* ---------- chạy ---------- */
let t = 0;
const later = () => { clearTimeout(t); t = setTimeout(() => drawAll(false), 120); };
function boot() {
  (P.modules || []).forEach(shell);
  toc(); drawAll(false);
  // Link sâu ?m=1.2: mở đúng nhóm rồi cuộn tới module.
  const qm = new URLSearchParams(location.search).get('m');
  if (qm && MODS[qm] && location.hash === '#mt2') setTimeout(() => {
    const b = document.getElementById(`of-mt2-${GROUP_OF[qm]}-tab`); if (b && b.getAttribute('aria-selected') !== 'true') b.click();
    setTimeout(() => { drawAll(false); document.getElementById('cgp-m-' + qm.replace('.', '-'))?.scrollIntoView({block: 'start'}); }, 150);
  }, 300);
}
window.addEventListener('resize', later);
window.addEventListener('port:frame', () => setTimeout(boot, 0));
document.addEventListener('click', e => { if (e.target.closest('.pp-subnav button, .pp-nav button, .majortabbtn')) setTimeout(() => drawAll(false), 60); });
if (document.body.dataset.portFrame) boot(); else (P.modules || []).forEach(shell);
window.PortPolicy = {redraw: () => drawAll(true)};
})();
