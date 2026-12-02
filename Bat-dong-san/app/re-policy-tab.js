/* BĐS dân cư · Bức tranh ngành › 05 Chính sách theo khuôn Điện (03/12/2026; người dùng: "update theo flow của ngành Điện, có insight, chart visualization thôi").
   4 nhóm theo chỗ chính sách đánh vào chuỗi giá trị (Đất & tiền sử dụng đất → Pháp lý & tháo gỡ dự án → Bán hàng & NOXH → Vốn), 10 module.
   Mỗi module: số + câu hỏi · một dòng nhận định có số · chart SVG (vẽ theo bề rộng thật, vẽ lại khi đổi cỡ) · chip hướng tác động, kênh tài chính, mã
   · phần gập "Giải thích & căn cứ". Dữ liệu: data/realestate-policy.js (window.RE_POLICY) build từ data/realestate/policy.json bằng
   scripts/build_realestate_policy.py; chart giao dịch và trái phiếu đọc thêm window.RE_MARKET_HISTORY, window.REALESTATE_PUBLIC.
   app/re-frame.js dời #re-policy vào sub-tab Chính sách và gọi RePolicy.open(k) cho link cũ (land, housing, kdbds, nq171, law, credit, docs).
   Nhóm/module đang mở lưu ở ?policy=&m= như Điện. */
