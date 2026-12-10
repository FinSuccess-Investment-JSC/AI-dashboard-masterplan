/* Sector Intelligence · động cơ chart SVG thuần (10/12/2026).
   Mỗi hàm vẽ trả {svg, H, W, cells, i0, i1, tip, legend, csv}; lớp SI.Chart lo tooltip, crosshair đồng bộ, kéo chọn vùng để zoom, legend, CSV, PNG, toàn màn hình. */
(() => {
  'use strict';
  const SI = window.SI, {esc, isNum, nf} = SI;
  const NS = 'http://www.w3.org/2000/svg';
  const INK = 'var(--si-ink)', MUTE = 'var(--si-mute)', GRID = 'var(--si-grid)';
  const FONT = 'Inter,Arial,sans-serif';
  const T = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.s || 11}" font-weight="${o.w || 500}" fill="${o.c || MUTE}" text-anchor="${o.a || 'middle'}"${o.rot ? ` transform="rotate(${o.rot} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}${o.extra || ''}>${esc(s)}</text>`;

  function nice(lo, hi, n = 5) {
    if (!(hi > lo)) { const d = Math.abs(lo) * .1 || 1; lo -= d; hi += d; }
    const step0 = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), f = step0 / mag;
    const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step, t = [];
    for (let v = a; v <= b + step / 2; v += step) t.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
    return {lo: a, hi: b, t};
  }
  function xTicks(i0, i1) {
    const span = i1 - i0, step = span <= 30 ? 1 : span <= 80 ? 2 : span <= 140 ? 3 : span <= 300 ? 6 : 12, out = []; let last = null;
    for (let i = i0; i <= i1; i++) {
      const d = SI.dates[i]; if (!d) continue; const m = d.getUTCMonth(), y = d.getUTCFullYear(), k = y * 12 + m;
      if (k !== last) { last = k; if (step === 12 ? m === 0 : m % step === 0) out.push({i, label: step === 12 ? String(y) : String(m + 1).padStart(2, '0') + '/' + String(y).slice(2)}); }
    }
    return out;
  }
  function thinTicks(all, w) { const k = Math.max(1, Math.ceil(all.length * 56 / Math.max(1, w))); return all.filter((t, n) => n % k === 0); }
  function box(W, H, m, i0, i1) {
    const b = Object.assign({l: 50, r: 16, t: 12, b: 26}, m); b.W = W; b.H = H; b.w = W - b.l - b.r; b.h = H - b.t - b.b; b.i0 = i0; b.i1 = i1;
    b.x = i => b.l + (i1 === i0 ? b.w / 2 : (i - i0) / (i1 - i0) * b.w); return b;
  }
  function xAxis(b, grid = true) {
    const all = xTicks(b.i0, b.i1), k = Math.max(1, Math.ceil(all.length * 56 / Math.max(1, b.w))); return all.filter((t, n) => n % k === 0).map(t => `${grid ? `<line x1="${b.x(t.i).toFixed(1)}" x2="${b.x(t.i).toFixed(1)}" y1="${b.t}" y2="${b.t + b.h}" stroke="${GRID}" stroke-width="1" opacity=".5"/>` : ''}${T(b.x(t.i), b.t + b.h + 16, t.label, {s: 11})}`).join('');
  }
  function path(arr, i0, i1, X, Y) {
    let d = '', pen = false;
    for (let i = i0; i <= i1; i++) { const v = arr[i]; if (!isNum(v)) { pen = false; continue; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; }
    return d;
  }
  function endLabels(items, b, gap = 13.5) {
    const avail = Math.max(6, Math.floor(((b.W || 0) - (b.l + b.w) - 12) / 6.3));
    const L = items.slice().sort((a, c) => a.y - c.y); let last = -1e9;
    L.forEach(o => { o.ly = Math.max(o.y, last + gap); last = o.ly; });
    const over = L.length ? L[L.length - 1].ly - (b.t + b.h + 4) : 0; if (over > 0) { let nxt = 1e9; for (let k = L.length - 1; k >= 0; k--) { L[k].ly = Math.min(L[k].ly, nxt - gap); nxt = L[k].ly; } }
    return L.map(o => {
      const href = SI.hrefOf(o.key), sfx = o.suffix ? o.suffix.length + 1 : 0, mxn = Math.max(5, Math.min(24, avail - sfx)), name = o.label.length > mxn ? o.label.slice(0, mxn - 1) + '…' : o.label;
      const txt = `<text x="${(b.l + b.w + 8).toFixed(1)}" y="${(o.ly + 4).toFixed(1)}" font-size="11.5" font-weight="650" fill="${o.color}" style="pointer-events:auto;cursor:${href ? 'pointer' : 'default'}">${esc(name)}${o.suffix ? `<tspan font-weight="500" fill="${MUTE}"> ${esc(o.suffix)}</tspan>` : ''}</text>`;
      return (Math.abs(o.ly - o.y) > 2 ? `<path d="M${(b.l + b.w).toFixed(1)} ${o.y.toFixed(1)}L${(b.l + b.w + 6).toFixed(1)} ${o.ly.toFixed(1)}" stroke="${o.color}" stroke-width="1" opacity=".5" fill="none"/>` : '') + (href ? `<a href="${esc(href)}"><title>Mở dashboard ${esc(o.label)}</title>${txt}</a>` : txt);
    }).join('');
  }
  const tipRow = (color, name, val, extra = '') => `<div class="r"><i style="background:${color}"></i><span>${esc(name)}</span><b>${esc(val)}</b>${extra}</div>`;
  const emph = (c, key) => c.hl.size ? (c.hl.has(key) ? {o: 1, w: 2.8} : {o: .14, w: 1.2}) : {o: 1, w: 1.9};
  const lastValid = (arr, i1) => { for (let i = i1; i >= 0; i--) if (isNum(arr[i])) return i; return -1; };
  const csvOf = (c, series, i0, i1, fmt = v => v) => () => ({head: ['Tuần'].concat(series.map(s => s.label)), rows: Array.from({length: i1 - i0 + 1}, (_, k) => { const i = i0 + k; return [SI.weeks[i]].concat(series.map(s => isNum(s.v[i]) ? fmt(s.v[i]) : '')); })});
  const noData = 'Không có điểm dữ liệu trong khoảng thời gian đã chọn.';
  const legendOf = list => list.map(s => ({key: s.key, label: s.label, color: s.color, dash: s.dash}));

  SI.nice = nice;
  const draw = SI.draw = {};
  // Tên hàng: cờ ⚠ khi ngành ít mã; "chưa đủ mã" khi không có điểm nào trong khoảng xem.
  const rowName = (r, i0, i1, ch = 26) => { let any = false; for (let i = i0; i <= i1 && !any; i++) if (r.v[i] != null) any = true; const base = (r.tag ? r.tag : '') + SI.label(r.key) + (SI.lowCov(r.key) ? ' ⚠' : ''); const t = any ? base : base + ' · chưa đủ mã'; return t.length > ch ? t.slice(0, ch - 1) + '…' : t; };
  // Lề trái động theo nhãn dài nhất (không để nhãn bị cắt mép); hẹp thì rút nhãn theo lề.
  const labelBox = (rows, i0, i1, W, base) => { const mx = Math.max(0, ...rows.map(r => rowName(r, i0, i1, 99).length)), cap = W < 500 ? Math.round(W * .4) : 210, l = Math.max(Math.min(base, cap), Math.min(Math.ceil(mx * 6.5) + 16, cap)); return {l, ch: Math.max(8, Math.floor((l - 14) / 6.5))}; };

  // ---- Line / base 100 / băng percentile / đánh dấu tín hiệu ----
  draw.line = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(), H = c.H(o.h || 300);
    const list = o.series.filter(s => s.v && (!c.iso || s.key === c.iso));
    const b = box(W, H, {l: o.l || 52, r: o.endLabels ? (W < 500 ? 84 : 156) : (o.y2 ? 56 : 16)}, i0, i1);
    let lo = Infinity, hi = -Infinity;
    const scan = a => { for (let i = i0; i <= i1; i++) { const v = a[i]; if (isNum(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } } };
    list.forEach(s => scan(s.v)); if (o.band) { scan(o.band.lo); scan(o.band.hi); }
    if (!isFinite(lo)) return {empty: noData};
    (o.ref || []).forEach(r => { if (isNum(r.y)) { lo = Math.min(lo, r.y); hi = Math.max(hi, r.y); } });
    if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    const sc = o.fixed ? {lo: o.fixed[0], hi: o.fixed[1], t: nice(o.fixed[0], o.fixed[1], 5).t.filter(v => v >= o.fixed[0] && v <= o.fixed[1])} : nice(lo, hi);
    const Y = v => b.t + (1 - (v - sc.lo) / (sc.hi - sc.lo)) * b.h, fmt = o.fmt || (v => nf(v, 1));
    let s = '';
    sc.t.forEach(v => { s += `<line x1="${b.l}" x2="${b.l + b.w}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${GRID}" stroke-width="1"/>` + T(b.l - 7, Y(v) + 4, fmt(v), {a: 'end'}); });
    s += xAxis(b);
    if (o.unitLabel) s += T(b.l + 8, b.t + 12, o.unitLabel, {a: 'start', s: 10.5, c: INK, extra: ' stroke="var(--si-card)" stroke-width="3" paint-order="stroke"'});
    (o.ref || []).forEach(r => { if (isNum(r.y)) s += `<line x1="${b.l}" x2="${b.l + b.w}" y1="${Y(r.y).toFixed(1)}" y2="${Y(r.y).toFixed(1)}" stroke="${r.color || INK}" stroke-width="1" stroke-dasharray="4 3" opacity=".75"/>` + T(b.l + 4, Y(r.y) - 4, r.label || '', {a: 'start', s: 10.5, c: r.color || MUTE}); });
    if (o.zero && sc.lo < 0 && sc.hi > 0) s += `<line x1="${b.l}" x2="${b.l + b.w}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="${INK}" stroke-width="1.2" opacity=".55"/>`;
    if (o.band) {
      let d = '', run = [];
      const flush = () => { if (run.length > 1) { d += 'M' + run.map(i => `${b.x(i).toFixed(1)} ${Y(o.band.hi[i]).toFixed(1)}`).join('L') + 'L' + run.slice().reverse().map(i => `${b.x(i).toFixed(1)} ${Y(o.band.lo[i]).toFixed(1)}`).join('L') + 'Z'; } run = []; };
      for (let i = i0; i <= i1; i++) { if (isNum(o.band.lo[i]) && isNum(o.band.hi[i])) run.push(i); else flush(); } flush();
      s += `<path d="${d}" fill="${o.band.color || '#8997D6'}" opacity=".22"/>`;
      if (o.band.mid) s += `<path d="${path(o.band.mid, i0, i1, b.x, Y)}" fill="none" stroke="${o.band.color || '#6171C5'}" stroke-width="1.2" stroke-dasharray="5 3" opacity=".9"/>`;
    }
    if (o.y2) {
      let l2 = Infinity, h2 = -Infinity; o.y2.series.forEach(q => { for (let i = i0; i <= i1; i++) { const v = q.v[i]; if (isNum(v)) { l2 = Math.min(l2, v); h2 = Math.max(h2, v); } } });
      if (isFinite(l2)) {
        const s2 = nice(l2, h2), Y2 = v => b.t + (1 - (v - s2.lo) / (s2.hi - s2.lo)) * b.h, f2 = o.y2.fmt || (v => nf(v, 0));
        s2.t.forEach(v => { s += T(b.l + b.w + 7, Y2(v) + 4, f2(v), {a: 'start', c: '#7a8399'}); });
        o.y2.series.forEach(q => { s += `<path d="${path(q.v, i0, i1, b.x, Y2)}" fill="none" stroke="${q.color}" stroke-width="1.6" stroke-dasharray="${q.dash || '5 3'}" opacity=".85"/>`; });
        s += T(b.l + b.w + 4, b.t - 1, o.y2.label || '', {a: 'start', s: 10, c: '#7a8399'});
      }
    }
    const ends = [];
    list.forEach(q => {
      const e = emph(c, q.key);
      // Điểm đứng riêng (hai bên là null) không có đoạn nối: vẽ chấm để không mất dữ liệu; đường luôn ngắt tại null.
      for (let i = i0; i <= i1; i++) if (isNum(q.v[i]) && !isNum(q.v[i - 1]) && !isNum(q.v[i + 1])) s += `<circle cx="${b.x(i).toFixed(1)}" cy="${Y(q.v[i]).toFixed(1)}" r="2.2" fill="${q.color}" opacity="${e.o}"/>`;
      s += `<path d="${path(q.v, i0, i1, b.x, Y)}" fill="none" stroke="${q.color}" stroke-width="${q.w || e.w}" stroke-linejoin="round" stroke-linecap="round"${q.dash ? ` stroke-dasharray="${q.dash}"` : ''} opacity="${e.o}"/>`;
      const li = lastValid(q.v, i1); if (li >= i0) { s += `<circle cx="${b.x(li).toFixed(1)}" cy="${Y(q.v[li]).toFixed(1)}" r="3" fill="${q.color}" opacity="${e.o}"/>`; if (o.endLabels && e.o > .5) ends.push({key: q.key, label: q.label, y: Y(q.v[li]), color: q.color, suffix: fmt(q.v[li])}); }
    });
    if (o.endLabels) s += endLabels(ends, b);
    (o.markers || []).forEach(m => { if (m.i < i0 || m.i > i1) return; const ser = list[0]; const v = ser && ser.v[m.i]; if (!isNum(v)) return; const x = b.x(m.i), y = Y(v), up = m.up !== false;
      s += `<path d="M${x.toFixed(1)} ${(y - (up ? 11 : -11)).toFixed(1)}l-6 ${up ? 11 : -11}h12z" fill="${m.color || '#1D2678'}" stroke="#fff" stroke-width="1" data-sig="${esc(m.id)}" style="pointer-events:auto;cursor:pointer"><title>${esc(m.title || 'Tín hiệu')}</title></path>`; });
    return {
      svg: s, H, W, i0, i1, cells: [{l: b.l, w: b.w, t: b.t, h: b.h}], legend: o.endLabels ? [] : legendOf(list), csv: csvOf(c, list, i0, i1, v => +v.toFixed(4)),
      tip: i => { const rows = list.map(q => [q, q.v[i]]).filter(x => isNum(x[1])).sort((a, z) => z[1] - a[1]); let h = `<div class="h">${esc(SI.weekLabel(i))}</div>` + rows.slice(0, 12).map(([q, v]) => tipRow(q.color, q.label, (o.fmt ? o.fmt : (x => nf(x, 2)))(v))).join('') + (rows.length > 12 ? `<div class="m">+${rows.length - 12} ngành khác</div>` : '');
        if (o.y2) o.y2.series.forEach(q => { if (isNum(q.v[i])) h += tipRow(q.color, q.label, (o.y2.fmt || (v => nf(v, 0)))(q.v[i])); }); return rows.length ? h : h + '<div class="m">Thiếu dữ liệu tuần này</div>'; }
    };
  };

  // ---- Bump chart hạng ----
  draw.bump = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(), H = c.H(o.h || 500), b = box(W, H, {l: 40, r: W < 500 ? 84 : 156, t: 16, b: 28}, i0, i1);
    let N = 0; for (let i = i0; i <= i1; i++) N = Math.max(N, o.n[i] || 0); if (!N) return {empty: noData};
    const Y = r => b.t + (N === 1 ? .5 : (r - 1) / (N - 1)) * b.h, q = Math.max(1, Math.ceil(N * .25)), step = N > 20 ? 5 : N > 10 ? 2 : 1;
    let s = `<rect x="${b.l}" y="${(Y(1) - 8).toFixed(1)}" width="${b.w}" height="${(Y(q) - Y(1) + 16).toFixed(1)}" fill="#2E9E5B" opacity=".10"/><rect x="${b.l}" y="${(Y(N - q + 1) - 8).toFixed(1)}" width="${b.w}" height="${(Y(N) - Y(N - q + 1) + 16).toFixed(1)}" fill="#D64545" opacity=".09"/>`;
    s += T(b.l + 6, Y(1) - 1, 'Nhóm mạnh nhất 25%', {a: 'start', s: 10.5, c: '#2E7D4F', w: 650}) + T(b.l + 6, Y(N) + 14, 'Nhóm yếu nhất 25%', {a: 'start', s: 10.5, c: '#B23B3B', w: 650});
    for (let r = 1; r <= N; r++) if (r === 1 || r === N || r % step === 0) s += `<line x1="${b.l}" x2="${b.l + b.w}" y1="${Y(r).toFixed(1)}" y2="${Y(r).toFixed(1)}" stroke="${GRID}" stroke-width="1"/>` + T(b.l - 7, Y(r) + 4, String(r), {a: 'end'});
    s += xAxis(b);
    const list = o.keys.filter(k => !c.iso || k === c.iso), ends = [];
    list.forEach(k => {
      const a = o.rank[k], col = SI.colorOf(k), e = emph(c, k);
      s += `<path d="${path(a, i0, i1, b.x, Y)}" fill="none" stroke="${col}" stroke-width="${e.w + .6}" stroke-linejoin="round" stroke-linecap="round" opacity="${e.o}"/>`;
      if (i1 - i0 <= 30) for (let i = i0; i <= i1; i++) if (isNum(a[i])) s += `<circle cx="${b.x(i).toFixed(1)}" cy="${Y(a[i]).toFixed(1)}" r="2.6" fill="${col}" opacity="${e.o}"/>`;
      const li = lastValid(a, i1); if (li >= i0) { s += `<circle cx="${b.x(li).toFixed(1)}" cy="${Y(a[li]).toFixed(1)}" r="4" fill="${col}" stroke="#fff" stroke-width="1.2" opacity="${e.o}"/>`; if (e.o > .5) ends.push({key: k, label: SI.dispLabel(k), y: Y(a[li]), color: col, suffix: '#' + a[li]}); }
    });
    s += endLabels(ends, b, 13);
    return {
      svg: s, H, W, i0, i1, cells: [{l: b.l, w: b.w, t: b.t, h: b.h}], legend: o.keys.map(k => ({key: k, label: SI.dispLabel(k), color: SI.colorOf(k)})),
      csv: () => ({head: ['Tuần'].concat(o.keys.map(SI.label)), rows: Array.from({length: i1 - i0 + 1}, (_, k) => [SI.weeks[i0 + k]].concat(o.keys.map(key => o.rank[key][i0 + k] ?? '')))}),
      tip: i => { const rows = list.map(k => [k, o.rank[k][i]]).filter(x => isNum(x[1])).sort((a, z) => a[1] - z[1]); return `<div class="h">${esc(SI.weekLabel(i))}</div>` + rows.map(([k, r]) => tipRow(SI.colorOf(k), '#' + r + (rows.filter(x => x[1] === r).length > 1 ? '=' : '') + ' ' + SI.dispLabel(k), o.val && isNum(o.val[k] && o.val[k][i]) ? SI.pf(o.val[k][i]) : '')).join('') + (rows.length ? '' : '<div class="m">Thiếu dữ liệu tuần này</div>'); }
    };
  };

  // ---- Heatmap lịch sử (giữ thứ tự hàng; xám = thiếu) ----
  const mix = (a, b, t) => a.map((x, k) => Math.round(x + (b[k] - x) * t));
  const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  const C0 = hex('#F6F7FB'), CP = hex('#2E9E5B'), CN = hex('#D64545'), CS = hex('#2938A8');
  const heatColor = (v, sc) => {
    if (!isNum(v)) return SI.MISSING;
    if (sc.mode === 'seq') return `rgb(${mix(hex('#F1F3FA'), CS, Math.max(0, Math.min(1, (v - sc.lo) / (sc.hi - sc.lo || 1)))).join(',')})`;
    const t = Math.max(-1, Math.min(1, v / (sc.abs || 1))); return `rgb(${mix(C0, t >= 0 ? CP : CN, Math.abs(t) * .92).join(',')})`;
  };
  SI.heatColor = heatColor;
  draw.heat = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(), rows = o.rows, n = i1 - i0 + 1, rh = o.rh || (rows.length > 22 ? 16 : 20), b = {l: o.left || 124, r: 12, t: 8, bb: 28};
    if (!rows.length) return {empty: 'Chưa chọn ngành nào hiển thị.'};
    const lb = labelBox(rows, i0, i1, W, b.l); b.l = lb.l;
    const w = W - b.l - b.r, H = c.H(b.t + rows.length * rh + b.bb), cw = w / n;
    let sc = o.scale;
    if (!sc) { const a = []; rows.forEach(r => { for (let i = i0; i <= i1; i++) if (isNum(r.v[i])) a.push(Math.abs(r.v[i])); }); a.sort((x, y) => x - y); sc = {mode: 'div', abs: a.length ? a[Math.floor(a.length * .92)] || a[a.length - 1] : 1}; }
    let s = '';
    rows.forEach((r, ri) => {
      const y = b.t + ri * rh, href = SI.hrefOf(r.key), nm = rowName(r, i0, i1, lb.ch);
      const t = `<text x="${b.l - 7}" y="${(y + rh / 2 + 4).toFixed(1)}" font-size="11.5" font-weight="600" fill="${INK}" text-anchor="end" style="pointer-events:auto;cursor:${href ? 'pointer' : 'default'}">${esc(nm)}</text>`;
      s += href ? `<a href="${esc(href)}"><title>Mở dashboard ${esc(r.label)}</title>${t}</a>` : t;
      let run = '', prevCol = null, runX = 0;
      for (let i = i0; i <= i1 + 1; i++) {
        const col = i <= i1 ? heatColor(r.v[i], sc) : null;
        if (col !== prevCol) { if (prevCol) s += `<rect x="${(b.l + runX * cw).toFixed(2)}" y="${y}" width="${((i - i0 - runX) * cw + .4).toFixed(2)}" height="${rh - 1}" fill="${prevCol}"/>`; prevCol = col; runX = i - i0; }
      }
    });
    const bx = i => b.l + (i - i0 + .5) * cw;
    thinTicks(xTicks(i0, i1), w).forEach(t => { s += T(bx(t.i), b.t + rows.length * rh + 16, t.label); });
    return {
      svg: s, H, W, i0, i1, cells: [{l: b.l + cw / 2, w: w - cw, t: b.t, h: rows.length * rh, rx: b.l, rw: w}], legend: [],
      csv: () => ({head: ['Tuần'].concat(rows.map(r => r.label)), rows: Array.from({length: n}, (_, k) => [SI.weeks[i0 + k]].concat(rows.map(r => isNum(r.v[i0 + k]) ? +r.v[i0 + k].toFixed(4) : '')))}),
      tip: (i, px, py) => { const ri = Math.max(0, Math.min(rows.length - 1, Math.floor((py - b.t) / rh))), r = rows[ri], v = r.v[i];
        return `<div class="h">${esc(SI.weekLabel(i))}</div>` + tipRow(SI.colorOf(r.key), r.label, isNum(v) ? (o.fmt || (x => SI.pf(x)))(v) : 'thiếu dữ liệu') + (o.extraTip ? o.extraTip(r, i) : ''); }
    };
  };

  // ---- 100% stacked area (thị phần thanh khoản) ----
  draw.area100 = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(), H = c.H(o.h || 320), b = box(W, H, {l: 46, r: 16}, i0, i1);
    const list = o.series.filter(s => !c.iso || s.key === c.iso);
    const tot = []; let any = false;
    for (let i = i0; i <= i1; i++) { let t = 0; list.forEach(q => { if (isNum(q.v[i]) && q.v[i] > 0) t += q.v[i]; }); tot[i] = t; if (t > 0) any = true; }
    if (!any) return {empty: noData};
    const Y = p => b.t + (1 - p / 100) * b.h; let s = '';
    [0, 25, 50, 75, 100].forEach(v => { s += `<line x1="${b.l}" x2="${b.l + b.w}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${GRID}" stroke-width="1" opacity=".6"/>` + T(b.l - 7, Y(v) + 4, v + '%', {a: 'end'}); });
    const cum = {}; for (let i = i0; i <= i1; i++) cum[i] = 0;
    list.forEach(q => {
      const top = [], bot = []; for (let i = i0; i <= i1; i++) { const sh = tot[i] > 0 && isNum(q.v[i]) && q.v[i] > 0 ? q.v[i] / tot[i] * 100 : 0; bot.push([i, cum[i]]); cum[i] += sh; top.push([i, cum[i]]); }
      const e = emph(c, q.key), d = 'M' + top.map(p => `${b.x(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L') + 'L' + bot.reverse().map(p => `${b.x(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L') + 'Z';
      s += `<path d="${d}" fill="${q.color}" opacity="${c.hl.size ? (c.hl.has(q.key) ? 1 : .18) : .88}" stroke="#fff" stroke-width=".5"/>`;
    });
    s += xAxis(b, false);
    return {
      svg: s, H, W, i0, i1, cells: [{l: b.l, w: b.w, t: b.t, h: b.h}], legend: legendOf(list),
      csv: () => ({head: ['Tuần'].concat(list.map(q => q.label + ' (%)')), rows: Array.from({length: i1 - i0 + 1}, (_, k) => { const i = i0 + k; return [SI.weeks[i]].concat(list.map(q => tot[i] > 0 && isNum(q.v[i]) ? +(q.v[i] / tot[i] * 100).toFixed(3) : '')); })}),
      tip: i => { const rows = list.map(q => [q, tot[i] > 0 && isNum(q.v[i]) ? q.v[i] / tot[i] * 100 : null]).filter(x => x[1] != null).sort((a, z) => z[1] - a[1]); return `<div class="h">${esc(SI.weekLabel(i))}</div>` + rows.slice(0, 12).map(([q, v]) => tipRow(q.color, q.label, nf(v, 1) + '%')).join('') + (rows.length > 12 ? `<div class="m">+${rows.length - 12} ngành khác</div>` : ''); }
    };
  };

  // ---- Regime timeline (4 trạng thái, xám = thiếu) ----
  draw.regime = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(), rows = o.rows, n = i1 - i0 + 1, rh = o.rh || (rows.length > 22 ? 15 : 19), b = {l: 124, r: 12, t: 6, bb: 28};
    if (!rows.length) return {empty: 'Chưa chọn ngành nào hiển thị.'};
    const lb = labelBox(rows, i0, i1, W, b.l); b.l = lb.l;
    const w = W - b.l - b.r, H = c.H(b.t + rows.length * rh + b.bb), cw = w / n; let s = '';
    rows.forEach((r, ri) => {
      const y = b.t + ri * rh, href = SI.hrefOf(r.key), nm = rowName(r, i0, i1, lb.ch);
      const t = `<text x="${b.l - 7}" y="${(y + rh / 2 + 4).toFixed(1)}" font-size="11.5" font-weight="600" fill="${INK}" text-anchor="end" style="pointer-events:auto;cursor:${href ? 'pointer' : 'default'}">${esc(nm)}</text>`;
      s += href ? `<a href="${esc(href)}">${t}</a>` : t;
      let prev, runX = 0;
      for (let i = i0; i <= i1 + 1; i++) { const st = i <= i1 ? (r.v[i] || null) : undefined; if (st !== prev || i === i0) { if (prev !== undefined && i > i0) s += `<rect x="${(b.l + runX * cw).toFixed(2)}" y="${y}" width="${((i - i0 - runX) * cw + .4).toFixed(2)}" height="${rh - 1.5}" fill="${SI.STATE_COLORS[prev] || SI.MISSING}"/>`; prev = st; runX = i - i0; } }
    });
    thinTicks(xTicks(i0, i1), w).forEach(t => { s += T(b.l + (t.i - i0 + .5) * cw, b.t + rows.length * rh + 16, t.label); });
    return {
      svg: s, H, W, i0, i1, cells: [{l: b.l + cw / 2, w: w - cw, t: b.t, h: rows.length * rh, rx: b.l, rw: w}],
      legend: Object.keys(SI.STATE_COLORS).map(k => ({key: 'st' + k, label: SI.STATE_NAMES[k], color: SI.STATE_COLORS[k], static: true})).concat([{key: 'st-', label: 'Thiếu dữ liệu', color: SI.MISSING, static: true}]),
      csv: () => ({head: ['Tuần'].concat(rows.map(r => r.label)), rows: Array.from({length: n}, (_, k) => [SI.weeks[i0 + k]].concat(rows.map(r => r.v[i0 + k] || '')))}),
      tip: (i, px, py) => { const ri = Math.max(0, Math.min(rows.length - 1, Math.floor((py - b.t) / rh))), r = rows[ri], st = r.v[i];
        return `<div class="h">${esc(SI.weekLabel(i))}</div>` + tipRow(st ? SI.STATE_COLORS[st] : SI.MISSING, r.label, st ? SI.STATE_NAMES[st] : 'thiếu dữ liệu') + (o.dur && o.dur[r.key] && isNum(o.dur[r.key][i]) ? `<div class="m">Đã ở trạng thái này ${o.dur[r.key][i]} tuần</div>` : ''); }
    };
  };

  // ---- Bar phân kỳ theo ngành tại tuần đang rê chuột (mặc định tuần cuối) ----
  draw.barsAt = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(); let t = SI.state.hover; if (t == null || t < i0 || t > i1) t = i1;
    let rows = o.rows.map(r => ({r, v: r.v[t]})); let tt = t; if (!rows.some(x => isNum(x.v))) { for (let k = t; k >= i0; k--) if (o.rows.some(r => isNum(r.v[k]))) { tt = k; break; } rows = o.rows.map(r => ({r, v: r.v[tt]})); }
    rows = rows.filter(x => isNum(x.v)).sort((a, z) => z.v - a.v); if (!rows.length) return {empty: noData};
    const narrow = W < 500, rh = 18, b = {l: narrow ? 100 : 128, r: narrow ? 74 : 60, t: 22, bb: 8}, H = c.H(b.t + rows.length * rh + b.bb), w = W - b.l - b.r, mx = Math.max(...rows.map(x => Math.abs(x.v))) || 1, mid = b.l + w / 2, f = o.fmt || (v => SI.pf(v));
    let s = T(b.l, 13, 'Tuần ' + SI.weekLabel(tt) + (SI.state.hover == null ? ' · rê chuột lên chart khác để đổi tuần' : ''), {a: 'start', s: 11, c: MUTE});
    s += `<line x1="${mid}" x2="${mid}" y1="${b.t}" y2="${b.t + rows.length * rh}" stroke="${INK}" stroke-width="1" opacity=".5"/>`;
    rows.forEach((x, k) => {
      const y = b.t + k * rh, len = Math.abs(x.v) / mx * (w / 2 - 4), href = SI.hrefOf(x.r.key), mxc = narrow ? 15 : 19, nm = x.r.label.length > mxc ? x.r.label.slice(0, mxc - 1) + '…' : x.r.label;
      const t = `<text x="${b.l - 7}" y="${y + 13}" font-size="11.5" font-weight="600" fill="${INK}" text-anchor="end" style="pointer-events:auto;cursor:${href ? 'pointer' : 'default'}">${esc(nm)}</text>`;
      s += href ? `<a href="${esc(href)}">${t}</a>` : t;
      s += `<rect x="${(x.v >= 0 ? mid : mid - len).toFixed(1)}" y="${y + 2}" width="${len.toFixed(1)}" height="${rh - 5}" rx="2" fill="${x.v >= 0 ? '#2938A8' : '#D64545'}"/>`;
      s += narrow ? T(W - 4, y + 13, f(x.v), {a: 'end', s: 10.5, c: INK}) : T(x.v >= 0 ? mid + len + 4 : mid - len - 4, y + 13, f(x.v), {a: x.v >= 0 ? 'start' : 'end', s: 10.5, c: INK});
    });
    return {svg: s, H, W, i0, i1, cells: [], legend: [], csv: () => ({head: ['Ngành', 'Giá trị tuần ' + SI.weeks[tt]], rows: rows.map(x => [x.r.label, +x.v.toFixed(4)])}), tip: null};
  };

  // ---- Small multiples ----
  draw.multiples = (c, o) => {
    const [i0, i1] = SI.view(), W = c.width(), items = o.items.filter(s => s.v); if (!items.length) return {empty: 'Chưa chọn ngành nào hiển thị.'};
    const cols = Math.max(1, Math.floor((W + 8) / 220)), gap = 10, cw = (W - gap * (cols - 1)) / cols, ch = o.ch || 92, rows = Math.ceil(items.length / cols), H = c.H(rows * (ch + 8));
    let s = '', cells = [];
    items.forEach((q, k) => {
      const cx = (k % cols) * (cw + gap), cy = Math.floor(k / cols) * (ch + 8), b = box(cw, ch, {l: 6, r: 6, t: 20, b: 6}, i0, i1);
      let lo = Infinity, hi = -Infinity; for (let i = i0; i <= i1; i++) { const v = q.v[i]; if (isNum(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
      if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } if (o.fixed) { lo = o.fixed[0]; hi = o.fixed[1]; }
      const href = SI.hrefOf(q.key), li = lastValid(q.v, i1), Y = v => b.t + (1 - (v - lo) / ((hi - lo) || 1)) * b.h;
      s += `<g transform="translate(${cx.toFixed(1)} ${cy})"><rect x="0" y="0" width="${cw.toFixed(1)}" height="${ch}" rx="8" fill="var(--si-card2)" stroke="var(--si-line)"/>`;
      const nm = `<text x="8" y="14" font-size="11.5" font-weight="700" fill="${q.color}" style="pointer-events:auto;cursor:${href ? 'pointer' : 'default'}">${esc(q.label.length > 18 ? q.label.slice(0, 17) + '…' : q.label)}</text>`;
      s += href ? `<a href="${esc(href)}">${nm}</a>` : nm;
      s += T(cw - 8, 14, li >= 0 ? (o.fmt || (v => nf(v, 1)))(q.v[li]) : '–', {a: 'end', s: 11.5, c: INK, w: 700});
      if (isFinite(lo)) {
        if (o.zero && lo < 0 && hi > 0) s += `<line x1="${b.l}" x2="${b.l + b.w}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        s += `<path d="${path(q.v, i0, i1, b.x, Y)}" fill="none" stroke="${q.color}" stroke-width="1.8" stroke-linejoin="round"/>`;
        if (li >= 0) s += `<circle cx="${b.x(li).toFixed(1)}" cy="${Y(q.v[li]).toFixed(1)}" r="2.8" fill="${q.color}"/>`;
      } else s += T(cw / 2, ch / 2 + 14, 'Thiếu dữ liệu', {s: 11});
      s += '</g>'; cells.push({l: cx + b.l, w: b.w, t: cy + b.t, h: b.h, q});
    });
    return {
      svg: s, H, W, i0, i1, cells, legend: [], csv: csvOf(c, items, i0, i1, v => +v.toFixed(4)),
      tip: (i, px, py, ci) => { const q = (cells[ci] || cells[0]).q, v = q.v[i]; return `<div class="h">${esc(SI.weekLabel(i))}</div>` + tipRow(q.color, q.label, isNum(v) ? (o.fmt || (x => nf(x, 1)))(v) : 'thiếu dữ liệu'); }
    };
  };

  // ============ Lớp Chart ============
  const tip = () => document.getElementById('siTip');
  const resolveVars = (s) => s.replace(/var\((--[\w-]+)\)/g, (m, n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#303540');
  SI.Chart = class {
    constructor(spec, card) {
      this.spec = spec; this.card = card; this.body = card.querySelector('.si-plot'); this.legendEl = card.querySelector('.si-legend');
      this.ctl = {}; this.hl = new Set(); this.iso = null; this.fs = false; this.last = null;
      (spec.controls || []).forEach(k => { this.ctl[k.id] = k.def ? k.def() : (k.opts()[0] || [])[0]; });
    }
    width() { return Math.max(260, Math.floor(this.body.clientWidth || this.card.clientWidth - 28 || 600)); }
    H(h) { return this.fs ? Math.max(h, Math.floor(innerHeight - 230)) : h; }
    render() {
      let r; try { r = this.spec.draw(this); } catch (e) { console.error('[SI] chart ' + this.spec.id, e); r = {empty: 'Lỗi dựng chart: ' + e.message}; }
      this.last = r;
      if (!r || r.empty) { this.body.innerHTML = `<div class="si-nodata data-gap"><b>Chưa có dữ liệu:</b> ${esc((r && r.empty) || 'không rõ lý do')}</div>`; this.legendEl.innerHTML = ''; return; }
      const {W, H, i0, i1} = r;
      const cells = r.cells || [];
      const ov = cells.map((q, k) => `<line class="si-xh" data-l="${q.l}" data-w="${q.w}" y1="${q.t}" y2="${q.t + q.h}" stroke="${INK}" stroke-width="1" stroke-dasharray="3 3" opacity=".7" visibility="hidden" style="pointer-events:none"/>`
        + `<rect class="si-ov" data-c="${k}" data-l="${q.l}" data-w="${q.w}" data-t="${q.t}" x="${q.rx ?? q.l}" y="${q.t}" width="${q.rw ?? q.w}" height="${q.h}" fill="transparent"/>`).join('');
      this.body.innerHTML = `<svg class="si-svg" xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT}" role="img" aria-label="${esc(this.spec.title)}">${ov}<g style="pointer-events:none">${r.svg}</g><rect class="si-sel" y="0" height="0" x="0" width="0" fill="#2938A8" opacity=".14" visibility="hidden" style="pointer-events:none"/></svg>`;
      this.svg = this.body.querySelector('svg'); this.bindSvg(r);
      this.renderLegend(r.legend || []);
      if (SI.state.hover != null) this.setCross(SI.state.hover);
    }
    renderLegend(items) {
      this.legendEl.innerHTML = items.map(it => it.static ? `<span class="si-lg st"><i style="background:${it.color}"></i>${esc(it.label)}</span>`
        : `<span class="si-lg${this.hl.size && !this.hl.has(it.key) ? ' dim' : ''}${this.iso && this.iso !== it.key ? ' off' : ''}" data-k="${esc(it.key)}" role="button" tabindex="0" title="Bấm: làm nổi · bấm đúp: chỉ hiện ngành này"><i style="background:${it.color}"></i>${esc(it.label)}${SI.hrefOf(it.key) ? `<a class="go" href="${esc(SI.hrefOf(it.key))}" title="Mở dashboard ${esc(it.label)}" aria-label="Mở dashboard ${esc(it.label)}">↗</a>` : ''}</span>`).join('');
      if (items.length > 12) this.legendEl.classList.add('many'); else this.legendEl.classList.remove('many');
    }
    legendClick(key, dbl) {
      if (dbl) { this.iso = this.iso === key ? null : key; this.hl.clear(); }
      else { this.iso = null; this.hl.has(key) ? this.hl.delete(key) : this.hl.add(key); }
      this.render();
    }
    idxAt(x, l, w, r) { return r.i1 === r.i0 ? r.i0 : Math.max(r.i0, Math.min(r.i1, Math.round(r.i0 + (x - l) / w * (r.i1 - r.i0)))); }
    bindSvg(r) {
      const svg = this.svg, self = this; let drag = null;
      const pt = e => { const q = svg.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top, q]; };
      const showTip = (e, i, px, py, ci) => { const t = tip(); if (!r.tip) { t.hidden = true; return; } const h = r.tip(i, px, py, ci); if (!h) { t.hidden = true; return; } t.innerHTML = h; t.hidden = false;
        const w = t.offsetWidth, hh = t.offsetHeight; let x = e.clientX + 16, y = e.clientY + 14; if (x + w > innerWidth - 8) x = e.clientX - w - 16; if (y + hh > innerHeight - 8) y = Math.max(8, innerHeight - hh - 8); t.style.left = Math.max(8, x) + 'px'; t.style.top = y + 'px'; };
      svg.addEventListener('pointermove', e => {
        const ov = e.target.closest && e.target.closest('.si-ov'); if (!ov) return;
        const [px, py] = pt(e), l = +ov.dataset.l, w = +ov.dataset.w, i = self.idxAt(px, l, w, r);
        if (drag) { const x0 = Math.min(drag.x, px), x1 = Math.max(drag.x, px), s = svg.querySelector('.si-sel'); s.setAttribute('x', x0); s.setAttribute('width', x1 - x0); s.setAttribute('y', drag.t); s.setAttribute('height', drag.h); s.setAttribute('visibility', 'visible'); }
        self.setCross(i); SI.setHover(i, self); showTip(e, i, px, py, +ov.dataset.c);
      });
      svg.addEventListener('pointerleave', () => { if (drag) return; tip().hidden = true; SI.setHover(null, self); self.setCross(null); });
      svg.addEventListener('pointerdown', e => {
        const ov = e.target.closest && e.target.closest('.si-ov'); if (!ov || e.pointerType === 'touch' || e.button !== 0) return;
        const [px] = pt(e); drag = {x: px, l: +ov.dataset.l, w: +ov.dataset.w, t: +ov.dataset.t, h: +ov.getAttribute('height')}; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* bỏ qua */ }
      });
      svg.addEventListener('pointerup', e => {
        if (!drag) return; const [px] = pt(e), d = drag; drag = null; svg.querySelector('.si-sel').setAttribute('visibility', 'hidden');
        if (Math.abs(px - d.x) > 12) { const a = self.idxAt(Math.min(px, d.x), d.l, d.w, r), b = self.idxAt(Math.max(px, d.x), d.l, d.w, r); if (b - a >= 3) { tip().hidden = true; SI.setZoom([a, b]); } }
      });
      svg.addEventListener('dblclick', () => { if (SI.state.zoom) SI.setZoom(null); });
      svg.addEventListener('click', e => { const m = e.target.closest('[data-sig]'); if (m && SI.openSignal) SI.openSignal(m.dataset.sig); });
    }
    setCross(i) {
      if (!this.svg || !this.last) return; const r = this.last;
      this.svg.querySelectorAll('.si-xh').forEach(l => { if (i == null || i < r.i0 || i > r.i1) { l.setAttribute('visibility', 'hidden'); return; } const x = +l.dataset.l + (r.i1 === r.i0 ? .5 : (i - r.i0) / (r.i1 - r.i0)) * +l.dataset.w; l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('visibility', 'visible'); });
    }
    onHover() { if (!this.spec.hoverRedraw) return; cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => this.render()); }
    csv() {
      const r = this.last; if (!r || !r.csv) return; const d = r.csv(), q = v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const txt = '﻿' + [d.head].concat(d.rows).map(row => row.map(q).join(',')).join('\n');
      download(new Blob([txt], {type: 'text/csv;charset=utf-8'}), this.spec.id + '.csv');
    }
    png() {
      if (!this.svg) return; const s = this.svg.cloneNode(true); s.querySelectorAll('.si-ov,.si-xh,.si-sel').forEach(n => n.remove());
      const W = +s.getAttribute('width'), H = +s.getAttribute('height'), top = 44;
      let str = new XMLSerializer().serializeToString(s).replace(/<svg[^>]*>/, m => m.replace(/height="\d+"/, `height="${H + top + 20}"`).replace(/viewBox="[^"]*"/, `viewBox="0 0 ${W} ${H + top + 20}"`));
      str = str.replace(/(<svg[^>]*>)/, `$1<rect width="${W}" height="${H + top + 20}" fill="#fff"/><text x="4" y="18" font-size="15" font-weight="700" fill="#1D2678">${esc(this.spec.title)}</text><text x="4" y="34" font-size="11" fill="#596272">${esc((this.spec.unit || '') + ' · ' + SI.benchName())}</text><g transform="translate(0 ${top})">`).replace(/<\/svg>$/, `</g><text x="4" y="${H + top + 14}" font-size="10.5" fill="#596272">FinSuccess Sector Intelligence · ${esc(this.spec.src || 'Widata; FinSuccess tính')}</text></svg>`);
      str = resolveVars(str);
      const img = new Image(), url = URL.createObjectURL(new Blob([str], {type: 'image/svg+xml;charset=utf-8'}));
      img.onload = () => { const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + top + 20) * 2; const x = cv.getContext('2d'); x.scale(2, 2); x.drawImage(img, 0, 0); URL.revokeObjectURL(url); cv.toBlob(b => download(b, this.spec.id + '.png')); };
      img.src = url;
    }
    fullscreen() {
      const el = this.card; if (document.fullscreenElement) { document.exitFullscreen(); return; }
      (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(() => { this.fs = !this.fs; el.classList.toggle('si-fs', this.fs); this.render(); });
    }
  };
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
})();
