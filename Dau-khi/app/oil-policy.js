/* Dầu khí · tab Chính sách (02/12/2026) — dựng theo khuôn tab Chính sách ngành Điện (Dien/app/power-policy.js), cùng bộ máy với Sugar/app/sugar-policy.js:
   nhóm dạng nút → mục lục trái → module (số + câu hỏi, 1 dòng insight có số, chart, chip hướng tác động, kênh tài chính, mã niêm yết,
   phần gập "Giải thích & căn cứ"). Nội dung lấy từ data/oil-policy.js (window.OIL_POLICY, dựng từ data/oil/policy.json bằng scripts/build_oil_policy.py).
   Chart là SVG vẽ theo đúng bề rộng khung (vẽ lại khi đổi cỡ, khi mở tab) nên chữ không bị thu nhỏ ở 390px; mục 2.1, 2.2 vẽ từ chuỗi giá dữ liệu ngày.
   Khung trang (oil-frame.js) gọi OilPolicy.mount(phần tử). Trạng thái nhóm/module ở ?policy=&m= như Điện. */
(() => {
'use strict';
const P = window.OIL_POLICY;
if (!P) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const nfa = v => nf(v, Number.isInteger(v) ? 0 : 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
const dmy = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : (s || '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const tw = (s, px = 12) => String(s).length * px * 0.56;  // ước bề rộng chữ (Inter)
const T = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const MODS = Object.fromEntries(P.modules.map(m => [m.id, m]));
const GROUPS = P.groups || [];
const NOW = P.as_of;
const svg = (W, H, aria, body) => `<svg class="chart op-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${body}</svg>`;
const txt = (x, y, s, cls = 'lb', anchor = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="${anchor}"${extra.replace(/ fill="([^"]+)"/, ' style="fill:$1"')}>${esc(s)}</text>`;
function niceMax(v, steps = 5) { const raw = v / steps, p = 10 ** Math.floor(Math.log10(raw)), m = [1, 2, 2.5, 5, 10].find(k => k * p >= raw); return {max: m * p * steps, step: m * p}; }
// Gán nhãn vào làn (lane) để không chồng nhau: trả về chỉ số làn cho từng [x0, x1].
function lanes(spans, maxLane = 3) { const ends = []; return spans.map(([a, b]) => { let i = ends.findIndex(e => e + 8 < a); if (i < 0) { i = ends.length < maxLane ? ends.length : ends.indexOf(Math.min(...ends)); } ends[i] = b; return i; }); }
function yearTicks(t0, t1, X, minGap = 42) {
  const y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear(), out = [];
  const every = (X(Date.UTC(y0 + 1, 0, 1)) - X(Date.UTC(y0, 0, 1))) >= minGap ? 1 : 2;
  for (let y = y0; y <= y1; y++) { const t = Date.UTC(y, 0, 1); if (t >= t0 && t <= t1 && (y - y0) % every === 0) out.push([y, X(t)]); }
  return out;
}

const TT = s => T(s.length === 7 ? s + '-01' : s);
const fd = s => s.length === 7 ? `${s.slice(5)}/${s.slice(0, 4)}` : dmy(s);
const NAVY = '#1D2678', BLUE = '#2938A8', TEAL = '#59C5C8', LAV = '#8997D6', BRICK = '#861C52';

/* ---------- chart 1: trần thu hồi chi phí + thuế theo loại lô (thanh ngang chồng) ---------- */
function recoveryChart(c, W) {
  const cats = c.categories, narrow = W < 520, lw = narrow ? 0 : Math.min(200, Math.max(...cats.map(s => tw(s, 12))) + 14);
  const rh = narrow ? 70 : 62, top = 8, H = top + cats.length * rh + 22, x0 = lw, vw = 40, span = W - lw - vw, X = v => x0 + span * v / 100;
  let g = '';
  [0, 25, 50, 75, 100].forEach(v => { g += `<line x1="${X(v)}" x2="${X(v)}" y1="${top}" y2="${H - 22}" class="gl"/>` + txt(X(v), H - 6, v + '%', 'ax', 'middle'); });
  cats.forEach((cat, i) => {
    const y = top + i * rh, by = narrow ? y + 22 : y + 10, bh = 20, r = c.recovery[i], a = c.recovery_add[i] || 0;
    g += narrow ? txt(0, y + 14, cat, 'lb') : txt(lw - 10, by + 15, cat, 'lb', 'end');
    g += `<rect x="${x0}" y="${by}" width="${(X(r) - x0).toFixed(1)}" height="${bh}" rx="3" fill="${NAVY}"><title>${esc(cat)}: trần thu hồi chi phí ${r}%</title></rect>`;
    g += `<rect x="${X(r)}" y="${by}" width="${(X(r + a) - X(r)).toFixed(1)}" height="${bh}" rx="3" fill="${TEAL}" fill-opacity=".45" stroke="${TEAL}" stroke-dasharray="4 3"><title>Luật Dầu khí 2026: thêm tối đa ${a}%</title></rect>`;
    g += txt(X(r) - 8, by + 15, r + '%', 'inl', 'end') + txt(X(r + a) + 6, by + 15, '+' + a + '%', 'vl', 'start', ` fill="${BLUE}"`);
    const tax = [c.cit[i] != null ? `Thuế TNDN ${c.cit[i]}%` : '', c.export_tax[i] != null ? `Thuế xuất khẩu dầu thô ${c.export_tax[i]}%` : ''].filter(Boolean).join(' · ');
    g += txt(x0, by + bh + 16, tax || 'Thuế theo mức chung', 'ax');
  });
  return svg(W, H, c.title, g);
}

/* ---------- chart 2: mốc chuỗi khí – điện (Gantt theo làn) ---------- */
function timelineChart(c, W) {
  const narrow = W < 560, rows = [], lw = narrow ? 0 : Math.min(250, Math.max(...c.lanes.flatMap(l => l.rows.map(r => tw(r.label, 12)))) + 12);
  c.lanes.forEach(l => { rows.push({head: l.group}); l.rows.forEach(r => rows.push(r)); });
  const t0 = Date.UTC(c.from, 0, 1), t1 = Date.UTC(c.to + 1, 0, 1), R = 8, ax0 = lw, X = t => ax0 + (W - ax0 - R) * (t - t0) / (t1 - t0);
  const hh = 26, rh = narrow ? 54 : 36, top = 22;
  let y = top, g = '', body = '';
  rows.forEach(r => {
    if (r.head) { if (y > top) y += 8; body += txt(0, y + 16, r.head, 'tkl'); y += hh; return; }
    const by = narrow ? y + 30 : y + 11, cy = by + 7, bh = 14;
    body += narrow ? txt(0, y + 14, r.label, 'lb') : txt(lw - 10, cy + 4, r.label, 'lb', 'end');
    const tip = `<title>${esc(r.label)}${r.tip ? ': ' + esc(r.tip) : ''}</title>`;
    if (r.from) {
      const a = X(TT(r.from)), b = X(TT(r.to)), w = Math.max(6, b - a), lab = `${fd(r.from)} – ${fd(r.to)}`, lx = a + w + 6, over = lx + tw(lab, 11) > W;
      if (r.old) { const ox = X(TT(r.old)); body += `<line x1="${ox}" x2="${a}" y1="${cy}" y2="${cy}" stroke="${BRICK}" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="${ox}" cy="${cy}" r="5" fill="#fff" stroke="${BRICK}" stroke-width="2"><title>Mốc cũ: ${esc(fd(r.old))}</title></circle>`; }
      body += `<rect x="${a.toFixed(1)}" y="${by}" width="${w.toFixed(1)}" height="${bh}" rx="4" fill="${r.old ? BLUE : TEAL}">${tip}</rect>` + (over ? txt(a - 6, cy + 4, lab, 'tdl', 'end') : txt(lx, cy + 4, lab, 'tdl'));
    } else {
      const x = X(TT(r.at)), lab = fd(r.at), over = x + 12 + tw(lab, 11) > W;
      body += r.done ? `<path d="M${x} ${cy - 7}l7 7-7 7-7-7z" fill="${NAVY}">${tip}</path>` : `<path d="M${x} ${cy - 7}l7 7-7 7-7-7z" fill="#fff" stroke="${NAVY}" stroke-width="2">${tip}</path>`;
      body += over ? txt(x - 12, cy + 4, lab, 'tdl', 'end') : txt(x + 12, cy + 4, lab, 'tdl');
    }
    y += rh;
  });
  const H = y + 22, B = y;
  for (let yr = c.from; yr <= c.to + 1; yr++) { const x = X(Date.UTC(yr, 0, 1)); g += `<line x1="${x}" x2="${x}" y1="${top - 6}" y2="${B}" class="gl"/>`; if (yr <= c.to) g += txt(x + (X(Date.UTC(yr + 1, 0, 1)) - x) / 2, H - 6, narrow ? "'" + String(yr).slice(2) : yr, 'ax', 'middle'); }
  const nx = X(T(NOW)); body += `<line x1="${nx}" x2="${nx}" y1="${top - 6}" y2="${B}" class="now"/>` + txt(nx + 4, top + 2, 'Nay', 'nowl');
  return svg(W, H, c.title, g + body);
}

/* ---------- chart 3: sản lượng hợp đồng tối thiểu (hình chữ nhật: % × số năm) ---------- */
function qcboxChart(c, W) {
  const L = 40, R = 14, top = 14, H = W < 520 ? 270 : 300, B = H - 28, maxY = c.boxes.reduce((a, b) => Math.max(a, b.years), 0), X = v => L + (W - L - R) * v / (Math.ceil(maxY / 5) * 5), Y = v => B - (B - top) * v / 100;
  let g = '';
  [0, 25, 50, 75, 100].forEach(v => { g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>` + txt(L - 6, Y(v) + 4, v + '%', 'ax', 'end'); });
  for (let v = 0; v <= Math.ceil(maxY / 5) * 5; v += 5) g += txt(X(v), B + 17, v + (v === 0 ? '' : ' năm'), 'ax', v === Math.ceil(maxY / 5) * 5 ? 'end' : 'middle');
  const sorted = [...c.boxes].sort((a, b) => b.years * b.pct - a.years * a.pct);
  sorted.forEach(b => {
    const draft = b.status === 'draft', full = b.pct * b.years / 100, w = X(b.years) - X(0), h = Y(0) - Y(b.pct);
    g += `<rect x="${X(0)}" y="${Y(b.pct)}" width="${w}" height="${h}" rx="4" fill="${draft ? TEAL : NAVY}" fill-opacity="${draft ? .22 : .9}" stroke="${draft ? TEAL : NAVY}" stroke-width="2"${draft ? ' stroke-dasharray="6 4"' : ''}><title>${esc(b.label)}: ${b.pct}% × ${b.years} năm = ${nfa(full)} năm phát đủ</title></rect>`;
    const cx = X(0) + w / 2;
    if (draft) { g += txt(cx, Y(b.pct) - 26, `${b.pct}% × ${b.years} năm = ${nfa(full)} năm phát đủ`, 'tkl', 'middle', ` fill="${BLUE}"`) + txt(cx, Y(b.pct) - 9, b.label, 'tll', 'middle'); }
    else { g += txt(cx, Y(b.pct) + h / 2 - 2, `${b.pct}% × ${b.years} năm = ${nfa(full)} năm phát đủ`, 'inl', 'middle') + txt(cx, Y(b.pct) + h / 2 + 16, b.label, 'inl', 'middle'); }
  });
  return svg(W, H, c.title, g);
}

/* ---------- dữ liệu ngày: giá bán lẻ Petrolimex + giá xăng 92 Singapore bình quân từng kỳ ---------- */
function retailRows() {
  const S = window.SECTOR_DAILY?.sources || {}, R = (S.retail_fuel?.records || []).filter(r => r.ron95 != null && r.e5 != null), G = (S.singapore_cracks?.records || []).filter(x => x.gasoline_92 != null);
  return R.map((r, i) => {
    const prev = R[i - 1]?.date, xs = prev ? G.filter(x => x.date >= prev && x.date < r.date) : [];
    return {date: r.date, ron95: r.ron95, e5: r.e5, sg: xs.length ? xs.reduce((a, x) => a + x.gasoline_92, 0) / xs.length : null};
  });
}
const pct = (a, b) => (b - a) / a * 100;
function retailInsight() {
  const R = retailRows(); if (R.length < 3) return null;
  const pk = R.reduce((a, r) => r.ron95 > a.ron95 ? r : a), last = R.at(-1), sg = R.filter(r => r.sg != null), s0 = sg.find(r => r.date === pk.date) || sg[0], s1 = sg.at(-1);
  return `Từ đỉnh ${nf(pk.ron95)} đ/lít ngày ${dmy(pk.date)}, giá RON95 giảm ${nf(-pct(pk.ron95, last.ron95), 1)}% về ${nf(last.ron95)} đ/lít ngày ${dmy(last.date)}; giá xăng 92 Singapore bình quân kỳ giảm ${nf(-pct(s0.sg, s1.sg), 1)}% (${nf(s0.sg, 1)} → ${nf(s1.sg, 1)} USD/thùng).`;
}
function e10Insight() {
  const R = retailRows(); if (R.length < 3) return null; const d = R.map(r => r.ron95 - r.e5), avg = d.reduce((a, b) => a + b, 0) / d.length;
  return `Trong ${R.length} kỳ điều hành ${dmy(R[0].date).slice(0, 5)}–${dmy(R.at(-1).date)}, xăng E10 RON95 đắt hơn E5 RON92 bình quân ${nf(avg)} đ/lít, có ${d.filter(x => x < 0).length} kỳ còn rẻ hơn; E5 RON92 chỉ được bán tới 31/12/2030.`;
}

function e10Short() {
  const R = retailRows(); if (R.length < 3) return ''; const d = R.map(r => r.ron95 - r.e5), avg = d.reduce((a, b) => a + b, 0) / d.length;
  return ` E10 RON95 đắt hơn E5 RON92 bình quân ${nf(avg)} đ/lít trong ${R.length} kỳ, có ${d.filter(x => x < 0).length} kỳ rẻ hơn; E5 RON92 chỉ được bán tới 31/12/2030.`;
}

/* ---------- chart 4: giá bán lẻ vs giá Singapore, kèm khung nhỏ chênh lệch E10 − E5 (gộp mục E10 cũ) ---------- */
function retailChart(c, W) {
  const R = retailRows(); if (R.length < 2) return '';
  const narrow = W < 560, L = 50, Rt = narrow ? 40 : 46, top = 18, H0 = narrow ? 290 : 320, B = H0 - 26, IH = 62, IT = B + 44, H = IT + IH + 22, t0 = T(R[0].date), t1 = T(R.at(-1).date), X = t => L + (W - L - Rt) * (t - t0) / (t1 - t0);
  const lo = Math.floor(Math.min(...R.map(r => Math.min(r.ron95, r.e5))) / 2000) * 2000, hi = Math.ceil(Math.max(...R.map(r => r.ron95)) / 2000) * 2000;
  const sv = R.filter(r => r.sg != null).map(r => r.sg), lo2 = Math.floor(Math.min(...sv) / 20) * 20, hi2 = Math.ceil(Math.max(...sv) / 20) * 20;
  const Y = v => B - (B - top) * (v - lo) / (hi - lo), Y2 = v => B - (B - top) * (v - lo2) / (hi2 - lo2);
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, v2 = lo2 + (hi2 - lo2) * i / 4; g += `<line x1="${L}" x2="${W - Rt}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>` + txt(L - 6, Y(v) + 4, nf(v / 1000) + 'k', 'ax', 'end') + txt(W - Rt + 6, Y(v) + 4, nf(v2), 'ax'); }
  const mths = []; for (let t = Date.UTC(+R[0].date.slice(0, 4), +R[0].date.slice(5, 7) - 1, 1); t <= t1; t = Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth() + 1, 1)) if (t >= t0) mths.push(t);
  mths.forEach((t, i) => { if (narrow && i % 2) return; const d = new Date(t); g += txt(X(t), B + 17, `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCFullYear()).slice(2)}`, 'ax', 'middle'); });
  const line = (key, col, ya, dash, w = 2.4) => { const pts = R.filter(r => r[key] != null).map(r => `${X(T(r.date)).toFixed(1)},${ya(r[key]).toFixed(1)}`).join(' '); return `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${w}"${dash ? ' stroke-dasharray="6 4"' : ''} stroke-linejoin="round"/>`; };
  g += line('e5', TEAL, Y) + line('ron95', NAVY, Y) + line('sg', BRICK, Y2, true);
  R.forEach(r => { g += `<circle cx="${X(T(r.date)).toFixed(1)}" cy="${Y(r.ron95).toFixed(1)}" r="3" fill="${NAVY}"><title>${esc(dmy(r.date))} · RON95 ${nf(r.ron95)} đ/lít · E5 RON92 ${nf(r.e5)} đ/lít${r.sg != null ? ' · Singapore 92 bình quân kỳ ' + nf(r.sg, 1) + ' USD/thùng' : ''}</title></circle>`; });
  const pk = R.reduce((a, r) => r.ron95 > a.ron95 ? r : a), last = R.at(-1);
  g += txt(Math.min(X(T(pk.date)), W - Rt - 30), Y(pk.ron95) - 9, nf(pk.ron95), 'vl', 'middle', ` fill="${NAVY}"`) + txt(X(T(last.date)) - 4, Y(last.ron95) - 9, nf(last.ron95), 'vl', 'end', ` fill="${NAVY}"`);
  g += txt(L - 6, 10, 'đồng/lít', 'ax', 'end') + txt(W - Rt + 6, 10, 'USD/thùng', 'ax');
  // khung nhỏ: E10 RON95 − E5 RON92 mỗi kỳ
  const D = R.map(r => ({t: T(r.date), date: r.date, v: r.ron95 - r.e5})), avg = D.reduce((a, d) => a + d.v, 0) / D.length;
  const dlo = Math.min(0, Math.floor(Math.min(...D.map(d => d.v)) / 500) * 500), dhi = Math.ceil(Math.max(...D.map(d => d.v)) / 500) * 500, Yd = v => IT + IH - IH * (v - dlo) / (dhi - dlo), bw = Math.max(4, Math.min(12, (W - L - Rt) / D.length * .6));
  g += txt(L, IT - 10, 'E10 RON95 − E5 RON92 (đ/lít)', 'tkl');
  [dlo, 0, dhi].filter((v, i, a) => a.indexOf(v) === i).forEach(v => { g += `<line x1="${L}" x2="${W - Rt}" y1="${Yd(v)}" y2="${Yd(v)}" class="${v === 0 ? 'axl' : 'gl'}"/>` + txt(L - 6, Yd(v) + 4, nf(v), 'ax', 'end'); });
  D.forEach(d => { const x = X(d.t), y0 = Yd(0), y1 = Yd(d.v); g += `<rect x="${(x - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" rx="2" fill="${d.v >= 0 ? BLUE : BRICK}" fill-opacity=".85"><title>${esc(dmy(d.date))}: E10 RON95 ${d.v > 0 ? 'đắt hơn' : 'rẻ hơn'} E5 RON92 ${nf(Math.abs(d.v))} đ/lít</title></rect>`; });
  g += `<line x1="${L}" x2="${W - Rt}" y1="${Yd(avg)}" y2="${Yd(avg)}" stroke="${TEAL}" stroke-width="1.8" stroke-dasharray="6 4"/>` + txt(W - Rt + 6, Yd(avg) + 4, 'TB ' + nf(avg), 'ax');
  mths.forEach((t, i) => { if (narrow && i % 2) return; const dd = new Date(t); g += txt(X(t), IT + IH + 16, `${String(dd.getUTCMonth() + 1).padStart(2, '0')}/${String(dd.getUTCFullYear()).slice(2)}`, 'ax', 'middle'); });
  return svg(W, H, c.title, g);
}

/* ---------- chart 5: chênh lệch E10 RON95 − E5 RON92 theo kỳ ---------- */
function e10Chart(c, W) {
  const R = retailRows(); if (R.length < 2) return '';
  const D = R.map(r => ({date: r.date, v: r.ron95 - r.e5})), avg = D.reduce((a, d) => a + d.v, 0) / D.length, narrow = W < 560;
  const L = 44, Rt = 12, top = 20, H = 270, B = H - 30, lo = Math.min(0, Math.floor(Math.min(...D.map(d => d.v)) / 500) * 500), hi = Math.ceil(Math.max(...D.map(d => d.v)) / 500) * 500, Y = v => B - (B - top) * (v - lo) / (hi - lo), band = (W - L - Rt) / D.length;
  let g = '';
  for (let v = lo; v <= hi; v += 500) g += `<line x1="${L}" x2="${W - Rt}" y1="${Y(v)}" y2="${Y(v)}" class="${v === 0 ? 'axl' : 'gl'}"/>` + txt(L - 6, Y(v) + 4, nf(v), 'ax', 'end');
  D.forEach((d, i) => {
    const cx = L + band * (i + .5), bw = Math.max(4, band * .66), y0 = Y(0), y1 = Y(d.v);
    g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" rx="2" fill="${d.v >= 0 ? NAVY : BRICK}"><title>${esc(dmy(d.date))}: ${d.v > 0 ? '+' : ''}${nf(d.v)} đ/lít</title></rect>`;
    if (!narrow || i % 3 === 0 || i === D.length - 1) g += txt(cx, B + 16, dmy(d.date).slice(0, 5), 'ax', 'middle');
  });
  g += `<line x1="${L}" x2="${W - Rt}" y1="${Y(avg)}" y2="${Y(avg)}" stroke="${TEAL}" stroke-width="1.8" stroke-dasharray="6 4"/>`;
  return svg(W, H, c.title, g);
}

/* ---------- chart 6: thuế xăng dầu đang giảm, thanh thời hạn ---------- */
function taxGanttChart(c, W) {
  const narrow = W < 600, t0 = T(c.from), t1 = T(c.to), lw = narrow ? 0 : Math.min(190, Math.max(...c.rows.map(r => tw(r.tax, 12.5))) + 16), R = 10, X = t => lw + (W - lw - R) * (t - t0) / (t1 - t0);
  const top = 6, rh = narrow ? 76 : 60, H = top + c.rows.length * rh + 26, B = H - 26;
  let g = '', body = '';
  const step = narrow ? 6 : 3;
  for (let t = new Date(t0), i = 0; +t <= t1; t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1)), i++) { if (t.getUTCMonth() % step) continue; const x = X(+t); g += `<line x1="${x}" x2="${x}" y1="${top}" y2="${B}" class="gl"/>` + txt(x, H - 8, `${String(t.getUTCMonth() + 1).padStart(2, '0')}/${String(t.getUTCFullYear()).slice(narrow ? 2 : 0)}`, 'ax', 'middle'); }
  c.rows.forEach((r, i) => {
    const y = top + i * rh, by = narrow ? y + 38 : y + 26, bh = 16;
    body += narrow ? txt(0, y + 14, r.tax, 'lb') + txt(0, y + 28, r.scope, 'ax') : txt(lw - 10, y + 30, r.tax, 'lb', 'end') + txt(lw - 10, y + 44, r.scope, 'ax', 'end');
    r.bars.forEach(b => {
      const a = X(T(b.from)), e = X(T(b.to)), w = Math.max(5, e - a), lab = b.label, lx = a, an = lx + tw(lab, 12) > W ? 'end' : 'start';
      body += `<rect x="${a.toFixed(1)}" y="${by}" width="${w.toFixed(1)}" height="${bh}" rx="4" fill="${BLUE}"><title>${esc(r.tax)}: ${esc(lab)} · ${esc(dmy(b.from))} – ${esc(dmy(b.to))} · ${esc(b.doc || '')}</title></rect>`;
      body += txt(an === 'end' ? Math.min(e, W) : lx, by - 6, lab, 'tll', an) + txt(e, by + bh + 14, 'đến ' + dmy(b.to), 'ax', 'end');
    });
  });
  const nx = X(T(NOW)); body += `<line x1="${nx}" x2="${nx}" y1="${top}" y2="${B}" class="now"/>` + txt(nx + 4, top + 10, 'Nay', 'nowl');
  return svg(W, H, c.title, g + body);
}

const DRAW = {recovery: recoveryChart, timeline: timelineChart, qcbox: qcboxChart, retail: retailChart, e10: e10Chart, taxgantt: taxGanttChart};
const legendOf = c => {
  const it = [];
  if (c.type === 'recovery') it.push([NAVY, 'Trần hiện hành (Luật 12/2022/QH15)', 'box'], [TEAL, 'Luật Dầu khí 2026: thêm tối đa', 'band']);
  if (c.type === 'timeline') it.push([NAVY, 'Mốc đã diễn ra', 'dot'], ['#fff', 'Mốc dự kiến', 'ring'], [BLUE, 'Khoảng thời gian (mốc cũ bị lùi)', 'box'], [TEAL, 'Khoảng thời gian dự kiến', 'box']);
  if (c.type === 'qcbox') it.push([NAVY, 'Hiện hành', 'box'], [TEAL, 'Dự thảo, chưa áp dụng', 'band']);
  if (c.type === 'retail') it.push([NAVY, 'RON95 (trục trái)', 'line'], [TEAL, 'E5 RON92 (trục trái)', 'line'], [BRICK, 'Xăng 92 Singapore bình quân kỳ (trục phải)', 'dash'], [BLUE, 'Khung dưới: E10 đắt hơn E5', 'box'], [BRICK, 'E10 rẻ hơn E5', 'box']);
  if (c.type === 'e10') it.push([NAVY, 'E10 đắt hơn E5', 'box'], [BRICK, 'E10 rẻ hơn E5', 'box'], [TEAL, 'Bình quân ' + nf(retailRows().reduce((t, r) => t + r.ron95 - r.e5, 0) / Math.max(1, retailRows().length)) + ' đ/lít', 'dash']);
  if (!it.length) return '';
  return `<div class="op-legend">${it.map(([col, name, kind]) => `<span><i class="k-${kind}"${kind === 'band' ? '' : ` style="--c:${col}"`}></i>${esc(name)}</span>`).join('')}</div>`;
};

window.OilPolicy = {mount(root) {
/* ---------- vẽ theo bề rộng thật, vẽ lại khi đổi cỡ / mở sub-tab ---------- */
const hosts = [];
function draw(host) {
  const w = Math.round(host.clientWidth); if (!w || w === +host.dataset.w) return;
  host.dataset.w = w;
  try { host.innerHTML = DRAW[host._c.type](host._c, Math.max(300, w)); } catch (e) { console.error('oil-policy chart', host._c.title, e); }
}
const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => draw(e.target))) : null;
function mountChart(box, c) {
  const host = box.querySelector('.op-chart'); host._c = c; hosts.push(host);
  if (ro) ro.observe(host); draw(host);
}

/* ---------- module ---------- */
const ARROW = {up: '▲', down: '▼', flat: '←'};
function renderModule(m) {
  const host = root.querySelector(`.op-module[data-mod="${m.id}"]`); if (!host) return;
  const c = m.chart, auto = m.auto === 'retail' ? (retailInsight() ? retailInsight() + e10Short() : null) : m.auto === 'e10' ? e10Insight() : null, insight = auto || m.insight;
  const tick = [...new Set(m.effects.flatMap(e => e.t))];
  host.innerHTML = `<header class="op-mh"><span class="op-code">${esc(m.id)}</span><h3 class="op-title">${esc(m.title)}</h3>${(m.badges || []).map(b => `<span class="op-badge b-${esc(b.k)}">${esc(b.t)}</span>`).join('')}</header>
    <p class="op-concl">${esc(insight)}</p>
    <div class="op-vis"><div class="viz-block op-viz"><div class="chart-title">${esc(c.title)}</div>${c.sub ? `<div class="chart-sub">${esc(c.sub)}</div>` : ''}<div class="op-chart"></div>${c.milestones ? `<div class="op-cchips">${c.milestones.map(([d, t]) => `<span><b>${esc(d)}</b> ${esc(t)}</span>`).join('')}</div>` : ''}${legendOf(c)}<div class="op-src">Nguồn: ${esc(c.source)}</div></div></div>
    <div class="op-dchips">${m.effects.map(e => `<span class="op-dc d-${esc(e.dir)}" title="${esc(e.n || '')}" tabindex="0"><b aria-hidden="true">${ARROW[e.dir]}</b>${esc(e.seg)}<small>${esc(e.t.join(' · '))}</small></span>`).join('')}</div>
    <div class="op-foot">${m.channels.map(k => `<span class="op-chan">${esc(k)}</span>`).join('')}<span class="op-sep"></span>${tick.map(t => `<span class="op-chip t-direct">${esc(t)}</span>`).join('')}</div>
    <details class="op-detail"><summary>Giải thích & căn cứ</summary><div class="op-detail-b">
      <p>${esc(m.explain)}</p>
      <div class="op-dirs">${m.effects.map(e => `<p class="d-${esc(e.dir)}"><b>${ARROW[e.dir]} ${esc(e.seg)} (${esc(e.t.join(', '))})</b> ${esc(e.n || '')}</p>`).join('')}</div>
      <dl class="op-kv">${m.basis.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <p class="op-srcs">Nguồn: ${m.sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>`).join(' · ')}</p>
    </div></details>`;
  mountChart(host.querySelector('.op-viz'), c);
}

/* ---------- khung trang: mỗi nhóm một pane gồm mục lục trái + các module ---------- */
root.innerHTML = GROUPS.map(g => `<div class="op-pane" id="op-pane-${g.id}" data-group="${g.id}" hidden><div class="op-layout"><aside class="op-toc" aria-label="Các câu hỏi trong nhóm"></aside><div class="op-mods">${g.modules.map(id => `<article class="op-module" data-mod="${id}" data-block-id="${esc(MODS[id]?.block)}" data-update-kind="event" data-cadence="event" data-refresh-status="snapshot"></article>`).join('')}</div></div></div>`).join('');

/* ---------- nhóm, mục lục, trạng thái URL ---------- */
let nav, panes = [];
function setParam(g, mod) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (mod) u.searchParams.set('m', mod); else u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function showGroup(id, opts = {}) {
  if (!panes.some(p => p.dataset.group === id)) id = GROUPS[0].id;
  panes.forEach(p => { p.hidden = p.dataset.group !== id; });
  nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('op-group', id);
  if (!opts.silent) setParam(id, opts.mod);
  hosts.forEach(draw);
  if (opts.mod) requestAnimationFrame(() => root.querySelector(`.op-module[data-mod="${opts.mod}"]`)?.scrollIntoView({block: 'start'}));
}
function build() {
  nav = el('nav', 'op-groups'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Nhóm chính sách');
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}`); b.type = 'button'; b.dataset.go = g.id; b.id = 'op-tab-' + g.id; b.setAttribute('role', 'tab');
    const pane = root.querySelector(`.op-pane[data-group="${g.id}"]`);
    if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); panes.push(pane); }
    b.addEventListener('click', () => showGroup(g.id));
    nav.append(b);
    const toc = pane?.querySelector('.op-toc');
    if (toc) {
      toc.innerHTML = `<ol>${g.modules.map(id => `<li><a href="#op-m-${id.replace('.', '-')}" data-mod="${id}"><span>${id}</span>${esc(MODS[id]?.short || '')}</a></li>`).join('')}</ol>`;
      toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); root.querySelector(`.op-module[data-mod="${a.dataset.mod}"]`)?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
    }
  });
  nav.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...nav.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.click(); n.focus(); });
  root.prepend(nav);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.op-pane')?.querySelectorAll('.op-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.op-module[data-mod]').forEach(m => io.observe(m));
  }
}

