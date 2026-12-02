/* Chính sách ngành KCN (Bức tranh ngành › 06 Chính sách) theo khuôn tab Chính sách ngành Điện, 03/12/2026.
   3 nhóm theo chỗ chính sách đánh vào chuỗi giá trị KCN (Đất & phê duyệt → Thuế & thương mại với khách thuê FDI → Tiền thuê đất & ghi nhận doanh thu), 7 module.
   Mỗi module: số + câu hỏi · một dòng nhận định có số · chart SVG (vẽ theo bề rộng thật) · chip hướng tác động, kênh tài chính, mã niêm yết
   · phần gập "Giải thích & căn cứ" (chữ, bảng số). Dữ liệu: window.KCN_POLICY (data/kcn-policy.js ← scripts/build_kcn_policy.py ← data/kcn/policy.json).
   Gắn vào trang qua window.KcnPolicy.build(host) — kcn-workspace.js gọi khi mở sub-tab "Chính sách". Nhóm/module đang mở lưu ở ?policy=&m=. */
(() => {
'use strict';
const P = window.KCN_POLICY;
if (!P) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nfx = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: d}) : '—';
const dmy = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : (s || '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } }};
const MODS = Object.fromEntries(P.modules.map(m => [m.id, m]));
const GROUPS = P.groups;
const groupOf = id => GROUPS.find(g => g.modules.includes(id));
const mid = id => id.replace('.', '-');
const KIND = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
const DIR = {up: ['▲', 'Có lợi'], down: ['▼', 'Bất lợi'], flat: ['←', 'Trung tính']};
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#59C5C8', tealInk: '#1f7f83', purple: '#861C52', gray: '#9AA3BD', red: '#d1583f', amber: '#c98a00'};
const T = s => Date.parse(s + 'T00:00:00Z');
const tw = (s, fs) => String(s).length * fs * 0.56;
function wrap(s, max, fs) {
  const words = String(s).split(' '), lines = []; let cur = '';
  words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (tw(t, fs) > max && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur); return lines;
}
const tspans = (lines, x, lh) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');
const svg = (W, H, v, body, fs) => `<svg class="kp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(v.title)}" style="--fs:${fs}px">${body}</svg>`;
const grid = (x0, x1, y, vals) => vals.map(v => `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${x0 - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${nfx(v, 0)}</text>`).join('');
const AS_OF = P.as_of;

/* ---------- chart ---------- */
const CH = {
  // Quyết định chủ trương → mốc triển khai gần nhất, mỗi dòng một dự án, nhóm theo cấp duyệt.
  approval(v, W) {
    const small = W < 560, fs = small ? 11 : 12, lw = small ? 126 : 214, r = small ? 62 : 92, rh = small ? 30 : 27, hh = 22;
    const rows = v.rows, groups = [['ttg', 'Thủ tướng duyệt chủ trương'], ['ubnd', 'UBND tỉnh, thành phố duyệt (từ 15/01/2025)']];
    const t0 = T(v.from), t1 = T(v.to), x = s => lw + (W - lw - r) * (T(s) - t0) / (t1 - t0);
    let y = 20, axis = '';
    const nowX = x(AS_OF);
    const parts = groups.map(([k, name]) => {
      const rs = rows.filter(q => q.issuer === k).sort((a, b) => a.decision.localeCompare(b.decision));
      let g = `<text x="4" y="${y + 14}" class="gh">${esc(name)}</text>`; y += hh;
      rs.forEach(q => {
        const cy = y + rh / 2, xd = x(q.decision), xe = q.end ? x(q.end) : nowX, col = k === 'ttg' ? C.navy : C.tealInk;
        const lab = wrap(q.label, lw - 10, fs);
        const lt = lab.length > 1 ? `<text x="${lw - 8}" y="${cy - 2}" text-anchor="end" class="lb">${tspans(lab.slice(0, 2), lw - 8, fs + 1)}</text>` : `<text x="${lw - 8}" y="${cy + 4}" text-anchor="end" class="lb">${esc(q.label)}</text>`;
        let mk, txt;
        if (q.kind === 'start') { mk = `<circle cx="${xe}" cy="${cy}" r="5.5" fill="${C.tealInk}"/>`; txt = `${nfx(q.months)} tháng`; }
        else if (q.kind === 'gpmb') { mk = `<rect x="${xe - 5}" y="${cy - 5}" width="10" height="10" transform="rotate(45 ${xe} ${cy})" fill="#fff" stroke="${C.amber}" stroke-width="2"/>`; txt = 'đang GPMB'; }
        else { mk = `<path d="M${xe - 4} ${cy - 4}l8 8m0 -8l-8 8" stroke="${C.gray}" stroke-width="2"/>`; txt = small ? 'chờ' : 'chưa khởi công'; }
        const dash = q.kind === 'wait' ? ' stroke-dasharray="4 3"' : '';
        g += `<g><title>${esc(q.label)} · ${esc(q.no)} (${dmy(q.decision)}) → ${esc(q.mark)}${q.end ? ' (' + dmy(q.end) + ')' : ''}${q.months != null ? ' · ' + nfx(q.months) + ' tháng' : ''}</title>${lt}<line x1="${xd}" x2="${xe}" y1="${cy}" y2="${cy}" stroke="${col}" stroke-width="3" stroke-linecap="round"${dash} opacity=".8"/><circle cx="${xd}" cy="${cy}" r="4" fill="${col}"/>${mk}<text x="${xe + 9}" y="${cy + 4}" class="vl" fill="${q.kind === 'start' ? C.tealInk : q.kind === 'gpmb' ? C.amber : C.gray}">${txt}</text></g>`;
        y += rh;
      });
      y += 6; return g;
    });
    const H = y + 24;
    for (let yr = 2021; yr <= 2026; yr++) { const xx = x(`${yr}-01-01`); axis += `<line x1="${xx}" x2="${xx}" y1="14" y2="${y - 4}" class="gl"/><text x="${xx + 3}" y="${H - 6}" class="ax">${yr}</text>`; }
    axis += `<line x1="${nowX}" x2="${nowX}" y1="14" y2="${y - 4}" stroke="${C.red}" stroke-width="1.5" stroke-dasharray="4 3"><title>${dmy(AS_OF)}</title></line>`;
    return svg(W, H, v, axis + parts.join(''), fs);
  },
  // Đường theo quý + vạch ngưỡng.
  occupancy(v, W) {
    const small = W < 560, fs = small ? 11 : 12, l = small ? 34 : 42, r = small ? 56 : 92, t = 14, b = 30, H = small ? 250 : 290;
    const all = v.series.flatMap(s => s.values).filter(fin), lo = Math.floor((Math.min(...all, v.threshold) - 4) / 5) * 5, hi = Math.ceil((Math.max(...all) + 2) / 5) * 5;
    const y = val => t + (H - t - b) * (1 - (val - lo) / (hi - lo)), n = v.x.length, xs = i => l + (W - l - r) * (n === 1 ? .5 : i / (n - 1));
    const ticks = []; for (let q = lo; q <= hi; q += 5) ticks.push(q);
    const cols = [C.blue, C.teal, C.purple, C.gray];
    let g = grid(l, W - r, y, ticks) + `<line x1="${l}" x2="${W - r}" y1="${y(v.threshold)}" y2="${y(v.threshold)}" stroke="${C.red}" stroke-width="1.8" stroke-dasharray="6 4"/><text x="${l + 4}" y="${y(v.threshold) - 6}" class="vl" fill="${C.red}">Ngưỡng ${v.threshold}%</text>`;
    v.series.forEach((s, si) => {
      const pts = s.values.map((val, i) => fin(val) ? [xs(i), y(val), val, i] : null).filter(Boolean);
      g += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')}" fill="none" stroke="${cols[si]}" stroke-width="2.5"/>`;
      g += pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${cols[si]}"><title>${esc(s.name)} · ${esc(v.x[p[3]])}: ${nfx(p[2])}%</title></circle>`).join('');
      const last = pts[pts.length - 1]; if (last) g += `<text x="${last[0] + 8}" y="${last[1] + 4}" class="vl" fill="${cols[si]}">${nfx(last[2])}%</text>`;
    });
    g += v.x.map((q, i) => `<text x="${xs(i)}" y="${H - b + 18}" text-anchor="middle" class="ax">${esc(q)}</text>`).join('');
    return svg(W, H, v, g, fs);
  },
  // Thuế bổ sung theo nước: phần đang áp, phần đề xuất tối đa, vạch mức nếu ký thỏa thuận.
  tariffs(v, W) {
    const small = W < 560, fs = small ? 11 : 12, lw = small ? 86 : 104, rh = small ? 34 : 36, t = 6, rs = [...v.countries].sort((a, b) => b.max - a.max || b.now - a.now);
    const H = t + rs.length * rh + 6, max = 40, x = val => lw + (W - lw - (small ? 96 : 110)) * val / max;
    const body = rs.map((c, i) => {
      const yy = t + i * rh, vnr = c.c === 'Việt Nam', col = vnr ? C.purple : C.blue;
      return `<g><title>${esc(c.c)}: đang áp ${nfx(c.now)}%, đề xuất tối đa ${nfx(c.max)}%${fin(c.deal) ? ', nếu ký thỏa thuận ' + nfx(c.deal) + '%' : ''}</title><text x="${lw - 8}" y="${yy + rh / 2 + 4}" text-anchor="end" class="lb"${vnr ? ' font-weight="700"' : ''}>${esc(c.c)}</text><rect x="${lw}" y="${yy + 8}" width="${(x(c.max) - lw).toFixed(1)}" height="${rh - 16}" rx="4" fill="${col}" opacity=".22"/><rect x="${lw}" y="${yy + 8}" width="${(x(c.now) - lw).toFixed(1)}" height="${rh - 16}" rx="4" fill="${col}"/>${fin(c.deal) ? `<line x1="${x(c.deal)}" x2="${x(c.deal)}" y1="${yy + 4}" y2="${yy + rh - 4}" stroke="${C.amber}" stroke-width="2.5"/>` : ''}<text x="${x(c.max) + 6}" y="${yy + rh / 2 + 4}" class="vl" fill="${col}">${nfx(c.now)} → ${nfx(c.max)}%</text></g>`;
    }).join('');
    return svg(W, H, v, body, fs);
  },
  // Thuế bổ sung với hàng Việt Nam qua các mốc (bậc thang theo thời gian) + đề xuất nét đứt.
  tariff_steps(v, W) {
    const small = W < 560, fs = small ? 11 : 12, l = small ? 32 : 40, r = 16, t = 26, b = 44, H = small ? 250 : 290;
    const t0 = T('2025-01-01'), t1 = T(v.to), max = 40, y = val => t + (H - t - b) * (1 - val / max), x = s => l + (W - l - r) * (T(s) - t0) / (t1 - t0);
    const S = v.steps, p = v.proposed;
    let g = grid(l, W - r, y, [0, 10, 20, 30, 40]);
    ['2025-01-01', '2025-07-01', '2026-01-01', '2026-07-01', '2027-01-01'].forEach(d => { g += `<text x="${x(d)}" y="${H - b + 16}" text-anchor="${d === '2025-01-01' ? 'start' : 'middle'}" class="ax">${d.slice(5, 7) === '01' ? 'T1/' : 'T7/'}${d.slice(0, 4)}</text>`; });
    const segs = S.map((s, i) => [s.from, S[i + 1] ? S[i + 1].from : p.from, s]);
    g += `<path d="${segs.map((s, i) => `${i ? 'L' : 'M'}${x(s[0]).toFixed(1)} ${y(s[2].rate).toFixed(1)}H${x(s[1]).toFixed(1)}`).join('')}" fill="none" stroke="${C.blue}" stroke-width="2.8"/>`;
    segs.forEach(([a, , s], i) => {
      const cx = x(a), cy = y(s.rate), lab = nfx(s.rate) + '%';
      g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" fill="${C.blue}"><title>${dmy(a)} · ${esc(s.label)}: ${lab}</title></circle><text x="${(cx + (i ? 14 : 12)).toFixed(1)}" y="${(cy + (i && s.rate < S[i - 1].rate ? 18 : -9)).toFixed(1)}" text-anchor="middle" class="vl" fill="${C.blue}">${lab}</text>`;
    });
    const xp = x(p.from), xe = x(v.to), last = S[S.length - 1].rate;
    g += `<path d="M${xp} ${y(last)}V${y(p.max)}H${xe}" fill="none" stroke="${C.purple}" stroke-width="2.5" stroke-dasharray="6 4"><title>Đề xuất 25/11/2026: tối đa ${p.max}%</title></path>`;
    g += `<path d="M${xp} ${y(last)}V${y(p.deal)}H${xe}" fill="none" stroke="${C.amber}" stroke-width="2.5" stroke-dasharray="3 4"><title>Nếu ký Hiệp định Thương mại đối ứng: ${p.deal}%</title></path>`;
    g += `<text x="${xp - 8}" y="${y(p.max) + 4}" text-anchor="end" class="vl" fill="${C.purple}">đề xuất tối đa ${p.max}%</text><text x="${xp - 8}" y="${y(p.deal) - 7}" text-anchor="end" class="vl" fill="${C.amber}">nếu ký thỏa thuận ${p.deal}%</text>`;
    return svg(W, H, v, g, fs);
  },
  // Thuế TNDN theo giai đoạn ưu đãi: phần nộp theo ưu đãi + phần nộp bổ sung tới sàn 15%.
  gmt(v, W) {
    const small = W < 560, fs = small ? 11 : 12, l = small ? 34 : 44, r = 12, t = 20, b = small ? 56 : 44, H = small ? 270 : 300, n = v.phases.length;
    const max = 25, y = val => t + (H - t - b) * (1 - val / max), step = (W - l - r) / n, bw = Math.min(88, step * .56);
    let g = grid(l, W - r, y, [0, 5, 10, 15, 20, 25]);
    v.phases.forEach((p, i) => {
      const cx = l + step * (i + .5), x0 = cx - bw / 2, add = Math.max(0, v.floor - p.rate), lab = wrap(p.label, step - 6, fs);
      g += `<g><title>${esc(p.label)}: theo ưu đãi ${nfx(p.rate)}%${add ? ', nộp bổ sung ' + nfx(add) + ' điểm % tới sàn ' + v.floor + '%' : ''}</title>`;
      if (p.rate) g += `<rect x="${x0}" y="${y(p.rate)}" width="${bw}" height="${y(0) - y(p.rate)}" rx="3" fill="${C.teal}"/><text x="${cx}" y="${y(p.rate / 2) + 4}" text-anchor="middle" class="vl" fill="#0d3d40">${nfx(p.rate)}%</text>`;
      if (add) g += `<rect x="${x0}" y="${y(p.rate + add)}" width="${bw}" height="${y(p.rate) - y(p.rate + add)}" rx="3" fill="${C.amber}" opacity=".85"/><text x="${cx}" y="${y(p.rate + add / 2) + 4}" text-anchor="middle" class="vl" fill="#4a3300">+${nfx(add)}</text>`;
      g += `<text x="${cx}" y="${H - b + 16}" text-anchor="middle" class="ax">${tspans(lab, cx, fs + 3)}</text></g>`;
    });
    g += `<line x1="${l}" x2="${W - r}" y1="${y(v.floor)}" y2="${y(v.floor)}" stroke="${C.red}" stroke-width="1.8" stroke-dasharray="6 4"/><text x="${W - r - 2}" y="${y(v.floor) - 5}" text-anchor="end" class="vl" fill="${C.red}">Sàn ${v.floor}%</text>`;
    return svg(W, H, v, g, fs);
  },
  // Thuế suất TNDN theo năm có thu nhập chịu thuế, 3 trường hợp.
  cit(v, W) {
    const small = W < 560, fs = small ? 11 : 12, l = small ? 34 : 44, r = 14, t = 16, b = 30, H = small ? 240 : 280, n = v.years;
    const y = val => t + (H - t - b) * (1 - val / 25), step = (W - l - r) / n, xs = i => l + step * i, cols = [C.purple, C.navy, C.teal], dash = ['', '', ' stroke-dasharray="7 4"'];
    let g = grid(l, W - r, y, [0, 5, 10, 15, 20, 25]);
    for (let i = 0; i < n; i++) if (!small || i % 3 === 0 || i === n - 1) g += `<text x="${(xs(i) + step / 2).toFixed(1)}" y="${H - b + 18}" text-anchor="middle" class="ax">${i + 1}</text>`;
    [2, 0, 1].forEach(si => {
      const s = v.rows[si], pth = s.rates.map((val, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)} ${y(val).toFixed(1)}H${xs(i + 1).toFixed(1)}`).join('');
      g += `<path d="${pth}" fill="none" stroke="${cols[si]}" stroke-width="2.6"${dash[si]} stroke-linejoin="round"/>`;
      g += s.rates.map((val, i) => `<circle cx="${(xs(i) + step / 2).toFixed(1)}" cy="${y(val).toFixed(1)}" r="2.6" fill="${cols[si]}"><title>${esc(s.label)} · năm ${i + 1}: ${nfx(val)}%</title></circle>`).join('');
    });
    return svg(W, H, v, g, fs);
  },
  // Doanh thu chưa thực hiện theo doanh nghiệp, màu theo cách ghi nhận tiền thuê đất.
  unearned(v, W) {
    const small = W < 560, fs = small ? 11 : 12, lw = small ? 46 : 58, rh = 30, t = 4, rs = v.rows, H = t + rs.length * rh + 4, max = Math.max(...rs.map(q => q.value)) * 1.18;
    const col = {one_off: C.purple, straight_line: C.blue, mixed: C.teal}, x = val => lw + (W - lw - 84) * val / max;
    const body = rs.map((q, i) => { const yy = t + i * rh;
      return `<g><title>${q.t} · ${esc(q.method)}: ${nfx(q.value, 0)} tỷ đồng</title><text x="${lw - 8}" y="${yy + rh / 2 + 4}" text-anchor="end" class="lb" font-weight="700">${q.t}</text><rect x="${lw}" y="${yy + 6}" width="${Math.max(2, x(q.value) - lw).toFixed(1)}" height="${rh - 12}" rx="4" fill="${col[q.m]}"/><text x="${x(q.value) + 6}" y="${yy + rh / 2 + 4}" class="vl" fill="${col[q.m]}">${nfx(q.value, 0)}</text></g>`; }).join('');
    return svg(W, H, v, body, fs);
  },
  // Mốc hiệu lực: cách đều, mốc sắp tới viền rỗng, dải vàng = chuyển tiếp giá đất; màn hẹp thành cột dọc.
  timeline(v, W) {
    const ev = v.events, small = W < 560, fs = small ? 11 : 12, tr = v.transition;
    const lab = e => dmy(e.date);
    if (small) {
      const rh = 46, H = 12 + ev.length * rh;
      return svg(W, H, v, `<line x1="16" x2="16" y1="14" y2="${H - 30}" class="tl-ax"/>${ev.map((e, i) => { const yy = 14 + i * rh, ls = wrap(e.label, W - 44, fs);
        return `<circle cx="16" cy="${yy}" r="6" class="${e.plan ? 'tl-plan' : 'tl-done'}"/><text x="32" y="${yy + 4}" class="vl tl-d">${lab(e)}</text><text x="32" y="${yy + 19}" class="lb">${tspans(ls.slice(0, 2), 32, fs + 1)}</text>`; }).join('')}`, fs);
    }
    const n = ev.length, step = (W - 20) / n, ay = 40, ls = ev.map(e => wrap(e.label, step - 12, fs)), H = ay + 40 + Math.max(...ls.map(a => a.length)) * (fs + 3);
    const cx = i => 10 + step * (i + .5), a = ev.findIndex(e => e.date === tr.from), b = ev.findIndex(e => e.date > tr.to);
    let g = `<line x1="${cx(0)}" x2="${cx(n - 1)}" y1="${ay}" y2="${ay}" class="tl-ax"/>`;
    if (a >= 0 && b > a) g += `<rect x="${cx(a)}" y="${ay - 6}" width="${cx(b) - cx(a)}" height="12" rx="6" fill="#FFD45D" opacity=".75"><title>${esc(tr.label)}: ${dmy(tr.from)} – ${dmy(tr.to)}</title></rect>`;
    g += ev.map((e, i) => `<g><title>${dmy(e.date)} · ${esc(e.label)}</title><text x="${cx(i)}" y="${ay - 16}" text-anchor="middle" class="vl tl-d">${lab(e)}</text><circle cx="${cx(i)}" cy="${ay}" r="7" class="${e.plan ? 'tl-plan' : 'tl-done'}"/><text x="${cx(i)}" y="${ay + 26}" text-anchor="middle" class="lb">${tspans(ls[i], cx(i), fs + 3)}</text></g>`).join('');
    return svg(W, H, v, g, fs);
  }
};
// Chú giải: [màu, nhãn, kiểu] — kiểu: rỗng = ô đặc, o = vòng rỗng, d = nét đứt, l = nhạt, b = vạch đứng.
function legend(v) {
  const cols = [C.blue, C.teal, C.purple, C.gray];
  const it = {
    approval: [[C.navy, 'Thủ tướng duyệt'], [C.tealInk, 'UBND tỉnh, thành phố duyệt'], [C.tealInk, 'Đã khởi công (số tháng từ ngày quyết định)'], [C.amber, 'Đang GPMB', 'o']],
    occupancy: v.series ? v.series.map((s, i) => [cols[i], s.name]) : [],
    tariffs: [[C.blue, 'Đang áp'], [C.blue, 'Đề xuất 25/11/2026, mức tối đa', 'l'], [C.amber, 'Mức nếu ký thỏa thuận', 'b']],
    tariff_steps: [[C.blue, 'Đã áp dụng'], [C.purple, 'Đề xuất, chưa hiệu lực', 'd'], [C.amber, 'Nếu ký thỏa thuận', 'd']],
    gmt: [[C.teal, 'Nộp theo ưu đãi'], [C.amber, 'Nộp bổ sung tới sàn 15%']],
    cit: [[C.purple, 'KCN, dự án cấp trước 01/10/2025'], [C.navy, 'KCN, dự án cấp từ 01/10/2025'], [C.teal, 'KKT, khu công nghệ cao', 'd']],
    unearned: [[C.blue, 'Phân bổ đều'], [C.purple, 'Ghi nhận một lần'], [C.teal, 'Hỗn hợp']],
    timeline: [[C.blue, 'Đã diễn ra'], [C.blue, 'Sắp tới', 'o'], ['#FFD45D', 'Chuyển tiếp giá đất']]
  }[v.type] || [];
  const css = (c, k) => k === 'o' ? `border:2px solid ${c};background:#fff` : k === 'd' ? `height:0;border-top:3px dashed ${c};border-radius:0` : k === 'l' ? `background:${c};opacity:.25` : k === 'b' ? `width:3px;background:${c}` : `background:${c}`;
  return it.length ? `<div class="kp-legend">${it.map(([c, t, k]) => `<span><i style="${css(c, k)}"></i>${esc(t)}</span>`).join('')}</div>` : '';
}
// Bảng số của chart: chỉ trong phần gập.
function table(v) {
  let head = [], rows = [];
  if (v.type === 'approval') { head = ['Dự án', 'Cấp duyệt', 'Quyết định', 'Ngày', 'Mốc gần nhất', 'Ngày mốc', 'Tháng']; rows = v.rows.map(r => [r.label, r.issuer === 'ttg' ? 'Thủ tướng' : 'UBND tỉnh', r.no, dmy(r.decision), r.mark, dmy(r.end), nfx(r.months)]); }
  else if (v.type === 'occupancy') { head = ['Lấp đầy, %', ...v.x]; rows = v.series.map(s => [s.name, ...s.values.map(x => nfx(x))]); }
  else if (v.type === 'tariffs') { head = ['Nước', 'Đang áp, %', 'Đề xuất tối đa, %', 'Nếu ký thỏa thuận, %']; rows = v.countries.map(c => [c.c, nfx(c.now), nfx(c.max), nfx(c.deal)]); }
  else if (v.type === 'tariff_steps') { head = ['Từ ngày', 'Mức, %', 'Mốc']; rows = [...v.steps.map(s => [dmy(s.from), nfx(s.rate), s.label]), [dmy(v.proposed.from), `tối đa ${v.proposed.max}; ${v.proposed.deal} nếu ký`, 'Đề xuất Mục 301 về dư thừa công suất']]; }
  else if (v.type === 'gmt') { head = ['Giai đoạn', 'Theo ưu đãi, %', 'Nộp bổ sung, điểm %']; rows = v.phases.map(p => [p.label, nfx(p.rate), nfx(Math.max(0, v.floor - p.rate))]); }
  else if (v.type === 'cit') { head = ['Năm', ...v.rows.map(r => r.label)]; rows = Array.from({length: v.years}, (_, i) => [String(i + 1), ...v.rows.map(r => nfx(r.rates[i]))]); }
  else if (v.type === 'unearned') { head = ['Mã', 'Tỷ đồng', 'Ghi nhận tiền thuê đất']; rows = v.rows.map(r => [r.t, nfx(r.value, 0), r.method]); }
  else if (v.type === 'timeline') { head = ['Ngày', 'Mốc']; rows = v.events.map(e => [dmy(e.date), e.label]); }
  return `<div class="tablewrap"><table class="kp-table"><caption>${esc(v.title)}</caption><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i && /^[\d.,—]+$/.test(c) ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- module ---------- */
const HOSTS = [];
function vizBlock(m, v, k) {
  const box = el('div', 'viz-block kp-viz');
  box.innerHTML = `<div class="chart-title">${esc(v.title)}</div><div class="chart-sub">${esc(v.unit)}</div><div class="kp-host" data-k="${esc(m.id + k)}"></div>${legend(v)}<div class="kp-src">Nguồn: ${esc(m.source)}</div>`;
  HOSTS.push({host: box.querySelector('.kp-host'), v, w: 0});
  return box;
}
function draw(h) {
  const w = Math.round(h.host.clientWidth);
  if (!w || Math.abs(w - h.w) < 8) return;
  h.w = w;
  try { h.host.innerHTML = CH[h.v.type](h.v, Math.max(280, w)); } catch (e) { console.error('kcn-policy chart', e); }
}
function renderModule(m, host) {
  const badges = m.badges.map(b => `<span class="kp-badge ${b === 'Dự thảo' ? 'b-draft' : 'b-soon'}">${esc(b)}</span>`).join('');
  host.innerHTML = `<header class="kp-mh"><span class="kp-code">${esc(m.id)}</span><h3 class="kp-title">${esc(m.title)}</h3>${badges}</header><p class="kp-concl">${esc(m.insight)}</p><div class="kp-vis${m.viz.length > 1 ? ' kp-two' : ''}"></div>`;
  const vis = host.querySelector('.kp-vis');
  m.viz.forEach((v, i) => vis.append(vizBlock(m, v, i ? 'b' : 'a')));
  const imp = m.impacts.map(i => `<span class="kp-dc d-${i.dir}" title="${esc(DIR[i.dir][1] + ': ' + (i.note || ''))}"><b aria-hidden="true">${DIR[i.dir][0]}</b>${esc(i.label)}</span>`).join('');
  const chans = m.channels.map(c => `<span class="kp-chan">${esc(c)}</span>`).join('');
  const tks = m.tickers.map(t => `<span class="kp-chip t-${t.k}" title="${esc(KIND[t.k] + (t.n ? ': ' + t.n : ''))}">${esc(t.t)}</span>`).join('');
  host.insertAdjacentHTML('beforeend', `<div class="kp-foot"><div class="kp-dirs">${imp}</div><div class="kp-tags">${chans}<span class="kp-sep"></span>${tks}</div></div>
    <details class="research-fold kp-detail"><summary>Giải thích & căn cứ</summary><div class="research-detail">
      <p>${esc(m.explain)}</p>
      <div class="kp-who">${m.impacts.map(i => `<p><b>${DIR[i.dir][0]} ${esc(i.label)}:</b> ${esc(i.note || DIR[i.dir][1])}</p>`).join('')}</div>
      <dl class="kp-kv">${m.basis.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${m.viz.map(table).join('')}
      <p class="kp-chipkey"><span class="kp-chip t-direct">Mã</span> trực tiếp · <span class="kp-chip t-indirect">Mã</span> gián tiếp · <span class="kp-chip t-potential">Mã</span> tiềm năng</p>
      <div class="kp-src">Nguồn: ${esc(m.source)} · cập nhật ${dmy(P.as_of)}</div>
    </div></details>`);
}

/* ---------- khung: nhóm, mục lục, trạng thái URL ---------- */
let root = null, tabbar = null, panes = [], cur = null;
function setParam(g, m) {
  try { const u = new URL(location.href); u.searchParams.set('policy', g); if (m) u.searchParams.set('m', m); else u.searchParams.delete('m'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* file:// */ }
}
const refresh = () => HOSTS.forEach(draw);
function showGroup(id, o = {}) {
  const i = panes.findIndex(p => p.dataset.pane === id); if (i < 0) return;
  cur = id;
  panes.forEach((p, k) => { p.hidden = k !== i; });
  [...tabbar.children].forEach(b => { const on = b.dataset.go === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  store.set('kp-tab', id);
  if (!o.silent) setParam(id, o.mod);
  requestAnimationFrame(refresh);
  if (o.mod) setTimeout(() => { const t = document.getElementById('kp-m-' + mid(o.mod)); if (t && t.offsetParent) t.scrollIntoView({block: 'start'}); }, o.delay ?? 60);
}
function skeleton() {
  root = el('div', 'kp');
  root.id = 'kcn-policy';
  root.setAttribute('data-no-fold', '');
  tabbar = el('nav', 'kp-subnav');
  tabbar.setAttribute('role', 'tablist'); tabbar.setAttribute('aria-label', 'Nhóm chính sách');
  root.append(tabbar);
  GROUPS.forEach(g => {
    const b = el('button', '', `${g.n}. ${esc(g.label)}<small>${esc(g.chain)}</small>`);
    b.type = 'button'; b.dataset.go = g.id; b.setAttribute('role', 'tab');
    b.addEventListener('click', () => showGroup(g.id));
    tabbar.append(b);
    const pane = el('div', 'kp-tabpane'); pane.dataset.pane = g.id; pane.id = 'kp-pane-' + g.id; pane.hidden = true;
    const toc = el('aside', 'kp-toc', `<ol>${g.modules.map(id => `<li><a href="#kp-m-${mid(id)}" data-mod="${id}"><span>${id}</span>${esc(MODS[id].short)}</a></li>`).join('')}</ol>`);
    toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); document.getElementById('kp-m-' + mid(a.dataset.mod))?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(g.id, a.dataset.mod); });
    const mods = el('div', 'kp-mods');
    g.modules.forEach(id => {
      const m = MODS[id], s = el('section', 'kp-module'); s.id = 'kp-m-' + mid(id); s.dataset.mod = id;
      s.dataset.blockId = m.block; s.dataset.updateKind = 'event'; s.dataset.cadence = 'event'; s.dataset.refreshStatus = 'snapshot';
      mods.append(s); try { renderModule(m, s); } catch (e) { console.error('kcn-policy', id, e); }
    });
    pane.append(toc, mods); root.append(pane); panes.push(pane);
  });
  tabbar.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; const bs = [...tabbar.children], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const nx = bs[(i + d + bs.length) % bs.length]; nx.click(); nx.focus(); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.kp-tabpane')?.querySelectorAll('.kp-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.kp-module').forEach(x => io.observe(x));
  }
  return root;
}
function build(host) {
  if (!host || host.querySelector('.kp')) return;
  host.append(skeleton());
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(es => es.forEach(e => { const h = HOSTS.find(x => x.host === e.target); if (h) draw(h); })); HOSTS.forEach(h => ro.observe(h.host)); }
  else window.addEventListener('resize', refresh);
  const q = new URLSearchParams(location.search), qg = q.get('policy'), qm = q.get('m');
  const start = GROUPS.some(g => g.id === qg) ? qg : qm && MODS[qm] ? groupOf(qm).id : store.get('kp-tab');
  showGroup(GROUPS.some(g => g.id === start) ? start : GROUPS[0].id, {silent: true, mod: qm && MODS[qm] ? qm : null, delay: 700});
  setTimeout(refresh, 300);
}
window.KcnPolicy = {
  build,
  open(k) { const m = MODS[k] ? k : null, g = GROUPS.find(x => x.id === k) || (m && groupOf(m)); if (g && root) showGroup(g.id, {mod: m, delay: 300}); else refresh(); },
  current: () => cur
};
})();