(() => {
'use strict';
const P = window.RE_POLICY, root = document.getElementById('re-policy');
if (!P || !root) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nfx = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: d}) : '—';
const dmy = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : (s || '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const MODS = Object.fromEntries((P.modules || []).map(m => [m.id, m]));
const GROUPS = P.groups || [];
const LEGACY = P.legacy_keys || {};
const groupOf = id => GROUPS.find(g => g.modules.includes(id));
const KIND = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
const DIR = {up: ['▲', 'Có lợi'], down: ['▼', 'Bất lợi'], flat: ['←', 'Trung tính'], mixed: ['◆', 'Hai chiều']};
const mid = id => id.replace('.', '-');
const C = {navy: '#2938A8', teal: '#2BA5A8', grey: '#9AA3BD', plum: '#861C52', amber: '#C29100', lav: '#8997D6'};
const tw = (s, fs) => String(s).length * fs * 0.56;
function wrap(s, max, fs) {
  const words = String(s).split(' '), lines = []; let cur = '';
  words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (tw(t, fs) > max && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur); return lines;
}
const tspans = (lines, x, lh) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');
function niceMax(v) { const p = Math.pow(10, Math.floor(Math.log10(v || 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 8 ? 8 : 16) * p; }
const SV = (W, H, fs, label, body) => `<svg class="rp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}" style="--fs:${fs}px">${body}</svg>`;
const sizes = W => { const small = W < 560; return {small, fs: small ? 11 : 12, l: small ? 40 : 52}; };
function yGrid(max, l, r, y, ticks, fmt) {
  let g = '';
  for (let i = 0; i <= ticks; i++) { const v = max * i / ticks, yy = y(v); g += `<line x1="${l}" x2="${r}" y1="${yy}" y2="${yy}" class="gl"/><text x="${l - 6}" y="${yy + 4}" text-anchor="end" class="ax">${fmt(v)}</text>`; }
  return g;
}
const quarterIdx = q => { const m = /Q(\d)\/(\d{4})/.exec(q); return m ? +m[2] * 4 + +m[1] : 0; };
const qShort = q => q.replace(/Q(\d)\/\d{2}(\d{2})/, 'Q$1/$2');

/* Cột dọc dùng chung: nhóm hoặc chồng, màu từng cột, vạch mốc chính sách (marks: [{i, t}]). */
function cols(W, o) {
  const {small, fs, l} = sizes(W), r = 10, X = o.x, n = X.length, S = o.series, fmt = o.fmt || (v => nfx(v, o.digits || 0));
  const step = (W - l - r) / n, gw = Math.min(o.stacked ? 44 : Math.min(150, S.length * 48), step * .8), bw = o.stacked ? gw : gw / S.length;
  const lab = X.map(x => wrap(x, step - 4, fs)), nl = Math.max(...lab.map(a => a.length)), b = 12 + nl * (fs + 3);
  const nm = (o.marks || []).length, t = 20 + nm * 15, H = (small ? 210 : 250) + nl * 6 + nm * 15;
  const tot = i => S.reduce((a, s) => a + (fin(s.values[i]) ? s.values[i] : 0), 0);
  const top = o.stacked ? Math.max(...X.map((_, i) => tot(i))) : Math.max(...S.flatMap(s => s.values.filter(fin)));
  const max = o.max || niceMax(top * 1.12), y = v => t + (H - t - b) * (1 - v / max);
  let body = yGrid(max, l, W - r, y, 4, fmt);
  X.forEach((x, i) => {
    const cx = l + step * (i + .5); let acc = 0;
    S.forEach((s, k) => {
      const v = s.values[i]; if (!fin(v)) return;
      const c = s.colors?.[i] || s.color, x0 = o.stacked ? cx - gw / 2 : cx - gw / 2 + k * bw, h = (y(0) - y(v));
      const yy = o.stacked ? y(acc + v) : y(v);
      body += `<rect x="${x0.toFixed(1)}" y="${yy.toFixed(1)}" width="${(bw - (o.stacked ? 0 : 2)).toFixed(1)}" height="${h.toFixed(1)}" rx="${o.stacked ? 0 : 3}" fill="${c}"><title>${esc(x)} · ${esc(s.name)}: ${fmt(v)}${o.unit ? ' ' + esc(o.unit) : ''}</title></rect>`;
      if (!o.stacked && (o.showVals !== false)) body += `<text x="${(x0 + (bw - 2) / 2).toFixed(1)}" y="${(yy - 5).toFixed(1)}" text-anchor="middle" class="vl" fill="${c}" ${gw / S.length < 30 ? 'style="font-size:10.5px"' : ''}>${fmt(v)}</text>`;
      acc += v;
    });
    if (o.stacked && o.totals) body += `<text x="${cx.toFixed(1)}" y="${(y(tot(i)) - 5).toFixed(1)}" text-anchor="middle" class="vl" fill="#303540" style="font-size:10.5px">${fmt(tot(i))}</text>`;
    if (!(small && n > 8 && i % 2)) body += `<text x="${cx.toFixed(1)}" y="${H - b + 15}" text-anchor="middle" class="ax">${tspans(lab[i], cx.toFixed(1), fs + 3)}</text>`;
  });
  (o.marks || []).forEach((m, j) => {
    const cx = l + step * (m.i + .5), ty = 12 + j * 15, right = cx + tw(m.t, fs) + 8 > W;
    body += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${ty + 3}" y2="${y(0)}" class="mk"/><text x="${(cx + (right ? -4 : 4)).toFixed(1)}" y="${ty + 1}" text-anchor="${right ? 'end' : 'start'}" class="mkt">${esc(m.t)}</text>`;
  });
  return SV(W, H, fs, o.label, body);
}
/* Cặp thanh ngang (trước / sau) hoặc một thanh: rows [{label, before, after, hl, note}]. */
function pairs(W, rows, unit, label) {
  const {small, fs} = sizes(W), lw = Math.min(small ? 140 : 230, W * .4), rh = small ? 50 : 52, H = rows.length * rh + 8;
  const max = Math.max(...rows.flatMap(r => [r.before, r.after].filter(fin))) * 1.25 || 1, x = v => lw + (W - lw - 14) * v / max;
  const f = v => nfx(v, 2) + (unit === '%' ? '%' : '');
  let body = '';
  rows.forEach((r, i) => {
    const yy = 4 + i * rh, ls = wrap(r.label, lw - 10, fs), same = r.before === r.after, c = r.hl ? C.plum : C.navy;
    body += `<g><text x="${lw - 8}" y="${yy + rh / 2 - (ls.length - 1) * (fs + 1) / 2 + 2}" text-anchor="end" class="lb">${tspans(ls, lw - 8, fs + 2)}</text>`;
    if (fin(r.before) && !same) body += `<rect x="${lw}" y="${yy + 6}" width="${Math.max(2, x(r.before) - lw).toFixed(1)}" height="14" rx="3" fill="${C.grey}"><title>Trước: ${f(r.before)}</title></rect><text x="${(x(r.before) + 6).toFixed(1)}" y="${yy + 17}" class="vl" fill="#6B7392">${f(r.before)}</text>`;
    const ay = fin(r.before) && !same ? yy + 24 : yy + 15;
    if (fin(r.after)) body += `<rect x="${lw}" y="${ay}" width="${Math.max(2, x(r.after) - lw).toFixed(1)}" height="14" rx="3" fill="${c}"><title>${same ? '' : 'Sau: '}${f(r.after)}</title></rect><text x="${(x(r.after) + 6).toFixed(1)}" y="${ay + 11}" class="vl" fill="${c}">${f(r.after)}</text>`;
    if (r.note) body += `<text x="${lw + 2}" y="${yy + rh - 2}" class="ax" style="font-size:${fs - 1}px">${esc(r.note)}</text>`;
    body += '</g>';
  });
  return SV(W, H, fs, label, body);
}
function hbars(W, rows, unit, label) {
  const {small, fs} = sizes(W), lw = Math.min(small ? 140 : 210, W * .4), rh = 34, H = rows.length * rh + 8;
  const max = Math.max(...rows.map(r => r.v)) * 1.2 || 1, x = v => lw + (W - lw - 14) * v / max;
  return SV(W, H, fs, label, rows.map((r, i) => { const yy = 4 + i * rh, ls = wrap(r.label, lw - 10, fs), c = r.color || C.navy;
    return `<g><text x="${lw - 8}" y="${yy + rh / 2 + 4 - (ls.length - 1) * (fs + 1) / 2}" text-anchor="end" class="lb">${tspans(ls, lw - 8, fs + 2)}</text><rect x="${lw}" y="${yy + 7}" width="${Math.max(2, x(r.v) - lw).toFixed(1)}" height="${rh - 14}" rx="4" fill="${c}"/><text x="${(x(r.v) + 6).toFixed(1)}" y="${yy + rh / 2 + 4}" class="vl" fill="${c}">${nfx(r.v, 1)}${unit}</text></g>`; }).join(''));
}
/* Một thanh chồng nằm ngang: parts [{label, v, color}] trên tổng total (phần còn lại màu nhạt). */
function stacked(W, parts, total, remLabel, label) {
  const {small, fs} = sizes(W), bx = 4, bw = W - 8, H = 30 + parts.length * 22 + 22, sum = parts.reduce((a, p) => a + p.v, 0);
  let acc = 0, body = '';
  parts.forEach(p => { const w = bw * p.v / total; body += `<rect x="${(bx + acc).toFixed(1)}" y="6" width="${Math.max(2, w).toFixed(1)}" height="24" fill="${p.color}"><title>${esc(p.label)}: ${nfx(p.v)} (${nfx(p.v / total * 100, 1)}%)</title></rect>`; acc += w; });
  body += `<rect x="${(bx + acc).toFixed(1)}" y="6" width="${(bw - acc).toFixed(1)}" height="24" fill="#E3E7F0"><title>${esc(remLabel)}: ${nfx(total - sum)}</title></rect>`;
  parts.forEach((p, i) => { body += `<rect x="4" y="${42 + i * 22}" width="10" height="10" rx="2" fill="${p.color}"/><text x="20" y="${51 + i * 22}" class="lb">${esc(p.label)}: <tspan class="vl" fill="${p.color}">${nfx(p.v)} tỷ · ${nfx(p.v / total * 100, 1)}%</tspan></text>`; });
  body += `<rect x="4" y="${42 + parts.length * 22}" width="10" height="10" rx="2" fill="#E3E7F0"/><text x="20" y="${51 + parts.length * 22}" class="lb">${esc(remLabel)}: ${nfx(total - sum)} tỷ</text>`;
  return SV(W, H, fs, label, body);
}

/* ---------- chart theo loại ---------- */
const CH = {
  // Dải thấp – cao từng địa bàn so với bảng cũ (= 1 lần); mũi tên = chỉ công bố cận dưới.
  ranges(v, W) {
    const {small, fs} = sizes(W), lw = Math.min(small ? 140 : 250, W * .4), rh = small ? 44 : 40, t = 22, H = t + v.rows.length * rh + 26, rw = small ? 78 : 96;
    const x = val => lw + (W - lw - rw) * val / v.max;
    let g = '';
    for (let i = 0; i <= v.max; i += small ? 2 : 1) g += `<line x1="${x(i)}" x2="${x(i)}" y1="${t - 4}" y2="${H - 22}" class="gl"/><text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ax">×${i}</text>`;
    g += `<line x1="${x(1)}" x2="${x(1)}" y1="${t - 6}" y2="${H - 22}" class="mk"/><text x="${x(1) + 4}" y="${t - 8}" class="mkt">bảng cũ = ×1</text>`;
    v.rows.forEach((r, i) => {
      const yy = t + i * rh + rh / 2, ls = wrap(r.label, lw - 10, fs), xl = x(r.low), xh = x(r.high), c = r.color;
      g += `<g><title>${esc(r.label)}: ${esc(r.text)}</title><text x="${lw - 8}" y="${yy + 4 - (ls.length - 1) * (fs + 1) / 2}" text-anchor="end" class="lb">${tspans(ls, lw - 8, fs + 2)}</text>`;
      if (r.high > r.low) g += `<rect x="${xl.toFixed(1)}" y="${yy - 6}" width="${(xh - xl).toFixed(1)}" height="12" rx="6" fill="${c}" opacity=".85"/>`;
      g += `<circle cx="${xl.toFixed(1)}" cy="${yy}" r="6" fill="${c}"/>`;
      if (r.open) g += `<path d="M${(xh + 4).toFixed(1)} ${yy - 7}l9 7l-9 7z" fill="${c}"/>`;
      else if (r.high > r.low) g += `<circle cx="${xh.toFixed(1)}" cy="${yy}" r="6" fill="${c}"/>`;
      g += `<text x="${(xh + (r.open ? 18 : 12)).toFixed(1)}" y="${yy + 4}" class="vl" fill="${c}">${esc(r.text)}</text></g>`;
    });
    return SV(W, H, fs, v.title, g);
  },
  // Chu kỳ bảng giá đất: mức "năm/lần" theo giai đoạn, vạch mốc luật.
  step(v, W) {
    const {small, fs, l} = sizes(W), r = 12, nm = v.marks.length, t = 14 + nm * 15, H = (small ? 230 : 270) + nm * 15, b = 28, pal = [C.lav, C.teal, C.navy];
    const X = (yr, mo = 0) => l + (W - l - r) * ((yr + mo / 12) - v.x0) / (v.x1 - v.x0), y = val => t + (H - t - b) * (1 - val / v.ymax);
    let g = yGrid(v.ymax, l, W - r, y, v.ymax / 2, a => nfx(a));
    for (let yr = v.x0; yr <= v.x1; yr += small ? 2 : 1) g += `<text x="${X(yr)}" y="${H - 10}" text-anchor="middle" class="ax">${yr}</text>`;
    v.segs.forEach((s, i) => {
      const xa = X(s.from), xb = X(s.to), c = pal[i % pal.length], yt = y(s.y), lines = wrap(s.t, Math.max(60, xb - xa - 6), fs);
      g += `<g><title>${esc(s.t)}: ${esc(s.d)}</title><rect x="${xa.toFixed(1)}" y="${yt.toFixed(1)}" width="${(xb - xa).toFixed(1)}" height="${(y(0) - yt).toFixed(1)}" fill="${c}" opacity=".22"/><path d="M${xa.toFixed(1)} ${yt.toFixed(1)}H${xb.toFixed(1)}" stroke="${c}" stroke-width="3" fill="none"/><text x="${((xa + xb) / 2).toFixed(1)}" y="${(yt - 8 - (lines.length - 1) * (fs + 2)).toFixed(1)}" text-anchor="middle" class="vl" fill="${c}">${tspans(lines, ((xa + xb) / 2).toFixed(1), fs + 2)}</text>${/năm\/lần/.test(s.t) ? '' : `<text x="${((xa + xb) / 2).toFixed(1)}" y="${(yt + 18).toFixed(1)}" text-anchor="middle" class="lb" style="font-weight:700">${nfx(s.y)} năm/lần</text>`}</g>`;
    });
    v.marks.forEach((m, j) => {
      const [yr, mo] = m.at.split('-').map(Number), cx = X(yr, mo - 1), ty = 12 + j * 15, right = cx + tw(m.t, fs) + 8 > W;
      g += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${ty + 3}" y2="${y(0)}" class="mk"/><text x="${(cx + (right ? -4 : 4)).toFixed(1)}" y="${ty + 1}" text-anchor="${right ? 'end' : 'start'}" class="mkt">${esc(m.t)}</text>`;
    });
    return SV(W, H, fs, v.title, g);
  },
  beforeafter(v, W) { return pairs(W, v.rows, v.unit, v.title); },
  // Tình trạng xử lý dự án tồn đọng + tổng số dự án được báo lên qua các mốc.
  status(v, W) {
    const {small, fs, l} = sizes(W), parts = v.parts, tot = parts.reduce((a, p) => a + p.v, 0), bw = W - 8;
    let acc = 0, g = `<text x="4" y="12" class="lb" style="font-weight:700">Tình trạng đến ${esc(v.asof)}: ${nfx(tot)} dự án</text>`;
    parts.forEach(p => { const w = bw * p.v / tot; g += `<rect x="${(4 + acc).toFixed(1)}" y="22" width="${Math.max(2, w).toFixed(1)}" height="26" fill="${p.color}"><title>${esc(p.label)}: ${nfx(p.v)} (${nfx(p.v / tot * 100, 1)}%)</title></rect>`; if (w > 44) g += `<text x="${(4 + acc + w / 2).toFixed(1)}" y="40" text-anchor="middle" class="vl" fill="#fff">${nfx(p.v / tot * 100)}%</text>`; acc += w; });
    parts.forEach((p, i) => { g += `<rect x="4" y="${62 + i * 20}" width="10" height="10" rx="2" fill="${p.color}"/><text x="20" y="${71 + i * 20}" class="lb">${esc(p.label)}: <tspan class="vl" fill="${p.color}">${nfx(p.v)}</tspan> dự án · ${nfx(p.v / tot * 100, 1)}%</text>`; });
    const y0 = 62 + parts.length * 20 + 18, S = v.series, h = 120, t = y0 + 24, step = (W - l - 10) / S.length, bwd = Math.min(70, step * .5), max = niceMax(Math.max(...S.map(s => s.v)) * 1.1), y = val => t + h * (1 - val / max);
    g += `<text x="4" y="${y0 + 8}" class="lb" style="font-weight:700">${esc(v.series_title)}</text>`;
    S.forEach((s, i) => { const cx = l + step * (i + .5); g += `<rect x="${(cx - bwd / 2).toFixed(1)}" y="${y(s.v).toFixed(1)}" width="${bwd.toFixed(1)}" height="${(y(0) - y(s.v)).toFixed(1)}" rx="3" fill="${C.navy}"><title>${esc(s.d)}: ${nfx(s.v)}</title></rect><text x="${cx.toFixed(1)}" y="${(y(s.v) - 5).toFixed(1)}" text-anchor="middle" class="vl" fill="${C.navy}">${nfx(s.v)}</text><text x="${cx.toFixed(1)}" y="${t + h + 16}" text-anchor="middle" class="ax">${esc(s.d)}</text>`; });
    return SV(W, t + h + 24, fs, v.title, g);
  },
  // Sáu khâu vòng đời dự án; bấm / chạm một khâu để xem luật trước → sau. Mốc hiệu lực bên dưới.
  lifecycle(v) {
    const TAG = {fast: 'Nhanh hơn', cost: 'Tốn kém hơn', strict: 'Siết chặt hơn', open: 'Chờ nghị định'}, sel = v._sel ?? 0, s = v.steps[sel];
    const btn = v.steps.map((x, i) => `<button type="button" class="rp-ls t-${x.tags[0]}" data-i="${i}" aria-pressed="${i === sel}"><b>${i + 1}. ${esc(x.t)}</b><span>${esc(x.a)}</span><em>${x.tags.map(t => TAG[t]).join(' · ')}</em></button>`).join('');
    const tl = v.milestones.map(m => `<div class="rp-tl-i${m.d > P.as_of ? ' plan' : ''}${m.key ? ' key' : ''}"><b>${dmy(m.d)}</b>${esc(m.t)}</div>`).join('');
    return `<div class="rp-life" role="group" aria-label="Các khâu của dự án">${btn}</div><div class="rp-ba"><div class="bf"><small>Trước</small>${esc(s.before)}</div><div class="af"><small>Sau khi luật mới có hiệu lực</small>${esc(s.after)}</div></div><div class="rp-tl" aria-label="Mốc hiệu lực">${tl}</div>`;
  },
  // Trần thu tiền người mua theo bước (cộng dồn) + vốn chủ tối thiểu.
  collect(v, W) {
    const S = [{name: 'Mức tối đa', color: C.navy, values: v.steps.map(s => s.cap), colors: v.steps.map(s => s.cap >= 95 ? C.teal : C.navy)}];
    let svg = cols(W, {x: v.steps.map(s => s.t), series: S, max: 100, fmt: a => nfx(a) + '%', unit: '% giá trị hợp đồng', label: v.title});
    const alt = v.steps.find(s => s.alt);
    const note = alt ? `<div class="rp-legend"><span><i style="background:${C.navy}"></i>Trần thu cộng dồn</span><span><i style="background:${C.teal}"></i>Khi cấp giấy chứng nhận</span><span>Trước bàn giao: ${nfx(alt.cap)}%, riêng ${esc(alt.alt_t)} ${nfx(alt.alt)}%</span></div>` : '';
    return svg + note + `<div class="rp-subt">${esc(v.equity_title)}<small>% tổng vốn đầu tư dự án</small></div>` + hbars(W, v.equity.map((e, i) => ({label: e.label, v: e.v, color: i ? C.teal : C.navy})), '%', v.equity_title);
  },
  // Giao dịch thành công theo quý (Bộ Xây dựng) + vùng cấm phân lô bán nền.
  txmarks(v, W) {
    const Q = (window.RE_MARKET_HISTORY?.moc_quarterly || []).filter(r => fin(r.transactions_land) && fin(r.transactions_apt_house));
    let svg = '';
    if (Q.length) {
      const L = Q.map(r => r.quarter), marks = v.marks.map(m => ({i: L.indexOf(m.q), t: m.t})).filter(m => m.i >= 0);
      svg = cols(W, {x: L.map(qShort), stacked: true, totals: W >= 560, marks, label: v.title, unit: 'giao dịch', series: [
        {name: 'Đất nền', color: C.navy, values: Q.map(r => r.transactions_land)}, {name: 'Căn hộ, nhà riêng lẻ', color: C.teal, values: Q.map(r => r.transactions_apt_house)}]});
      svg += `<div class="rp-legend"><span><i style="background:${C.navy}"></i>Đất nền</span><span><i style="background:${C.teal}"></i>Căn hộ, nhà riêng lẻ</span></div>`;
    }
    return svg + `<div class="rp-subt">${esc(v.zones_title)}</div><div class="rp-zones">${v.zones.map(z => `<div class="rp-zone k-${z.k}"><b>${esc(z.t)}</b><span>${esc(z.d)}</span></div>`).join('')}</div>`;
  },
  // NOXH: kế hoạch – hoàn thành, gói tín dụng, trần thu nhập trước/sau.
  noxh(v, W) {
    const Y = v.years, svg = cols(W, {x: Y.map(y => y.y), label: v.title, unit: 'căn', fmt: a => nfx(a / 1000, 1) + (W < 560 ? '' : ' nghìn'), series: [
      {name: 'Kế hoạch giao', color: C.grey, values: Y.map(y => y.plan)}, {name: 'Đã hoàn thành', color: C.navy, values: Y.map(y => y.done)}, {name: 'Dự kiến cả năm', color: C.teal, values: Y.map(y => y.est)}]});
    const lg = `<div class="rp-legend"><span><i style="background:${C.grey}"></i>Kế hoạch giao</span><span><i style="background:${C.navy}"></i>Đã hoàn thành</span><span><i style="background:${C.teal}"></i>Dự kiến cả năm</span></div>`;
    const p = v.package;
    return svg + lg + `<div class="rp-subt">${esc(v.package_title)}<small>${esc(v.package_sub)}</small></div>` + stacked(W, p.parts, p.total, 'Chưa giải ngân', v.package_title)
      + `<div class="rp-subt">${esc(v.income_title)}<small>${esc(v.income_sub)}</small></div>` + pairs(W, v.income, '', v.income_title);
  },
  // Tăng trưởng dư nợ so cuối 2025; vạch đứt = định hướng chung.
  growth(v, W) {
    const {small, fs} = sizes(W), lw = Math.min(small ? 150 : 250, W * .42), rh = 50, t = 18, H = t + v.rows.length * rh + 6, rw = 54;
    const max = Math.max(v.target, ...v.rows.map(r => r.v)) * 1.15, x = val => lw + (W - lw - rw) * val / max;
    let g = `<line x1="${x(v.target)}" x2="${x(v.target)}" y1="${t - 4}" y2="${H - 2}" class="mk"/><text x="${x(v.target) + 4}" y="${t - 6}" class="mkt">${esc(v.target_t)}</text>`;
    v.rows.forEach((r, i) => { const yy = t + i * rh, ls = wrap(r.label, lw - 10, fs), c = r.color;
      g += `<g><text x="${lw - 8}" y="${yy + 22 - (ls.length - 1) * (fs + 1) / 2}" text-anchor="end" class="lb">${tspans(ls, lw - 8, fs + 2)}</text>${r.stock ? `<text x="${lw - 8}" y="${yy + 22 + (ls.length - 1) * (fs + 2) / 2 + fs + 3}" text-anchor="end" class="ax" style="font-size:${fs - 1}px">${esc(r.stock)}</text>` : ''}<rect x="${lw}" y="${yy + 10}" width="${Math.max(2, x(r.v) - lw).toFixed(1)}" height="24" rx="4" fill="${c}"><title>${esc(r.label)}: +${nfx(r.v, 2)}%</title></rect><text x="${(x(r.v) + 6).toFixed(1)}" y="${yy + 27}" class="vl" fill="${c}">+${nfx(r.v, 1)}%</text></g>`; });
    return SV(W, H, fs, v.title, g);
  },
  // Trái phiếu BĐS: phát hành theo năm (mốc nghị định) + gốc đến hạn theo tháng (HNX).
  bonds(v, W) {
    const B = window.REALESTATE_PUBLIC?.blocks || {}, R = B.cbond_issuance?.records || [], D = (B.cbond_maturity?.records || []).filter(r => fin(r.due));
    let out = '';
    if (R.length) {
      const by = {}; R.forEach(r => { const y = r.date.slice(0, 4); by[y] = (by[y] || 0) + (r.value || 0); });
      const Y = Object.keys(by).sort().filter(y => y >= '2021'), last = R.at(-1).date.slice(5, 7), ly = Y.at(-1);
      const marks = v.marks.map(m => ({i: Y.indexOf(m.y), t: m.t})).filter(m => m.i >= 0);
      out += cols(W, {x: Y.map(y => y === ly ? `${y} (đến T${+last})` : y), marks, label: v.title, unit: 'nghìn tỷ đồng', digits: 0, series: [{name: 'Giá trị phát hành', color: C.navy, values: Y.map(y => by[y] / 1000), colors: Y.map(y => y === ly ? C.teal : C.navy)}]});
    }
    if (D.length) {
      const top = Math.max(...D.map(r => r.due)), peak = D.map(r => r.due >= top * .55);
      out += `<div class="rp-subt">${esc(v.due_title)}<small>${esc(v.due_sub)}</small></div>` + cols(W, {x: D.map(r => `T${+r.date.slice(5, 7)}/${r.date.slice(2, 4)}`), label: v.due_title, unit: 'nghìn tỷ đồng', digits: 0, showVals: W >= 560, series: [{name: 'Gốc đến hạn', color: C.lav, values: D.map(r => r.due / 1000), colors: D.map((r, i) => peak[i] ? C.plum : C.lav)}]});
    }
    return out;
  }
};
const SVGTYPES = new Set(Object.keys(CH));
const srcLine = list => list?.length ? `<div class="rp-src">Nguồn: ${list.map(x => x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>` : esc(x.label)).join(' · ')}</div>` : '';

/* ---------- module ---------- */
const HOSTS = [];
function vizBlock(m, v) {
  const box = el('div', 'viz-block rp-viz');
  box.innerHTML = `<div class="chart-title">${esc(v.title)}</div>${v.sub ? `<div class="chart-sub">${esc(v.sub)}</div>` : ''}<div class="rp-host"></div>${srcLine(m.src)}`;
  const host = box.querySelector('.rp-host'), h = {host, v, w: 0};
  HOSTS.push(h);
  if (v.type === 'lifecycle') host.addEventListener('click', e => { const b = e.target.closest('.rp-ls'); if (!b) return; v._sel = +b.dataset.i; h.w = 0; draw(h, true); });
  return box;
}
function draw(h, force) {
  const w = Math.round(h.host.clientWidth);
  if (!w || (!force && Math.abs(w - h.w) < 8)) return;
  h.w = w;
  try { h.host.innerHTML = CH[h.v.type](h.v, Math.max(280, w)); } catch (e) { console.error('re-policy chart', e); }
}
function tableHtml(t) { return t ? `<div class="tablewrap"><table class="rp-table"><thead><tr>${t.head.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''; }
function renderModule(m) {
  const host = document.getElementById('rp-m-' + mid(m.id)); if (!host) return;
  const badges = (m.badges || []).map(b => `<span class="rp-badge b-${esc(b.k)}">${esc(b.t)}</span>`).join('');
  host.innerHTML = `<header class="rp-mh"><span class="rp-code">${esc(m.id)}</span><h3 class="rp-title">${esc(m.title)}</h3>${badges}</header><p class="rp-concl">${esc(m.insight)}</p><div class="rp-vis"></div>`;
  host.querySelector('.rp-vis').append(vizBlock(m, m.viz));
  const imp = (m.dirs || []).map(i => `<span class="rp-dc d-${i.dir}" title="${esc(DIR[i.dir][1] + (i.n ? ': ' + i.n : ''))}"><b aria-hidden="true">${DIR[i.dir][0]}</b>${esc(i.t)}</span>`).join('');
  const chans = (m.channels || []).map(c => `<span class="rp-chan">${esc(c)}</span>`).join('');
  const tks = (m.tickers || []).map(t => `<span class="rp-chip t-${t.k}" title="${esc(KIND[t.k] + (t.n ? ': ' + t.n : ''))}">${esc(t.t)}</span>`).join('');
  host.insertAdjacentHTML('beforeend', `<div class="rp-foot">${imp}</div><div class="rp-foot">${chans}<span class="rp-sep"></span>${tks}</div>
    <details class="research-fold rp-detail"><summary>Giải thích & căn cứ</summary><div class="research-detail">
      <p>${esc(m.explain)}</p>${m.pitfall ? `<p><b>Lưu ý khi đọc chart:</b> ${esc(m.pitfall)}</p>` : ''}
      <div class="rp-who">${(m.dirs || []).map(i => `<p><b>${DIR[i.dir][0]} ${esc(i.t)}:</b> ${esc(i.n || DIR[i.dir][1])}</p>`).join('')}</div>
      ${m.framework?.length ? `<dl class="rp-kv">${m.framework.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${(m.tickers || []).some(t => t.n) ? `<div class="rp-who">${m.tickers.filter(t => t.n).map(t => `<p><b>${esc(t.t)}</b> (${KIND[t.k].toLowerCase()}): ${esc(t.n)}</p>`).join('')}</div>` : ''}
      ${tableHtml(m.table)}
      <p class="rp-chipkey"><span class="rp-chip t-direct">Mã</span> trực tiếp · <span class="rp-chip">Mã</span> gián tiếp · <span class="rp-chip t-potential">Mã</span> tiềm năng</p>
      <div class="rp-src">Nguồn: ${(m.sources || []).map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)).join(' · ')} · kiểm ${dmy(P.as_of)}</div>
    </div></details>`);
}

/* ---------- nhóm, mục lục, trạng thái URL ---------- */
const tabbar = root.querySelector('.rp-subnav'), panes = [...root.querySelectorAll('.rp-tabpane')];
let cur = null;
function setParam(g, m) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (m) u.searchParams.set('m', m); else u.searchParams.delete('m'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function refresh() { HOSTS.forEach(h => draw(h)); }
function showGroup(id, o = {}) {
  const i = panes.findIndex(p => p.dataset.pane === id); if (i < 0) return;
  cur = id;
  panes.forEach((p, k) => { p.hidden = k !== i; });
  [...tabbar.children].forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('rp-tab', id);
  if (!o.silent) setParam(id, o.mod);
  requestAnimationFrame(refresh);
  if (o.mod) setTimeout(() => { const t = document.getElementById('rp-m-' + mid(o.mod)); if (t && t.offsetParent) t.scrollIntoView({block: 'start', behavior: o.smooth ? 'smooth' : 'auto'}); }, o.delay ?? 60);
}
function buildNav() {
  tabbar.setAttribute('role', 'tablist'); tabbar.setAttribute('aria-label', 'Nhóm chính sách');
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}<small>${esc(g.stage || '')}</small>`); b.type = 'button'; b.dataset.go = g.id; b.setAttribute('role', 'tab'); b.id = 'rp-tabbtn-' + g.id;
    const pane = panes.find(p => p.dataset.pane === g.id); if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); }
    b.addEventListener('click', () => showGroup(g.id));
    tabbar.append(b);
    const toc = pane?.querySelector('.rp-toc'); if (!toc) return;
    toc.innerHTML = `<ol>${g.modules.map(id => `<li><a href="#rp-m-${mid(id)}" data-mod="${id}"><span>${id}</span>${esc(MODS[id]?.short || '')}</a></li>`).join('')}</ol>`;
    toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); e.stopPropagation(); document.getElementById('rp-m-' + mid(a.dataset.mod))?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
  });
  tabbar.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...tabbar.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const nx = bs[(i + d + bs.length) % bs.length]; nx.click(); nx.focus(); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod, toc = e.target.closest('.rp-tabpane')?.querySelector('.rp-toc'); toc?.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.rp-module[data-mod]').forEach(x => io.observe(x));
  }
}