/* ---------- A: bảng Chính sách → mã → cơ chế → chiều → hiệu lực; C: lịch catalyst có "so what" theo mã ---------- */
const DIRTXT = {up: 'tăng', down: 'giảm', flat: 'trung tính'};
const tk = ([t, dir]) => `<span class="op-dc d-${esc(dir)}" title="${esc(DIRTXT[dir])}"><b aria-hidden="true">${ARROW[dir]}</b>${esc(t)}</span>`;
function policyTable() {
  const sec = el('section', 'op-top'); sec.setAttribute('aria-label', 'Chính sách và mã niêm yết');
  sec.innerHTML = `<h3 class="op-sh">Chính sách nào tác động tới mã nào</h3>
    <div class="op-tw"><table class="op-tbl"><thead><tr><th>Chính sách</th><th>Cơ chế tác động</th><th>Mã · chiều</th><th>Hiệu lực</th></tr></thead><tbody>${(P.table || []).map(r => `<tr>
      <td data-l="Chính sách"><b>${esc(r.policy)}</b><a href="#op-m-${esc(r.go.replace('.', '-'))}" class="op-go" data-mod="${esc(r.go)}">Xem chart ${esc(r.go)} →</a></td>
      <td data-l="Cơ chế">${esc(r.mech)}</td>
      <td data-l="Mã · chiều"><div class="op-who">${r.who.map(tk).join('')}</div></td>
      <td data-l="Hiệu lực"><b>${esc(r.when)}</b>${r.note ? `<small>${esc(r.note)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
    <p class="op-note">▲ lợi hơn · ▼ bất lợi hơn · ← không chịu tác động trực tiếp, đọc theo từng kỳ. Chiều lấy từ chip tác động của từng mục bên dưới; chưa phải dự báo lợi nhuận.</p>`;
  sec.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); root.querySelector(`.op-module[data-mod="${a.dataset.mod}"]`)?.scrollIntoView({block: 'start', behavior: 'smooth'}); });
  return sec;
}
function catalystList() {
  const sec = el('section', 'op-cal'); sec.setAttribute('aria-label', 'Lịch catalyst');
  sec.innerHTML = `<h3 class="op-sh">Lịch catalyst: sự kiện có ngày và ý nghĩa với từng mã</h3>
    <ol class="op-cl">${(P.catalysts || []).map(c => { const past = c.d && c.d < NOW; return `<li class="${past ? 'is-past' : c.d ? '' : 'is-open'}"><div class="op-cd">${esc(c.label)}</div><div class="op-cb"><b>${esc(c.title)}</b><ul>${c.so.map(([t, dir, txt]) => `<li><span class="op-dc d-${esc(dir)}"><b aria-hidden="true">${ARROW[dir]}</b>${esc(t)}</span><span>${esc(txt)}</span></li>`).join('')}</ul></div></li>`; }).join('')}</ol>
    <p class="op-note">Chỉ liệt kê mốc đã có trong văn bản hoặc thông cáo dẫn ở các mục trên; mục "Chưa có ngày" chờ ban hành. Chiều tác động là cơ chế, không phải dự báo con số.</p>`;
  return sec;
}

