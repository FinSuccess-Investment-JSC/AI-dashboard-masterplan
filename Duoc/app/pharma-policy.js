/* Dược & y tế · Bức tranh ngành › 05 Chính sách (02/12/2026) — dựng theo khuôn tab Chính sách ngành Điện / Đường:
   nhóm dạng nút → mục lục trái → module (số + câu hỏi, 1 dòng insight có số, chart, chip hướng tác động, kênh tài chính, mã niêm yết,
   phần gập "Giải thích & căn cứ"). Nội dung lấy từ data/pharma-policy.js (window.PHARMA_POLICY, dựng từ data/pharma/policy.json bằng
   scripts/build_pharma_policy.py). Chart 1.2 và 2.1 tự tính từ data/pharma-financials.js và data/pharma-extra-data.js. Chart là SVG vẽ theo
   đúng bề rộng khung (vẽ lại khi đổi cỡ, khi mở sub-tab) nên chữ không bị thu nhỏ ở 390px. Trạng thái nhóm/module ở ?policy=&m= như Điện. */
(() => {
'use strict';
const P = window.PHARMA_POLICY, root = document.getElementById('pharma-policy');
if (!P || !root) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const nfa = v => nf(v, Number.isInteger(v) ? 0 : 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
const dmy = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : (s || '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const tw = (s, px = 12) => String(s).length * px * 0.56;  // ước bề rộng chữ (Inter)
const T = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const MODS = Object.fromEntries(Object.entries(P.modules).map(([id, m]) => [id, {id, ...m}]));
const GROUPS = P.groups || [];
const NOW = P.as_of;
const svg = (W, H, aria, body) => `<svg class="chart sp-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
const txt = (x, y, s, cls = 'lb', anchor = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${anchor}"${extra}>${esc(s)}</text>`;
function niceMax(v, steps = 5) { const raw = v / steps, p = 10 ** Math.floor(Math.log10(raw)), m = [1, 2, 2.5, 5, 10].find(k => k * p >= raw); return {max: m * p * steps, step: m * p}; }
// Gán nhãn vào làn (lane) để không chồng nhau: trả về chỉ số làn cho từng [x0, x1].
function lanes(spans, maxLane = 3) { const ends = []; return spans.map(([a, b]) => { let i = ends.findIndex(e => e + 8 < a); if (i < 0) { i = ends.length < maxLane ? ends.length : ends.indexOf(Math.min(...ends)); } ends[i] = b; return i; }); }
function yearTicks(t0, t1, X, minGap = 42) {
  const y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear(), out = [];
  const every = (X(Date.UTC(y0 + 1, 0, 1)) - X(Date.UTC(y0, 0, 1))) >= minGap ? 1 : 2;
  for (let y = y0; y <= y1; y++) { const t = Date.UTC(y, 0, 1); if (t >= t0 && t <= t1 && (y - y0) % every === 0) out.push([y, X(t)]); }
  return out;
}

const wrap = (s, n) => { const out = []; let cur = ''; String(s).split(' ').forEach(w => { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); if (cur) out.push(cur); return out; };
const GC = P.group_colors || {};

/* ---------- chart: dòng thời gian các mốc văn bản ---------- */
function timelineChart(c, W) {
  const ev = [...c.items].sort((a, b) => a.date.localeCompare(b.date));
  const col = e => GC[e.grp] || '#2938A8', past = e => e.date <= NOW;
  if (W < 600) {  // điện thoại: trục dọc, mỗi mốc một khối
    const L = 82, tx = L + 14, maxc = Math.max(18, Math.floor((W - tx - 4) / 6.4));
    let y = 18, g = '';
    const rows = ev.map(e => { const ls = wrap(e.t, maxc); const r = {e, y, ls}; y += 12 + ls.length * 15 + 16; return r; });
    const H = y;
    g += `<line x1="${L}" x2="${L}" y1="8" y2="${H - 10}" class="axl"/>`;
    rows.forEach(({e, y, ls}) => {
      g += txt(L - 12, y + 4, dmy(e.date), 'tdl', 'end');
      g += past(e) ? `<circle cx="${L}" cy="${y}" r="6" fill="${col(e)}"/>` : `<circle cx="${L}" cy="${y}" r="6" fill="#fff" stroke="${col(e)}" stroke-width="2.5"/>`;
      ls.forEach((l, i) => { g += txt(tx, y + 4 + i * 15, l, i ? 'tll' : 'tkl'); });
    });
    return svg(W, H, c.title, g);
  }
  const L = 16, R = 16, t0 = T('2024-11-01'), t1 = Math.max(T('2026-12-31'), T(ev[ev.length - 1].date) + 45 * 864e5, T(NOW) + 30 * 864e5), X = t => L + (W - L - R) * (t - t0) / (t1 - t0);
  const xs = ev.map(e => X(T(e.date))), side = ev.map((_, i) => i % 2 ? 1 : -1);
  const wOf = e => Math.max(tw(e.t, 12) * 1.18, tw(dmy(e.date), 11)) + 14;
  const spanOf = (e, x) => x + wOf(e) > W - R ? [x - 6 - wOf(e), x + 4] : [x - 4, x + wOf(e)];
  // Xếp làn riêng từng phía (trên, dưới) theo bề rộng nhãn để nhãn các mốc gần nhau không đè lên nhau (28/12/2026: thêm mốc 2027 làm dồn ở mép phải)
  const laneOf = {}, nLane = {}; [-1, 1].forEach(sd => { const ix = ev.map((e, i) => i).filter(i => side[i] === sd); const ls = lanes(ix.map(i => spanOf(ev[i], xs[i])), 4); ls.forEach((l, k) => { laneOf[ix[k]] = l; }); nLane[sd] = ls.length ? Math.max(...ls) + 1 : 1; });
  const AY = 34 + (nLane[-1] - 1) * 40 + 36, H = AY + 52 + (nLane[1] - 1) * 40 + 20;
  let g = `<line x1="${L}" x2="${W - R}" y1="${AY}" y2="${AY}" class="axb"/>`;
  yearTicks(t0, t1, X, 50).forEach(([y, x]) => { g += `<line x1="${x}" x2="${x}" y1="${AY - 4}" y2="${AY + 4}" class="axl"/>` + txt(x + 3, AY + 16, y, 'ax', 'start'); });
  const xn = X(T(NOW)); g += `<line x1="${xn}" x2="${xn}" y1="${AY - 14}" y2="${AY + 14}" class="now"/>` + txt(xn + 4, AY + 28, 'Nay', 'nowl');
  ev.forEach((e, i) => {
    const x = xs[i], up = side[i] < 0, ln = laneOf[i] || 0, c0 = col(e);
    const y1 = up ? AY - 34 - ln * 40 : AY + 52 + ln * 40, w = wOf(e), ar = x + w > W - R, tx = ar ? x - 6 : x + 6, an = ar ? 'end' : 'start';
    g += `<line x1="${x}" x2="${x}" y1="${AY}" y2="${up ? y1 + 6 : y1 - 16}" stroke="${c0}" stroke-width="1.2" opacity=".55"/>`;
    g += past(e) ? `<circle cx="${x}" cy="${AY}" r="6" fill="${c0}"><title>${esc(e.d || '')}</title></circle>` : `<circle cx="${x}" cy="${AY}" r="6" fill="#fff" stroke="${c0}" stroke-width="2.5"/>`;
    g += txt(tx, y1 - 12, dmy(e.date), 'tdl', an) + txt(tx, y1 + 3, e.t, 'tkl', an);
  });
  return svg(W, H, c.title, g);
}

/* ---------- chart: thanh ngang (có vạch ngưỡng tùy chọn) ---------- */
function hbarRows(rows, W, opt = {}) {
  const narrow = W < 520, lab = r => r.text || nfa(r.value);
  const lw = narrow ? 0 : Math.min(260, Math.max(...rows.map(r => tw(r.label, 12))) + 14), vw = Math.max(...rows.map(r => tw(lab(r), 11.5))) + 12;
  const rh = narrow ? 44 : 32, top = opt.top ?? 6, x0 = lw, span = W - lw - vw - 4;
  const max = Math.max(opt.max || 0, ...rows.map(r => r.value)) || 1, X = v => x0 + span * v / max;
  let g = '';
  rows.forEach((r, i) => {
    const y = top + i * rh, by = narrow ? y + 20 : y + 8, bh = narrow ? 14 : 16, col = r.color || '#2938A8';
    g += narrow ? txt(0, y + 13, r.label, 'lb') : txt(lw - 10, y + 20, r.label, 'lb', 'end');
    g += `<rect x="${x0}" y="${by}" width="${Math.max(1, X(r.value) - x0).toFixed(1)}" height="${bh}" rx="3" fill="${col}"><title>${esc(r.label)}: ${esc(lab(r))}</title></rect>` + txt(X(r.value) + 6, by + bh - 3, lab(r), 'vl', 'start', ` fill="${col}"`);
  });
  const H = top + rows.length * rh + 6;
  if (opt.line) { const x = X(opt.line.v); g += `<line x1="${x}" x2="${x}" y1="${top - 2}" y2="${H - 4}" stroke="#861C52" stroke-width="1.6" stroke-dasharray="6 4"/>` + txt(W - 40, top - 14, opt.line.label, 'vl', 'end', ' fill="#861C52"'); }
  return {g, H};
}
function packagesChart(c, W) {
  const rows = c.rows.map(r => ({...r, color: r.grp === 'bdg' ? '#1f7f83' : '#2938A8'}));
  const {g, H} = hbarRows(rows, W);
  return svg(W, H, c.title, g);
}

/* ---------- chart: cột đứng ---------- */
function barsChart(c, W) {
  const rows = c.rows, narrow = W < 520, L = 8, R = 8, top = 30, H = narrow ? 230 : 270, B = H - 28;
  const max = Math.max(...rows.map(r => r.value)) * 1.12, slot = (W - L - R) / rows.length, bw = Math.min(70, slot * .6), Y = v => B - (B - top) * v / max;
  let g = `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" class="axl"/>`;
  rows.forEach((r, i) => {
    const x = L + slot * i + (slot - bw) / 2, y = Y(r.value), lb = r.text || nfa(r.value);
    g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(B - y).toFixed(1)}" rx="3" fill="#2938A8" opacity="${r.partial ? .5 : 1}"><title>${esc(r.label)}: ${esc(lb)}</title></rect>`;
    g += txt(x + bw / 2, y - 7, lb, 'vl', 'middle', ' fill="#1D2678"') + txt(x + bw / 2, B + 17, r.label, 'ax', 'middle');
  });
  return svg(W, H, c.title, g);
}

/* ---------- chart: trước / sau (quả tạ) ---------- */
function dumbbellChart(c, W) {
  const rows = c.rows, L = 10, R = 46, maxc = Math.max(24, Math.floor((W - 12) / 6.4)), tr0 = L + 4, tr1 = W - R, X = v => tr0 + (tr1 - tr0) * v / 100;
  let y = 8, g = '';
  rows.forEach(r => {
    const ls = wrap(r.label, maxc); ls.forEach((l, i) => { g += txt(L, y + 12 + i * 15, l, 'lb'); }); y += ls.length * 15 + 12;
    const cy = y + 4;
    g += `<line x1="${tr0}" x2="${tr1}" y1="${cy}" y2="${cy}" class="axb"/>`;
    if (r.before !== r.after) g += `<line x1="${X(r.before)}" x2="${X(r.after)}" y1="${cy}" y2="${cy}" stroke="#2938A8" stroke-width="4"/>`;
    g += `<circle cx="${X(r.before)}" cy="${cy}" r="7" fill="#fff" stroke="#8997D6" stroke-width="3"><title>Trước: ${r.before}%</title></circle><circle cx="${X(r.after)}" cy="${cy}" r="6" fill="#2938A8"><title>Từ 01/07/2026: ${r.after}%</title></circle>`;
    g += txt(X(r.after) + (r.after >= 90 ? -10 : 11), cy - 11, r.after + '%', 'vl', r.after >= 90 ? 'end' : 'start', ' fill="#1D2678"');
    if (r.before !== r.after) g += txt(X(r.before), cy + 22, r.before + '%', 'ax', r.before >= 90 ? 'end' : 'start');
    y += 50;
  });
  g += [0, 50, 100].map(v => txt(X(v), y + 4, v + '%', 'ax', v === 100 ? 'end' : v ? 'middle' : 'start')).join('');
  return svg(W, y + 12, c.title, g);
}

/* ---------- chart 1.2: quy mô doanh nghiệp so với ngưỡng ưu đãi (tính từ BCTC) ---------- */
function incentiveData(c) {
  const F = window.PHARMA_FIN; if (!F?.data) return null;
  const last = a => { for (let i = (a || []).length - 1; i >= 0; i--) if (a[i] != null) return [i, a[i]]; return null; };
  const rows = c.tickers.map(t => { const d = F.data[t]; if (!d) return null; const eq = last(d.equity); if (!eq) return null;
    const cx = (d.capex || []).slice(eq[0] - 3, eq[0] + 1).filter(v => v != null).reduce((a, b) => a + b, 0);
    return {t, eq: eq[1], cx, per: F.periods[eq[0]]}; }).filter(Boolean);
  return rows.length ? rows : null;
}
function incentiveChart(c, W) {
  const rows = incentiveData(c); if (!rows) return svg(W, 40, c.title, '');
  const A = hbarRows(rows.map(r => ({label: r.t, value: Math.round(r.eq), color: '#2938A8'})), W, {max: c.capital * 1.08, line: {v: c.capital, label: `Ngưỡng tổng vốn ${nf(c.capital)} tỷ`}, top: 34});
  const B = hbarRows(rows.map(r => ({label: r.t, value: Math.round(r.cx), color: '#1f7f83'})), W, {max: c.disburse * 1.08, line: {v: c.disburse, label: `Ngưỡng giải ngân ${nf(c.disburse)} tỷ`}, top: 34});
  const per = rows[0].per.replace(/(\d{4})Q(\d)/, 'quý $2/$1');
  return svg(W, A.H + B.H + 20, c.title, txt(0, 14, `Vốn chủ sở hữu cuối ${per} (tỷ đồng)`, 'tkl') + A.g + `<g transform="translate(0 ${A.H + 14})">` + txt(0, 14, 'Chi đầu tư tài sản cố định 4 quý gần nhất (tỷ đồng)', 'tkl') + B.g + '</g>');
}

/* ---------- chart 2.1: giá trị trúng thầu theo nhóm kỹ thuật, thuốc nội / ngoại ---------- */
function tenderData() {
  const T0 = window.PHARMA_EXTRA?.dav_tenders; if (!T0?.by_group_origin) return null;
  const acc = {}; Object.values(T0.by_group_origin).forEach(q => Object.entries(q).forEach(([k, o]) => { const a = acc[k] ||= {vn: 0, foreign: 0}; a.vn += o.vn?.value || 0; a.foreign += o.foreign?.value || 0; }));
  return {acc, cov: T0.coverage};
}
function tenderChart(c, W) {
  const D = tenderData(); if (!D) return svg(W, 40, c.title, '');
  const keys = Object.keys(c.labels).filter(k => D.acc[k]), narrow = W < 520, lw = narrow ? 0 : 250, rh = narrow ? 52 : 40, tot = k => (D.acc[k].vn + D.acc[k].foreign) / 1e9, max = Math.max(...keys.map(tot)) || 1, vw = 80, X = v => lw + (W - lw - vw) * v / max;
  let g = '';
  keys.forEach((k, i) => {
    const y = 6 + i * rh, vn = D.acc[k].vn / 1e9, fo = D.acc[k].foreign / 1e9, by = narrow ? y + 22 : y + 6, bh = 18;
    g += narrow ? txt(0, y + 14, `${k} · ${c.labels[k]}`, 'lb') : txt(lw - 10, y + 15, k, 'lb', 'end') + txt(lw - 10, y + 30, c.labels[k], 'ax', 'end');
    g += `<rect x="${lw}" y="${by}" width="${Math.max(0, X(vn) - lw).toFixed(1)}" height="${bh}" rx="2" fill="#2938A8"><title>${k} · thuốc sản xuất trong nước: ${nf(vn)} tỷ</title></rect>`;
    g += `<rect x="${X(vn).toFixed(1)}" y="${by}" width="${Math.max(0, X(vn + fo) - X(vn)).toFixed(1)}" height="${bh}" fill="#59C5C8"><title>${k} · thuốc nhập khẩu: ${nf(fo)} tỷ</title></rect>`;
    const sh = Math.round(vn / (vn + fo) * 100);
    if (X(vn) - lw > 46) g += txt((lw + X(vn)) / 2, by + 13, sh + '%', 'inl', 'middle');
    g += txt(X(vn + fo) + 6, by + 13, nf(vn + fo), 'vl', 'start', ' fill="#1D2678"');
  });
  return svg(W, 12 + keys.length * rh, c.title, g);
}

const CALC = {
  '1.2': m => { const r = incentiveData(m.chart); if (!r) return ''; const e = [...r].sort((a, b) => b.eq - a.eq), x = [...r].sort((a, b) => b.cx - a.cx)[0];
    return `Vốn chủ sở hữu của ${r.length} doanh nghiệp sản xuất niêm yết từ ${nf(Math.min(...r.map(v => v.eq)))} đến ${nf(e[0].eq)} tỷ đồng (cao nhất ${e[0].t}), nhưng chi đầu tư tài sản cố định 4 quý gần nhất cao nhất chỉ ${nf(x.cx)} tỷ (${x.t}), so với mức giải ngân tối thiểu ${nf(m.chart.disburse)} tỷ trong ${m.chart.years} năm của dự án đạt ngưỡng ưu đãi đặc biệt.`; },
  '2.1': m => { const D = tenderData(); if (!D) return ''; const ks = Object.keys(m.chart.labels).filter(k => D.acc[k]), s = k => D.acc[k].vn + D.acc[k].foreign, all = ks.reduce((a, k) => a + s(k), 0), vn = ks.reduce((a, k) => a + D.acc[k].vn, 0);
    const sh = k => Math.round(D.acc[k].vn / s(k) * 100);
    return `Trong ${nf(all / 1e9)} tỷ đồng thuốc generic trúng thầu từ ${dmy(D.cov.from)} đến ${dmy(D.cov.to)}, thuốc sản xuất trong nước chiếm ${Math.round(vn / all * 100)}%: giữ ${sh('Nhóm 4')}% ở nhóm 4 nhưng chỉ ${sh('Nhóm 1')}% ở nhóm 1, nhóm có giá trị lớn nhất (${nf(s('Nhóm 1') / 1e9)} tỷ).`; }
};
const SUBS = {
  '2.1': () => { const D = tenderData(); return D ? `thành tiền trúng thầu · tỷ đồng · ${nf(D.cov.fetched)} trên ${nf(D.cov.total_count)} dòng kết quả đã công bố (${dmy(D.cov.from)} – ${dmy(D.cov.to)})` : ''; }
};
const DRAW = {timeline: timelineChart, incentive: incentiveChart, tender_groups: tenderChart, packages: packagesChart, bars: barsChart, dumbbell: dumbbellChart};
const kk = (cls, color, t) => `<span><i class="${cls}" style="--c:${color}"></i>${t}</span>`;
function legendOf(c) {
  const t = c.type; let items = [];
  if (t === 'timeline') items = [...GROUPS.map(g => kk('k-dot', GC[g.id], esc(g.label))), kk('k-ring', '#64748B', 'chưa tới')];
  else if (t === 'tender_groups') items = [kk('', '#2938A8', 'Thuốc sản xuất trong nước'), kk('', '#59C5C8', 'Thuốc nhập khẩu')];
  else if (t === 'packages') items = Object.entries(c.legend || {}).map(([id, v]) => kk('', id === 'bdg' ? '#1f7f83' : '#2938A8', esc(v)));
  else if (t === 'dumbbell') items = [kk('k-ring', '#8997D6', 'Trước 01/07/2026'), kk('k-dot', '#2938A8', 'Từ 01/07/2026')];
  else if (t === 'incentive') items = [kk('k-dash', '#861C52', 'Ngưỡng ưu đãi đặc biệt')];
  else if (t === 'bars' && c.rows.some(r => r.partial)) items = [kk('', '#2938A8', 'Cả năm'), kk('', 'rgba(41,56,168,.5)', 'Lũy kế đến kỳ')];
  return items.length ? `<div class="sp-legend">${items.join('')}</div>` : '';
}

/* ---------- module ---------- */
const ARROW = {up: '▲', down: '▼', flat: '←'};
function renderModule(m) {
  const host = root.querySelector(`.sp-module[data-mod="${m.id}"]`); if (!host) return;
  const c = m.chart, sub = SUBS[m.id]?.() || c.sub, ins = m.insight || CALC[m.id]?.(m);
  const dt = m.detail || {};
  host.innerHTML = `<header class="sp-mh"><span class="sp-code">${esc(m.id)}</span><h3 class="sp-title">${esc(m.title)}</h3></header>
    ${ins ? `<p class="sp-concl">${esc(ins)}</p>` : ''}
    <div class="sp-vis"><div class="viz-block sp-viz"><div class="chart-title">${esc(c.title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="sp-chart"></div>${legendOf(c)}<div class="sp-src">Nguồn: ${esc(m.src_line)}</div></div></div>
    <div class="sp-dchips">${m.impacts.map(d => `<span class="sp-dc d-${esc(d.dir)}" title="${esc(d.seg)}" tabindex="0"><b aria-hidden="true">${ARROW[d.dir]}</b>${esc(d.seg)}<small>${esc(d.tk)}</small></span>`).join('')}</div>
    <div class="sp-foot">${m.channels.map(x => `<span class="sp-chan">${esc(x)}</span>`).join('')}<span class="sp-sep"></span>${m.tickers.map(x => `<span class="sp-chip t-direct">${esc(x)}</span>`).join('')}</div>
    <details class="sp-detail"><summary>Giải thích & căn cứ</summary><div class="sp-detail-b">
      ${(dt.text || []).map(p => `<p>${esc(p)}</p>`).join('')}
      <dl class="sp-kv">${(dt.framework || []).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="sp-srcs">Nguồn: ${m.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ')}</p>
    </div></details>`;
  mountChart(host.querySelector('.sp-viz'), c);
}

/* ---------- vẽ theo bề rộng thật, vẽ lại khi đổi cỡ / mở sub-tab ---------- */
const hosts = [];
function draw(host) {
  const w = Math.round(host.clientWidth); if (!w || w === +host.dataset.w) return;
  host.dataset.w = w;
  try { host.innerHTML = DRAW[host._c.type](host._c, Math.max(300, w)); } catch (e) { console.error('pharma-policy chart', host._c.title, e); }
}
const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => draw(e.target))) : null;
function mountChart(box, c) {
  const host = box.querySelector('.sp-chart'); host._c = c; hosts.push(host);
  if (ro) ro.observe(host); draw(host);
}

/* ---------- khung trang: mỗi nhóm một pane gồm mục lục trái + các module ---------- */
root.innerHTML = GROUPS.map(g => `<div class="sp-pane" id="sp-pane-${g.id}" data-group="${g.id}" hidden><div class="sp-layout"><aside class="sp-toc" aria-label="Các câu hỏi trong nhóm"></aside><div class="sp-mods">${g.modules.map(id => `<article class="sp-module" data-mod="${id}" data-block-id="${esc(MODS[id]?.block)}" data-update-kind="event" data-cadence="event" data-refresh-status="snapshot"></article>`).join('')}</div></div></div>`).join('');

/* ---------- nhóm, mục lục, trạng thái URL ---------- */
let nav, panes = [];
function setParam(g, mod) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (mod) u.searchParams.set('m', mod); else u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function showGroup(id, opts = {}) {
  if (!panes.some(p => p.dataset.group === id)) id = GROUPS[0].id;
  panes.forEach(p => { p.hidden = p.dataset.group !== id; });
  nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('ph-sp-group', id);
  if (!opts.silent) setParam(id, opts.mod);
  hosts.forEach(draw);
  if (opts.mod) requestAnimationFrame(() => root.querySelector(`.sp-module[data-mod="${opts.mod}"]`)?.scrollIntoView({block: 'start'}));
}
function build() {
  nav = el('nav', 'sp-groups'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Nhóm chính sách');
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}`); b.type = 'button'; b.dataset.go = g.id; b.id = 'sp-tab-' + g.id; b.setAttribute('role', 'tab');
    const pane = root.querySelector(`.sp-pane[data-group="${g.id}"]`);
    if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); panes.push(pane); }
    b.addEventListener('click', () => showGroup(g.id));
    nav.append(b);
    const toc = pane?.querySelector('.sp-toc');
    if (toc) {
      toc.innerHTML = `<ol>${g.modules.map(id => `<li><a href="#sp-m-${id.replace('.', '-')}" data-mod="${id}"><span>${id}</span>${esc(MODS[id]?.short || '')}</a></li>`).join('')}</ol>`;
      toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); root.querySelector(`.sp-module[data-mod="${a.dataset.mod}"]`)?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
    }
  });
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...nav.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.click(); n.focus(); });
  root.prepend(nav);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.sp-pane')?.querySelectorAll('.sp-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.sp-module[data-mod]').forEach(m => io.observe(m));
  }
}

Object.values(MODS).forEach(m => { try { renderModule(m); } catch (e) { console.error('pharma-policy', m.id, e); } });
build();
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? GROUPS.find(g => g.modules.includes(qm))?.id : store.get('ph-sp-group');
showGroup(start, {silent: true});
// Link sâu ?m=2.1: cuộn sau khi khung trang (pharma-frame.js) đã mở đúng sub-tab.
if (qm && MODS[qm]) { const go = () => setTimeout(() => { if (root.offsetParent) root.querySelector(`.sp-module[data-mod="${qm}"]`)?.scrollIntoView({block: 'start'}); }, 400); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
// Sub-tab đang ẩn lúc dựng: vẽ khi được mở (ResizeObserver lo phần lớn; thêm lượt quét cho trình duyệt cũ) và gắn nút chia sẻ ảnh.
addEventListener('resize', () => hosts.forEach(draw));
document.addEventListener('click', () => setTimeout(() => hosts.forEach(draw), 60), true);
setTimeout(() => window.FinShareImage?.scan(root), 1600);
})();