/* ---------- chạy ---------- */
(P.modules || []).forEach(m => { try { renderModule(m); } catch (e) { console.error('re-policy', m.id, e); } });
buildNav();
if ('ResizeObserver' in window) { const ro = new ResizeObserver(es => es.forEach(e => { const h = HOSTS.find(x => x.host === e.target); if (h) draw(h); })); HOSTS.forEach(h => ro.observe(h.host)); }
else window.addEventListener('resize', refresh);
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? groupOf(qm)?.id : store.get('rp-tab');
showGroup(GROUPS.some(g => g.id === start) ? start : GROUPS[0]?.id, {silent: true});
// Mở theo khóa: nhóm (land|legal|sales|capital), mã module (1.1) hoặc khóa link cũ (land, housing, kdbds, nq171, law, credit, docs).
function resolve(k) { const m = MODS[k] ? k : LEGACY[k], g = GROUPS.find(x => x.id === k) || (m && groupOf(m)); return {m: MODS[k] || LEGACY[k] ? m : null, g}; }
window.RePolicy = {
  open(k) { const r = k ? resolve(k) : {}; if (!r.g) { refresh(); return false; } showGroup(r.g.id, {mod: r.m, delay: 450}); return true; },
  showFor(node) { const p = node?.closest?.('.rp-tabpane'); if (p) showGroup(p.dataset.pane, {silent: true}); },
  current: () => cur
};
if (qm && MODS[qm]) addEventListener('re:frame', () => setTimeout(() => { const t = document.getElementById('rp-m-' + mid(qm)); if (t && t.offsetParent) t.scrollIntoView({block: 'start'}); }, 500), {once: true});
})();