P.modules.forEach(m => { try { renderModule(m); } catch (e) { console.error('oil-policy', m.id, e); } });
build();
if (GROUPS.length < 2) nav.hidden = true;
root.querySelector('.op-groups')?.after(policyTable());
root.append(catalystList());
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? GROUPS.find(g => g.modules.includes(qm))?.id : store.get('op-group');
showGroup(start, {silent: true});
// Link sâu ?m=2.1: cuộn sau khi khung trang (oil-frame.js) đã mở đúng sub-tab.
if (qm && MODS[qm]) { const go = () => setTimeout(() => { if (root.offsetParent) root.querySelector(`.op-module[data-mod="${qm}"]`)?.scrollIntoView({block: 'start'}); }, 400); if (document.readyState === 'complete') go(); else addEventListener('load', go, {once: true}); }
// Sub-tab đang ẩn lúc dựng: vẽ khi được mở (ResizeObserver lo phần lớn; thêm lượt quét cho trình duyệt cũ) và gắn nút chia sẻ ảnh.
addEventListener('resize', () => hosts.forEach(draw));
document.addEventListener('click', () => setTimeout(() => hosts.forEach(draw), 60), true);
setTimeout(() => window.FinShareImage?.scan(root), 1600);
}};

const pre = document.getElementById('oil-policy'); if (pre && !pre.dataset.mounted) { pre.dataset.mounted = '1'; window.OilPolicy.mount(pre); }
})();
