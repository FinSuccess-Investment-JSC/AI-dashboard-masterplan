/* Vận tải biển · Bức tranh ngành › 08 Chính sách theo khuôn Điện (02/12/2026; người dùng: "update theo flow của ngành Điện, có insight, chart visualization thôi").
   3 nhóm theo chỗ chính sách đánh vào chuỗi giá trị (Khí thải & chi phí nhiên liệu → Thương mại & cấm vận → Đội tàu & thuế Việt Nam), 9 module.
   Mỗi module: số + câu hỏi · một dòng nhận định có số · chart SVG (vẽ theo bề rộng thật, vẽ lại khi đổi cỡ) · chip hướng tác động, kênh tài chính, mã
   · phần gập "Giải thích & căn cứ". Dữ liệu: data/shipping-policy.js (window.VTB_POLICY) build từ data/shipping/policy.json bằng
   scripts/build_shipping_policy.py. app/ship-frame.js dời khối #vtb-policy vào sub-tab Chính sách và gọi VtbPolicy.open(k) cho link cũ
   (?sub=ustr|sanc|ets|imo|code|fleet|docs#mt4). Nhóm/module đang mở lưu ở ?policy=&m= như Điện. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'shipping') return;
const P = window.VTB_POLICY, root = document.getElementById('vtb-policy');
if (!P || !root) return;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const nfx = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: d}) : '—';  // bỏ số 0 thừa: 13,625 · 21,5 · 100
const dmy = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : (s || '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const MODS = Object.fromEntries((P.modules || []).map(m => [m.id, m]));
const GROUPS = P.groups || [];
const groupOf = id => GROUPS.find(g => g.modules.includes(id));
const KIND = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
const DIR = {up: ['▲', 'Có lợi'], down: ['▼', 'Bất lợi'], flat: ['←', 'Trung tính']};
const BADGE = {'Dự thảo': 'b-draft', 'Sắp hiệu lực': 'b-soon', 'Sắp hết hạn': 'b-exp', 'Đang tạm hoãn': 'b-hold', 'Có hiệu lực': 'b-on'};
const mid = id => id.replace('.', '-');
// Ước lượng bề rộng chữ (px) để xuống dòng nhãn trục trong SVG.
const tw = (s, fs) => String(s).length * fs * 0.56;
function wrap(s, max, fs) {
  const words = String(s).split(' '), lines = []; let cur = '';
  words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (tw(t, fs) > max && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur); return lines;
}
const tspans = (lines, x, lh) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');
function niceMax(v) { const p = Math.pow(10, Math.floor(Math.log10(v || 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
function yAxis(max, x0, x1, y, ticks = 4, unit = '', d = 0) {
  let g = '';
  for (let i = 0; i <= ticks; i++) { const v = max * i / ticks, yy = y(v); g += `<line x1="${x0}" x2="${x1}" y1="${yy}" y2="${yy}" class="gl"/><text x="${x0 - 6}" y="${yy + 4}" text-anchor="end" class="ax">${nfx(v, d)}</text>`; }
  return g;
}

/* ---------- chart SVG: vẽ theo bề rộng thật của khối ---------- */
const CH = {
  // Đường bậc: mỗi mức giữ tới mốc kế tiếp. bands: tô vùng giữa hai chuỗi / dưới một chuỗi (vd. bậc giá đơn vị bù IMO).
  steps(v, W) {
    const S = v.series, X = v.x, n = X.length, small = W < 560, fs = small ? 11 : 12;
    const l = small ? 34 : 44, r = small ? 10 : 18, t = 16, H = small ? 230 : 280, b = 34;
    const max = niceMax(Math.max(...S.flatMap(s => s.values)) * 1.12), y = val => t + (H - t - b) * (1 - val / max);
    const step = (W - l - r) / n, xs = i => l + step * i, xe = i => l + step * (i + 1);
    const path = s => s.values.map((val, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)} ${y(val).toFixed(1)}H${xe(i).toFixed(1)}`).join('');
    let bands = '';
    (v.bands || []).forEach(bd => {
      const top = bd.below != null ? S[bd.below] : S[bd.to], bot = bd.below != null ? null : S[bd.from];
      const up = top.values.map((val, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)} ${y(val).toFixed(1)}H${xe(i).toFixed(1)}`).join('');
      const down = bot ? bot.values.map((val, i) => [xe(i), y(val), xs(i)]).reverse().map(([a, yy, c]) => `L${a.toFixed(1)} ${yy.toFixed(1)}H${c.toFixed(1)}`).join('') : `L${xe(n - 1).toFixed(1)} ${y(0).toFixed(1)}H${xs(0).toFixed(1)}`;
      bands += `<path d="${up}${down}Z" fill="${bd.color}" opacity=".16"/>`;
      const k = Math.max(0, n - (small ? 2 : 3)), mid = bot ? (y(top.values[k]) + y(bot.values[k])) / 2 : (y(top.values[k]) + y(0)) / 2;
      bands += `<text x="${(xs(k) + step * .5).toFixed(1)}" y="${(mid + 4).toFixed(1)}" text-anchor="middle" class="bl" fill="${bd.color}">${esc(bd.label)}</text>`;
    });
    const lines = S.map(s => `<path d="${path(s)}" fill="none" stroke="${s.color}" stroke-width="2.5"/>`).join('');
    const every = small && n > 5 ? 2 : 1;
    const dots = S.map((s, si) => s.values.map((val, i) => {
      const cx = xs(i) + step * .5, cy = y(val), show = i % every === 0 || i === n - 1, pct = v.pct_from_first && i ? ` (−${nfx((1 - val / s.values[0]) * 100, 1)}%)` : '';
      const dy = S.length > 1 && si === 0 ? 16 : -9;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" fill="${s.color}"><title>${esc(s.name)} · ${esc(X[i])}: ${nfx(val, v.digits)} ${esc(v.unit)}${pct}</title></circle>${show ? `<text x="${cx.toFixed(1)}" y="${(cy + dy).toFixed(1)}" text-anchor="middle" class="vl" fill="${s.color}">${nfx(val, v.digits)}</text>` : ''}`;
    }).join('')).join('');
    const xl = X.map((x, i) => (i % every === 0 || i === n - 1) ? `<text x="${(xs(i) + step * .5).toFixed(1)}" y="${H - b + 18}" text-anchor="middle" class="ax">${esc(x)}</text>` : '').join('');
    return `<svg class="vp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px">${yAxis(max, l, W - r, y, 4, v.unit)}${bands}${lines}${dots}${xl}</svg>`;
  },
  // Cột dọc; low = dải thấp–cao (vd. thị phần 7–8%); highlight_from = cột từ chỉ số này đổi màu (mức mới).
  bars(v, W) {
    const s = v.series[0], X = v.x, n = X.length, small = W < 560, fs = small ? 11 : 12;
    const l = small ? 34 : 44, r = 10, t = 22, step = (W - l - r) / n, bw = Math.min(64, step * .56);
    const lab = X.map(x => wrap(x, step - 6, fs)), nl = Math.max(...lab.map(a => a.length)), b = 14 + nl * (fs + 3), H = (small ? 210 : 250) + nl * 6;
    const max = niceMax(Math.max(...s.values) * 1.1), y = val => t + (H - t - b) * (1 - val / max);
    const body = s.values.map((val, i) => {
      const cx = l + step * (i + .5), x0 = cx - bw / 2, lo = s.low?.[i];
      const c = s.colors?.[i] || (v.highlight_from != null && i >= v.highlight_from ? '#59C5C8' : s.color);
      const bar = fin(lo) ? `<rect x="${x0.toFixed(1)}" y="${y(lo).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(lo)).toFixed(1)}" rx="3" fill="${c}" opacity=".55"/><rect x="${x0.toFixed(1)}" y="${y(val).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(lo) - y(val)).toFixed(1)}" rx="3" fill="${c}"/>`
        : `<rect x="${x0.toFixed(1)}" y="${y(val).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(val)).toFixed(1)}" rx="3" fill="${c}"/>`;
      const txt = fin(lo) ? `${nfx(lo, v.digits)}–${nfx(val, v.digits)}` : nfx(val, v.digits);
      return `<g><title>${esc(X[i])}: ${txt} ${esc(v.unit)}</title>${bar}<text x="${cx.toFixed(1)}" y="${(y(val) - 6).toFixed(1)}" text-anchor="middle" class="vl" fill="${c}">${txt}${v.unit === '%' ? '%' : ''}</text><text x="${cx.toFixed(1)}" y="${H - b + 16}" text-anchor="middle" class="ax">${tspans(lab[i], cx.toFixed(1), fs + 3)}</text></g>`;
    }).join('');
    return `<svg class="vp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px">${yAxis(max, l, W - r, y, 4, v.unit)}${body}</svg>`;
  },
  // Thanh ngang có nhãn giá trị.
  hbars(v, W, rows = v.rows) {
    const small = W < 560, fs = small ? 11 : 12, lw = Math.min(small ? 150 : 230, W * .42), rh = small ? 34 : 36, t = 6, H = t + rows.length * rh + 6;
    const max = Math.max(...rows.map(r => r.value)) * 1.18 || 1, x = val => lw + (W - lw - 12) * val / max;
    const body = rows.map((r, i) => {
      const yy = t + i * rh, ls = wrap(r.label, lw - 10, fs), txt = `${nfx(r.value, v.digits)}${v.unit === '%' ? '%' : ' ' + esc(v.unit)}`;
      return `<g><title>${esc(r.label)}: ${txt}${r.tip ? ' · ' + esc(r.tip) : ''}</title><text x="${lw - 8}" y="${yy + rh / 2 + 4 - (ls.length - 1) * (fs + 1) / 2}" text-anchor="end" class="lb">${tspans(ls, lw - 8, fs + 2)}</text><rect x="${lw}" y="${yy + 7}" width="${Math.max(2, x(r.value) - lw).toFixed(1)}" height="${rh - 14}" rx="4" fill="${r.color || '#2938A8'}"/><text x="${(x(r.value) + 6).toFixed(1)}" y="${yy + rh / 2 + 4}" class="vl" fill="${r.color || '#2938A8'}">${txt}</text></g>`;
    }).join('');
    return `<svg class="vp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px">${body}</svg>`;
  },
  // Tuổi tàu niêm yết: tính sẵn ở bản build (P.fleet_ages) từ data/shipping/fleet.json.
  agebands(v, W) {
    const B = P.fleet_ages?.bands || [], pal = ['#59C5C8', '#8997D6', '#2938A8', '#861C52'];
    return CH.hbars(v, W, B.map((b, i) => ({label: b.label, value: b.value, color: pal[i], tip: b.tickers.join(', ')})));
  },
  // Thời hạn ưu đãi: thanh từ ngày bắt đầu tới ngày hết; không có ngày hết thì kéo tới mép phải, có mũi tên. Vạch đỏ = ngày dữ liệu.
  gantt(v, W) {
    const small = W < 560, fs = small ? 11 : 12, l = 8, r = 14, pr = r, /* pr: lề phải; r bị che bởi tham số dòng bên dưới */ rh = small ? 46 : 44, t = 22, H = t + v.rows.length * rh + 8;
    const T = s => Date.parse(s + 'T00:00:00Z'), t0 = T(v.from), t1 = T(v.to), x = s => l + (W - l - r) * (T(s) - t0) / (t1 - t0);
    let g = '';
    for (let yr = +v.from.slice(0, 4); yr <= +v.to.slice(0, 4); yr++) { const xx = x(`${yr}-01-01`); g += `<line x1="${xx}" x2="${xx}" y1="${t - 4}" y2="${H - 4}" class="gl"/><text x="${xx + 3}" y="${t - 8}" class="ax">${yr}</text>`; }
    const now = x(P.as_of);
    const body = v.rows.map((r, i) => {
      const yy = t + i * rh, xs = x(r.start), xe = r.end ? x(r.end) : W - pr, live = !r.end || r.end >= P.as_of, c = r.color;
      const head = r.end ? '' : `<path d="M${xe - 1} ${yy + 22}l-8 -6v12z" fill="${c}"/>`;
      const endTxt = r.end ? `đến ${dmy(r.end)}` : 'không thời hạn';
      const lab = `${r.label} · ${endTxt}`, lx = Math.min(xs, W - pr - tw(lab, fs));
      return `<g><title>${esc(r.label)}: ${dmy(r.start)} → ${r.end ? dmy(r.end) : 'chưa có ngày hết hạn'} · ${esc(r.note || '')}</title><text x="${Math.max(l, lx).toFixed(1)}" y="${yy + 10}" class="lb">${esc(lab)}</text><rect x="${xs.toFixed(1)}" y="${yy + 16}" width="${Math.max(4, xe - xs - (r.end ? 0 : 8)).toFixed(1)}" height="12" rx="4" fill="${c}" opacity="${live ? 1 : .45}"/>${head}</g>`;
    }).join('');
    return `<svg class="vp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px">${g}${body}<line x1="${now}" x2="${now}" y1="${t - 4}" y2="${H - 4}" stroke="#d1583f" stroke-width="2" stroke-dasharray="4 3"><title>${dmy(P.as_of)}</title></line></svg>`;
  },
  // Tiến trình văn bản: mốc cách đều (đọc được cả khi dồn ngày), mốc dự kiến viền rỗng; màn hẹp chuyển thành cột dọc.
  timeline(v, W) {
    const pts = v.points, small = W < 560, fs = small ? 11 : 12;
    if (small) {
      const rh = 46, H = 10 + pts.length * rh;
      return `<svg class="vp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px"><line x1="16" x2="16" y1="14" y2="${H - 22}" class="tl-ax"/>${pts.map((p, i) => { const yy = 14 + i * rh;
        return `<circle cx="16" cy="${yy}" r="6" class="${p.plan ? 'tl-plan' : 'tl-done'}"/><text x="32" y="${yy + 4}" class="vl tl-d">${p.plan ? 'T' + (+p.date.slice(5, 7)) + '/' + p.date.slice(0, 4) : dmy(p.date)} · ${esc(p.label)}</text><text x="32" y="${yy + 21}" class="lb">${esc(p.text)}</text>`; }).join('')}</svg>`;
    }
    const n = pts.length, step = (W - 20) / n, H = 128, ay = 44;
    return `<svg class="vp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px"><line x1="${10 + step / 2}" x2="${W - 10 - step / 2}" y1="${ay}" y2="${ay}" class="tl-ax"/>${pts.map((p, i) => { const cx = 10 + step * (i + .5);
      return `<g><title>${dmy(p.date)} · ${esc(p.label)}: ${esc(p.text)}</title><text x="${cx}" y="${ay - 16}" text-anchor="middle" class="vl tl-d">${p.plan ? 'T' + (+p.date.slice(5, 7)) + '/' + p.date.slice(0, 4) : dmy(p.date)}</text><circle cx="${cx}" cy="${ay}" r="7" class="${p.plan ? 'tl-plan' : 'tl-done'}"/><text x="${cx}" y="${ay + 24}" text-anchor="middle" class="lb tl-l">${esc(p.label)}</text><text x="${cx}" y="${ay + 42}" text-anchor="middle" class="ax">${tspans(wrap(p.text, step - 10, fs), cx, fs + 3)}</text></g>`; }).join('')}</svg>`;
  }
};
// Chú giải dưới chart (chuỗi / vùng / cột đổi màu).
function legend(v) {
  const it = [];
  if (v.type === 'steps' && v.series.length > 1) v.series.forEach(s => it.push([s.color, s.name]));
  (v.bands || []).forEach(b => it.push([b.color, (b.below != null ? 'Phần thiếu dưới ' + v.series[b.below].name.toLowerCase() : 'Phần thiếu giữa hai ngưỡng') + ': ' + b.label, .35]));
  if (v.type === 'bars' && v.highlight_from != null) it.push([v.series[0].color, 'Đang áp dụng'], ['#59C5C8', 'Mức mới, quyết định tại MEPC 83']);
  if (v.type === 'timeline') it.push(['#2938A8', 'Đã diễn ra'], ['', 'Dự kiến']);
  return it.length ? `<div class="vp-legend">${it.map(([c, t, o]) => `<span><i style="${c ? `background:${c}` : 'border:2px solid #2938A8'}${o ? `;opacity:${o}` : ''}"></i>${esc(t)}</span>`).join('')}</div>` : '';
}
const srcLine = (m, idx) => {
  const s = (idx || []).map(i => m.sources[i]).filter(Boolean).map(x => x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a>` : esc(x.label));
  return s.length ? `<div class="vp-src">Nguồn: ${s.join(' · ')}</div>` : '';
};
// Bảng số của chart: chỉ trong phần gập.
function dataTable(v) {
  if (v.type === 'steps' || v.type === 'bars') return `<table class="vp-table"><thead><tr><th></th>${v.series.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${v.x.map((x, i) => `<tr><td>${esc(x)}</td>${v.series.map(s => `<td class="num">${fin(s.low?.[i]) ? nfx(s.low[i], v.digits) + '–' : ''}${nfx(s.values[i], v.digits)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if (v.type === 'hbars') return `<table class="vp-table"><tbody>${v.rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${nfx(r.value, v.digits)}</td></tr>`).join('')}</tbody></table>`;
  if (v.type === 'agebands') return `<table class="vp-table"><thead><tr><th>Tuổi tàu</th><th>Số tàu</th><th>Mã</th></tr></thead><tbody>${(P.fleet_ages?.bands || []).map(b => `<tr><td>${esc(b.label)}</td><td class="num">${b.value}</td><td>${esc(b.tickers.join(', '))}</td></tr>`).join('')}</tbody></table>`;
  if (v.type === 'gantt') return `<table class="vp-table"><thead><tr><th>Ưu đãi</th><th>Từ</th><th>Đến</th><th>Văn bản</th></tr></thead><tbody>${v.rows.map(r => `<tr><td>${esc(r.label)}</td><td>${dmy(r.start)}</td><td>${r.end ? dmy(r.end) : 'không thời hạn'}</td><td>${esc(r.note || '')}</td></tr>`).join('')}</tbody></table>`;
  return '';
}

/* ---------- module ---------- */
const HOSTS = [];
function vizBlock(m, v, key) {
  const box = el('div', 'viz-block vp-viz');
  box.innerHTML = `<div class="chart-title">${esc(v.title)}</div>${v.sub ? `<div class="chart-sub">${esc(v.sub)}</div>` : ''}<div class="vp-host" data-k="${esc(m.id + key)}"></div>${legend(v)}${srcLine(m, v.src)}`;
  const host = box.querySelector('.vp-host');
  HOSTS.push({host, v, w: 0});
  return box;
}
function draw(h) {
  const w = Math.round(h.host.clientWidth);
  if (!w || Math.abs(w - h.w) < 8) return;
  h.w = w;
  try { h.host.innerHTML = CH[h.v.type](h.v, Math.max(280, w)); } catch (e) { console.error('vtb-policy chart', e); }
}
function renderModule(m) {
  const host = document.getElementById('vp-m-' + mid(m.id)); if (!host) return;
  const badge = m.badge ? `<span class="vp-badge ${BADGE[m.badge] || ''}">${esc(m.badge)}</span>` : '';
  host.innerHTML = `<header class="vp-mh"><span class="vp-code">${esc(m.id)}</span><h3 class="vp-title">${esc(m.title)}</h3>${badge}</header><p class="vp-concl">${esc(m.insight)}</p><div class="vp-vis"></div>`;
  const vis = host.querySelector('.vp-vis');
  vis.append(vizBlock(m, m.viz, 'a'));
  if (m.viz2) { vis.classList.add('vp-two'); vis.append(vizBlock(m, m.viz2, 'b')); }
  if (m.milestones) host.insertAdjacentHTML('beforeend', `<div class="vp-tl" aria-label="Mốc chính">${m.milestones.map(([d, t]) => `<div class="vp-tl-i"><b>${esc(d)}</b><span>${esc(t)}</span></div>`).join('')}</div>`);
  const imp = (m.impacts || []).map(i => `<span class="vp-dc d-${i.dir}" title="${esc(DIR[i.dir][1] + ': ' + (i.note || ''))}"><b aria-hidden="true">${DIR[i.dir][0]}</b>${esc(i.seg)}</span>`).join('');
  const chans = (m.channels || []).map(c => `<span class="vp-chan">${esc(c)}</span>`).join('');
  const tks = (m.tickers || []).map(t => `<span class="vp-chip t-${t.k}" title="${esc(KIND[t.k])}">${esc(t.t)}</span>`).join('');
  host.insertAdjacentHTML('beforeend', `<div class="vp-foot"><div class="vp-dirs">${imp}</div><div class="vp-tags">${chans}<span class="vp-sep"></span>${tks}</div></div>
    <details class="research-fold vp-detail"><summary>Giải thích & căn cứ</summary><div class="research-detail">
      <p>${esc(m.explain)}</p>
      <div class="vp-who">${(m.impacts || []).map(i => `<p><b>${DIR[i.dir][0]} ${esc(i.seg)}:</b> ${esc(i.note || DIR[i.dir][1])}</p>`).join('')}</div>
      <dl class="vp-kv">${(m.legal || []).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <div class="tablewrap">${dataTable(m.viz)}${m.viz2 ? dataTable(m.viz2) : ''}</div>
      <p class="vp-chipkey"><span class="vp-chip t-direct">Mã</span> trực tiếp · <span class="vp-chip t-indirect">Mã</span> gián tiếp · <span class="vp-chip t-potential">Mã</span> tiềm năng</p>
      <div class="vp-src vp-src-all">Nguồn: ${m.sources.map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)).join(' · ')} · kiểm ${dmy(P.as_of)}</div>
    </div></details>`);
}

/* ---------- nhóm, mục lục, trạng thái URL ---------- */
const tabbar = root.querySelector('.vp-subnav'), panes = [...root.querySelectorAll('.vp-tabpane')];
let cur = null;
function setParam(g, m) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (m) u.searchParams.set('m', m); else u.searchParams.delete('m'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
function refresh() { HOSTS.forEach(draw); }
function showGroup(id, o = {}) {
  const i = panes.findIndex(p => p.dataset.pane === id); if (i < 0) return;
  cur = id;
  panes.forEach((p, k) => { p.hidden = k !== i; });
  [...tabbar.children].forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('vp-tab', id);
  if (!o.silent) setParam(id, o.mod);
  requestAnimationFrame(refresh);
  if (o.mod) setTimeout(() => { const t = document.getElementById('vp-m-' + mid(o.mod)); if (t && t.offsetParent) t.scrollIntoView({block: 'start', behavior: o.smooth ? 'smooth' : 'auto'}); }, o.delay ?? 60);
}
function buildNav() {
  tabbar.setAttribute('role', 'tablist'); tabbar.setAttribute('aria-label', 'Nhóm chính sách');
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}<small>${esc(g.stage || '')}</small>`); b.type = 'button'; b.dataset.go = g.id; b.setAttribute('role', 'tab'); b.id = 'vp-tabbtn-' + g.id;
    const pane = panes.find(p => p.dataset.pane === g.id); if (pane) { b.setAttribute('aria-controls', pane.id); pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); }
    b.addEventListener('click', () => showGroup(g.id));
    tabbar.append(b);
    const toc = pane?.querySelector('.vp-toc'); if (!toc) return;
    toc.innerHTML = `<ol>${g.modules.map(id => `<li><a href="#vp-m-${mid(id)}" data-mod="${id}"><span>${id}</span>${esc(MODS[id]?.short || '')}</a></li>`).join('')}</ol>`;
    toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); e.stopPropagation(); document.getElementById('vp-m-' + mid(a.dataset.mod))?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
  });
  tabbar.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...tabbar.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const nx = bs[(i + d + bs.length) % bs.length]; nx.click(); nx.focus(); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod, toc = e.target.closest('.vp-tabpane')?.querySelector('.vp-toc'); toc?.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.vp-module[data-mod]').forEach(x => io.observe(x));
  }
}

/* ---------- chạy ---------- */
(P.modules || []).forEach(m => { try { renderModule(m); } catch (e) { console.error('vtb-policy', m.id, e); } });
buildNav();
// Vẽ khi khối có bề rộng (sub-tab đang ẩn thì chờ tới lúc mở) và vẽ lại khi đổi cỡ màn hình.
if ('ResizeObserver' in window) { const ro = new ResizeObserver(es => es.forEach(e => { const h = HOSTS.find(x => x.host === e.target); if (h) draw(h); })); HOSTS.forEach(h => ro.observe(h.host)); }
else window.addEventListener('resize', refresh);
const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? groupOf(qm)?.id : store.get('vp-tab');
showGroup(GROUPS.some(g => g.id === start) ? start : GROUPS[0]?.id, {silent: true});
// Mở theo khóa: nhóm (carbon|trade|vn), mã module (2.1) hoặc khóa link cũ (ustr, ets…). Gọi từ app/ship-frame.js.
window.VtbPolicy = {
  open(k) {
    if (!k) { refresh(); return; }
    const m = MODS[k] ? k : (P.aliases || {})[k], g = GROUPS.find(x => x.id === k) || (m && groupOf(m));
    if (!g) { refresh(); return; }
    const target = (MODS[k] || (P.aliases || {})[k]) && k !== 'docs' ? m : null;
    showGroup(g.id, {mod: target, delay: 450});
  },
  current: () => cur
};
// Link sâu ?m=2.1 khi trang mở thẳng vào sub-tab Chính sách: cuộn sau khi khung ngành đã dựng.
if (qm && MODS[qm]) addEventListener('ship:frame', () => setTimeout(() => { const t = document.getElementById('vp-m-' + mid(qm)); if (t && t.offsetParent) t.scrollIntoView({block: 'start'}); }, 500), {once: true});
})();
