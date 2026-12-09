/* BOT Monitor · 4.4 Hoạt động khai thác (4.5 phương án tài chính đã bỏ theo yêu cầu 03/12/2026).
   Một dự án ở một kỳ chỉ lấy một cấp dữ liệu (dự án hoặc cộng các trạm), không cộng hai cấp. Thiếu số thì không vẽ. */
(() => {
'use strict';
if (!window.XdBot || !window.XdBot.register || !window.BOT_DATA) return;
const SVGNS = 'http://www.w3.org/2000/svg';

function mk(X) {
  const {S, D, el, esc, fin, nf, scope, opsByPeriod, owners, colorOf, PALETTE} = X;
  const ptype = {month: 'month', quarter: 'quarter', year: 'year', ytd: 'ytd'};
  const prevKey = (k, type) => { if (type === 'year') return String(+k - 1); const m = /^(\d{4})-(\d{2}|Q\d|\dM)$/.exec(k) || /^(\d{4})-(\d+M)$/.exec(k); if (!m) return null; return (+m[1] - 1) + k.slice(4); };
  const lab = (k, type) => type === 'month' ? k.slice(5) + '/' + k.slice(2, 4) : type === 'quarter' ? k.replace(/^(\d{4})-Q(\d)$/, 'Q$2/$1').replace(/^(\d{4})Q(\d)$/, 'Q$2/$1') : k;
  const primaryOwner = p => { const os = owners(p); if (!os.length) return null; const score = o => Number.isFinite(o.econ) ? o.econ : (o.direct || 0) + (o.indirect || 0); return os.slice().sort((a, b) => score(b) - score(a))[0].t; };
  const periodsFor = (list, type, key) => [...new Set(list.flatMap(p => [...opsByPeriod(p.id, type).entries()].filter(([, v]) => fin(v[key])).map(([k]) => k)))].sort();
  // YoY gộp: chỉ cộng các dự án có số ở cả kỳ này và cùng kỳ năm trước (tránh sai lệch do thay đổi tập dự án)
  const yoyTotal = (list, type, k, key) => { const pk = prevKey(k, type); if (!pk) return null; let c = 0, p0 = 0, n = 0; list.forEach(p => { const m = opsByPeriod(p.id, type); const a = m.get(k), b = m.get(pk); if (a && b && fin(a[key]) && fin(b[key])) { c += a[key]; p0 += b[key]; n++; } }); return n && p0 > 0 ? (c / p0 - 1) * 100 : null; };
  return {ptype, prevKey, lab, primaryOwner, periodsFor, yoyTotal};
}

/* ---- vẽ SVG cột (xếp chồng) + đường phụ ---- */
function columns(X, host, cats, series, o) {
  const {el, esc, nf, fin} = X;
  const W = 560, H = 300, ml = 46, mr = o.line ? 52 : 14, mt = 14, mb = 46;
  const stacked = series.reduce((m, s) => m, 0);
  const totals = cats.map((_, i) => series.reduce((s, x) => s + (fin(x.values[i]) ? x.values[i] : 0), 0));
  const ymax = (o.pct ? 100 : Math.max(...totals, 1)) * 1.06;
  const lineVals = (o.line || []).filter(fin); const lmax = Math.max(...lineVals.map(Math.abs), 10) * 1.2, lmin = Math.min(0, ...lineVals) * 1.2;
  const sy = v => H - mb - v / ymax * (H - mb - mt);
  const ly = v => H - mb - (v - lmin) / (lmax - lmin) * (H - mb - mt);
  const cw = (W - ml - mr) / cats.length, bw = Math.min(40, cw * .62);
  const mag = Math.pow(10, Math.floor(Math.log10(ymax / 4))), ys = [1, 2, 5, 10].map(k => k * mag).find(k => ymax / k <= 6) || mag * 10;
  const yt = []; for (let v = 0; v <= ymax; v += ys) yt.push(v);
  let bars = '';
  cats.forEach((c, i) => { let acc = 0; const cx = ml + i * cw + cw / 2; const tot = totals[i] || 1;
    series.forEach(s => { const v = s.values[i]; if (!fin(v) || v <= 0) return; const val = o.pct ? v / tot * 100 : v; const y1 = sy(acc + val), y0 = sy(acc); acc += val;
      bars += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(.5, y0 - y1).toFixed(1)}" fill="${s.color}" data-xbtip="${esc(`<b>${esc(c)}</b><span><em>${esc(s.name)}:</em> ${nf(v, o.d ?? 1)} ${esc(o.unit)}${o.pct ? ' · ' + nf(v / tot * 100, 1) + '%' : ''}</span>${o.src ? `<span class="xb-src2">${esc(o.src)}</span>` : ''}`)}" tabindex="0"/>`; }); });
  const labels = cats.map((c, i) => `<text x="${(ml + i * cw + cw / 2).toFixed(1)}" y="${H - mb + 16}" text-anchor="middle" class="xb-g-ax">${esc(c)}</text>`).join('');
  const line = o.line ? (() => { const pts = o.line.map((v, i) => fin(v) ? [ml + i * cw + cw / 2, ly(v), v] : null); const segs = []; let cur = []; pts.forEach(p => { if (p) cur.push(p); else { if (cur.length) segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur);
    return `<line x1="${ml}" x2="${W - mr}" y1="${ly(0)}" y2="${ly(0)}" class="xb-zero"/>` + segs.map(sg => `<path d="${sg.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" class="xb-line"/>`).join('') + pts.filter(Boolean).map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" class="xb-dot" data-xbtip="${esc(`<b>${esc(cats[pts.indexOf(p)])}</b><span><em>Tăng trưởng so với cùng kỳ:</em> ${(p[2] > 0 ? '+' : '') + nf(p[2], 1)}%</span>`)}"/>`).join('') + [lmin, 0, lmax / 1.2].map(v => `<text x="${W - mr + 6}" y="${ly(v) + 3}" class="xb-g-ax">${nf(v, 0)}%</text>`).join(''); })() : '';
  host.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${yt.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${sy(v)}" y2="${sy(v)}" class="xb-g-grid"/><text x="${ml - 6}" y="${sy(v) + 3}" text-anchor="end" class="xb-g-ax">${nf(v, 0)}${o.pct ? '%' : ''}</text>`).join('')}${bars}${line}${labels}</svg>`;
}

XdBot.register('ops', 20, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, owners, colorOf, PALETTE, sec, card, caption, srcLine, segBar, emptyNote, tipRows, onChange, opsByPeriod, periodsOf, sourceOf} = X;
  const H = mk(X);
  const anyOps = D.ops.some(o => fin(o.rev) || fin(o.traffic));
  if (!anyOps) return null;
  const s = sec('4.2', 'Hoạt động khai thác BOT');
  const rowA = el('div', 'xb-two xb-one'); const rowB = el('div', 'xb-two'); const rowC = el('div', 'xb-two');
  const mkCard = (t, sub) => { const c = card(t, {sub}); c.classList.add('xb-half'); return c; };
  const cRev = mkCard('Doanh thu thu phí theo thời gian'), cTrf = mkCard('Lưu lượng phương tiện qua từng trạm'), cHeat = mkCard('Tăng trưởng lưu lượng so với cùng kỳ'), cAvg = mkCard('Doanh thu thu phí bình quân trên mỗi lượt xe');
  cRev.classList.replace('xb-half', 'xb-wide'); rowA.append(cRev); rowB.append(cTrf, cHeat); rowC.append(cAvg); s.append(rowA, rowB, rowC);
  const st = {rp: 'month', grp: 'project', disp: 'abs', tp: 'quarter', tper: '', hp: 'quarter', hrows: 'project', ap: 'quarter', apick: new Set()};
  const setSub = (c, t) => { c.querySelector('.chart-sub')?.remove(); c.querySelector('.chart-title').after(el('div', 'chart-sub', t)); };
  const body = c => { let b = c.querySelector(':scope > .xb-body'); if (!b) { b = el('div', 'xb-body'); c.append(b); } b.replaceChildren(); return b; };

  /* --- 4.4.1 doanh thu theo thời gian --- */
  function drawRev() {
    const L = scope(), b = body(cRev); cRev.hidden = false;
    const types = ['month', 'quarter', 'year'].filter(t => H.periodsFor(L, t, 'rev').length > 1);
    if (!types.length) { cRev.hidden = true; return; }
    if (!types.includes(st.rp)) st.rp = types.includes('month') ? 'month' : types[types.length - 1];
    const bar = el('div', 'xb-bar2');
    bar.append(X.segBar(types.map(t => [t, {month: 'Tháng', quarter: 'Quý', year: 'Năm'}[t]]), st.rp, k => { st.rp = k; drawRev(); }, 'Kỳ'));
    bar.append(X.segBar([['project', 'Theo dự án'], ['company', 'Theo doanh nghiệp'], ['all', 'Toàn bộ danh mục']], st.grp, k => { st.grp = k; drawRev(); }, 'Nhóm'));
    bar.append(X.segBar([['abs', 'Doanh thu'], ['mix', 'Cơ cấu doanh thu'], ['yoy', 'Tăng trưởng YoY']], st.disp, k => { st.disp = k; drawRev(); }, 'Hiển thị'));
    b.append(bar);
    let per = H.periodsFor(L, st.rp, 'rev'); per = per.slice(-(st.rp === 'month' ? 12 : st.rp === 'quarter' ? 8 : 10));
    const groups = new Map();
    const add = (key, name, color, p) => { if (!groups.has(key)) groups.set(key, {name, color, ps: []}); groups.get(key).ps.push(p); };
    const rank = new Map(L.map(p => [p.id, per.reduce((t, k) => { const r = opsByPeriod(p.id, st.rp).get(k); return t + (r && fin(r.rev) ? r.rev : 0); }, 0)]));
    const topIds = new Set([...rank.entries()].sort((a, c) => c[1] - a[1]).slice(0, 8).map(e => e[0]));
    L.forEach((p, i) => { if (st.grp === 'project') { if (topIds.has(p.id)) add(p.id, p.name, PALETTE[[...topIds].indexOf(p.id) % PALETTE.length], p); else add('__rest', 'Các dự án còn lại', '#b9c0d0', p); } else if (st.grp === 'company') { const t = H.primaryOwner(p) || '—'; add(t, t, colorOf(t), p); } else add('all', 'Toàn danh mục', '#1D2678', p); });
    const series = [...groups.values()].map(g => ({name: g.name, color: g.color, values: per.map(k => { const vs = g.ps.map(p => { const r = opsByPeriod(p.id, st.rp).get(k); return r && fin(r.rev) ? r.rev : null; }); return vs.some(fin) ? vs.filter(fin).reduce((a, v) => a + v, 0) : null; }), ps: g.ps}));
    const keep = series.filter(x => x.values.some(fin));
    if (!keep.length) { cRev.hidden = true; return; }
    const yoy = per.map(k => H.yoyTotal(L.filter(p => keep.some(x => x.ps.includes(p))), st.rp, k, 'rev'));
    const vats = new Set(L.flatMap(p => per.map(k => { const r = opsByPeriod(p.id, st.rp).get(k); return r && fin(r.rev) ? r.vat : null; })).filter(Boolean));
    setSub(cRev, `Tỷ đồng, ${vats.size === 1 ? ([...vats][0] === 'incl_vat' ? 'gồm VAT' : [...vats][0] === 'excl_vat' ? 'chưa VAT' : 'cơ sở VAT chưa rõ') : 'cơ sở VAT khác nhau giữa các dự án (xem chú giải)'} · doanh thu thu phí toàn dự án`);
    const host = el('div'); b.append(host);
    if (st.disp === 'yoy') {
      const rows = keep.length <= 6 ? keep : [{name: 'Tổng', color: '#1D2678', values: per.map((k, i) => yoy[i]), ps: L}];
      const ys = keep.length <= 6 ? keep.map(x => ({...x, values: per.map(k => H.yoyTotal(x.ps, st.rp, k, 'rev'))})) : rows;
      const all = ys.flatMap(x => x.values).filter(fin); if (!all.length) { host.append(emptyNote('Chưa đủ số cùng kỳ năm trước để tính tăng trưởng.')); }
      else yoyLines(X, host, per.map(k => H.lab(k, st.rp)), ys);
    } else columns(X, host, per.map(k => H.lab(k, st.rp)), keep, {unit: 'tỷ đồng', pct: st.disp === 'mix', line: st.disp === 'abs' ? yoy : null, aria: 'Doanh thu thu phí theo ' + st.rp, d: 1});
    b.insertAdjacentHTML('beforeend', `<div class="xb-leg">${keep.slice(0, 10).map(x => `<span><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join('')}${st.disp === 'abs' ? '<span><i class="xb-lsw"></i>Tăng trưởng YoY (trục phải)</span>' : ''}</div>`);
    caption(b, 'Mỗi dự án lấy một cấp dữ liệu trong mỗi kỳ (dự án hoặc cộng các trạm). ' + (st.grp === 'company' ? 'Theo doanh nghiệp: dự án gán cho doanh nghiệp sở hữu chính, không tính hai lần. ' : '') + 'Tăng trưởng YoY chỉ tính trên các dự án có số ở cả hai kỳ. Không trộn doanh thu thu phí toàn dự án với doanh thu hợp nhất.');
  }
  function yoyLines(X, host, cats, series) {
    const {nf, fin, esc} = X; const W = 560, Hh = 290, ml = 56, mr = 14, mt = 14, mb = 40;
    const vals = series.flatMap(x => x.values).filter(fin); const hi = Math.max(...vals, 10) * 1.1, lo = Math.min(...vals, -10) * 1.1;
    const sy = v => Hh - mb - (v - lo) / (hi - lo) * (Hh - mb - mt), cw = (W - ml - mr) / cats.length, x = i => ml + i * cw + cw / 2;
    host.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Tăng trưởng doanh thu so với cùng kỳ"><line x1="${ml}" x2="${W - mr}" y1="${sy(0)}" y2="${sy(0)}" class="xb-zero"/>${[lo, 0, hi].map(v => `<text x="${ml - 6}" y="${sy(v) + 3}" text-anchor="end" class="xb-g-ax">${nf(v, 0)}%</text>`).join('')}${cats.map((c, i) => `<text x="${x(i)}" y="${Hh - mb + 16}" text-anchor="middle" class="xb-g-ax">${esc(c)}</text>`).join('')}
      ${series.map(s => { const pts = s.values.map((v, i) => fin(v) ? [x(i), sy(v), v, i] : null); const segs = []; let cur = []; pts.forEach(p => { if (p) cur.push(p); else { if (cur.length) segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur); return segs.map(sg => `<path d="${sg.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" fill="none" stroke="${s.color}" stroke-width="2.4"/>`).join('') + pts.filter(Boolean).map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${s.color}" data-xbtip="${esc(`<b>${esc(cats[p[3]])}</b><span><em>${esc(s.name)}:</em> ${(p[2] > 0 ? '+' : '') + nf(p[2], 1)}% so với cùng kỳ</span>`)}"/>`).join(''); }).join('')}</svg>`;
  }

  /* --- 4.4.2 lưu lượng qua trạm --- */
  function trafficRows(L, type, per) {
    const rows = [];
    L.forEach(p => { const all = D.ops.filter(o => o.p === p.id && o.type === type && o.per === per && fin(o.traffic)); const stn = all.filter(o => o.scope === 'station'), prj = all.filter(o => o.scope === 'project');
      const use = stn.length ? stn : prj; use.forEach(o => { const pk = H.prevKey(per, type); const pv = pk ? D.ops.find(q => q.p === o.p && q.s === o.s && q.type === type && q.per === pk && q.scope === o.scope && fin(q.traffic)) : null; const yoy = fin(o.trY) ? o.trY : (pv && pv.traffic > 0 ? (o.traffic / pv.traffic - 1) * 100 : null);
        rows.push({p, name: o.s ? (D.stationName[o.s] || o.s) : p.name, v: o.traffic, yoy, rev: o.rev, level: o.scope}); }); });
    return rows;
  }
  function drawTrf() {
    const L = scope(), b = body(cTrf); cTrf.hidden = false;
    const types = ['month', 'quarter', 'year', 'ytd'].filter(t => H.periodsFor(L, t, 'traffic').length);
    if (!types.length) { cTrf.hidden = true; return; }
    if (!types.includes(st.tp)) st.tp = types[types.length - 1];
    const pers = H.periodsFor(L, st.tp, 'traffic'); if (!pers.includes(st.tper)) st.tper = pers[pers.length - 1];
    const bar = el('div', 'xb-bar2'); bar.append(X.segBar(types.map(t => [t, {month: 'Tháng', quarter: 'Quý', year: 'Năm', ytd: 'Lũy kế'}[t]]), st.tp, k => { st.tp = k; st.tper = ''; drawTrf(); }, 'Kỳ'));
    const sel = el('select', 'xb-sel2'); sel.innerHTML = pers.slice().reverse().map(k => `<option value="${esc(k)}"${k === st.tper ? ' selected' : ''}>${esc(H.lab(k, st.tp))}</option>`).join(''); sel.addEventListener('change', () => { st.tper = sel.value; drawTrf(); }); bar.append(sel); b.append(bar);
    const all0 = trafficRows(L, st.tp, st.tper).sort((a, c) => c.v - a.v); const rows = st.trfAll ? all0 : all0.slice(0, 15);
    setSub(cTrf, `Lượt phương tiện qua trạm, ${H.lab(st.tper, st.tp)} · nhãn: tăng trưởng so với cùng kỳ`);
    if (!rows.length) { b.append(emptyNote('Chưa có lưu lượng cho kỳ này.')); return; }
    const max = Math.max(...rows.map(r => r.v));
    const w = el('div', 'xb-hb xb-hb-yoy'); w.innerHTML = rows.map(r => `<div class="xb-hb-r${S.sel === r.p.id ? ' sel' : ''}" data-pid="${esc(r.p.id)}" tabindex="0" role="button" data-xbtip="${esc(`<b>${esc(r.name)}</b>${tipRows([['Dự án', r.p.name], ['Lượt xe', nf(r.v, 0)], ['Tăng trưởng cùng kỳ', fin(r.yoy) ? (r.yoy > 0 ? '+' : '') + nf(r.yoy, 1) + '%' : 'chưa có số cùng kỳ'], ['Doanh thu thu phí cùng cấp', fin(r.rev) ? nf(r.rev, 1) + ' tỷ đồng' : ''], ['Cấp dữ liệu', r.level === 'station' ? 'trạm thu phí' : 'cả dự án']])}`)}">
      <span class="xb-hb-l">${esc(r.name)}</span><span class="xb-hb-t"><i style="width:${Math.max(.8, r.v / max * 100).toFixed(2)}%;background:${colorOf(H.primaryOwner(r.p))}"></i></span><span class="xb-hb-v">${nf(r.v, 0)}</span><span class="xb-yoy ${fin(r.yoy) ? (r.yoy >= 0 ? 'up' : 'dn') : ''}">${fin(r.yoy) ? (r.yoy > 0 ? '+' : '') + nf(r.yoy, 1) + '%' : '—'}</span></div>`).join('');
    w.addEventListener('click', e => { const r = e.target.closest('[data-pid]'); if (r) X.openPanel(r.dataset.pid, 'ops'); }); b.append(w);
    if (all0.length > 15) { const mb = el('button', 'xb-link', st.trfAll ? 'Chỉ hiện 15 mục lớn nhất' : `Xem tất cả ${all0.length} trạm, dự án`); mb.type = 'button'; mb.addEventListener('click', () => { st.trfAll = !st.trfAll; drawTrf(); }); b.append(mb); }
    caption(b, 'Lượt phương tiện qua trạm, không phải số phương tiện duy nhất trên toàn mạng lưới. Một dự án có thể có nhiều trạm; số cấp trạm và cấp dự án không được cộng chung.');
  }

  /* --- 4.4.3 heatmap lưu lượng YoY --- */
  function drawHeat() {
    const L = scope(), b = body(cHeat); cHeat.hidden = false;
    const types = ['month', 'quarter'].filter(t => H.periodsFor(L, t, 'traffic').length > 1);
    if (!types.length) { cHeat.hidden = true; return; }
    if (!types.includes(st.hp)) st.hp = types[types.length - 1];
    const bar = el('div', 'xb-bar2'); bar.append(X.segBar(types.map(t => [t, {month: 'Tháng', quarter: 'Quý'}[t]]), st.hp, k => { st.hp = k; drawHeat(); }, 'Kỳ'));
    bar.append(X.segBar([['project', 'Theo dự án'], ['station', 'Theo trạm']], st.hrows, k => { st.hrows = k; drawHeat(); }, 'Hàng')); b.append(bar);
    const per = H.periodsFor(L, st.hp, 'traffic').slice(-(st.hp === 'month' ? 12 : 8));
    const rows = []; const lastT = p => { const m = opsByPeriod(p.id, st.hp); const k = [...m.keys()].sort().pop(); return k && fin(m.get(k).traffic) ? m.get(k).traffic : 0; };
    (st.heatAll ? L : L.slice().sort((a, c) => lastT(c) - lastT(a)).slice(0, 12)).forEach(p => { if (st.hrows === 'project') { const m = opsByPeriod(p.id, st.hp); rows.push({id: p.id, name: p.name, p, get: k => { const a = m.get(k), q = m.get(H.prevKey(k, st.hp)); return a && q && fin(a.traffic) && fin(q.traffic) && q.traffic > 0 ? {cur: a.traffic, prev: q.traffic, rev: a.rev} : (a && fin(a.traffic) ? {cur: a.traffic, prev: null} : null); }}); }
      else { const stIds = [...new Set(D.ops.filter(o => o.p === p.id && o.scope === 'station' && o.type === st.hp && o.s).map(o => o.s))]; stIds.forEach(sid => rows.push({id: p.id, name: D.stationName[sid] || sid, p, get: k => { const a = D.ops.find(o => o.s === sid && o.type === st.hp && o.per === k && o.scope === 'station'), q = D.ops.find(o => o.s === sid && o.type === st.hp && o.per === H.prevKey(k, st.hp) && o.scope === 'station'); return a && fin(a.traffic) ? {cur: a.traffic, prev: q && fin(q.traffic) && q.traffic > 0 ? q.traffic : null, rev: a.rev} : null; }})); } });
    const usable = rows.filter(r => per.some(k => { const g = r.get(k); return g && g.prev; }));
    setSub(cHeat, `Tăng trưởng lượt xe so với cùng kỳ năm trước (%) · ${st.hrows === 'station' ? 'từng trạm' : 'từng dự án'} · xám: thiếu số`);
    if (!usable.length) { cHeat.hidden = true; return; }
    const col = v => { if (!fin(v)) return '#e6e9f0'; const t = Math.min(1, Math.abs(v) / 40); return v >= 0 ? `rgba(42,159,163,${(.18 + .72 * t).toFixed(2)})` : `rgba(196,70,52,${(.18 + .72 * t).toFixed(2)})`; };
    const html = `<div class="xb-heat" style="grid-template-columns:180px repeat(${per.length},minmax(36px,1fr))"><span></span>${per.map(k => `<b>${esc(H.lab(k, st.hp))}</b>`).join('')}${usable.map(r => `<span class="xb-hl" title="${esc(r.name)}">${esc(r.name)}</span>${per.map(k => { const g = r.get(k), y = g && g.prev ? (g.cur / g.prev - 1) * 100 : null; return `<i style="background:${col(y)}" data-xbtip="${esc(`<b>${esc(r.name)}</b>${tipRows([['Kỳ', H.lab(k, st.hp)], ['Lượt xe kỳ này', g ? nf(g.cur, 0) : ''], ['Lượt xe cùng kỳ', g && g.prev ? nf(g.prev, 0) : ''], ['Tăng trưởng', fin(y) ? (y > 0 ? '+' : '') + nf(y, 1) + '%' : 'thiếu số cùng kỳ'], ['Doanh thu thu phí tương ứng', g && fin(g.rev) ? nf(g.rev, 1) + ' tỷ đồng' : '']])}`)}">${fin(y) ? nf(y, 0) : ''}</i>`; }).join('')}`).join('')}</div>`;
    if (L.length > 12 && st.hrows === 'project') { const mb = el('button', 'xb-link', st.heatAll ? 'Chỉ hiện 12 dự án lưu lượng lớn nhất' : `Xem tất cả ${L.length} dự án`); mb.type = 'button'; mb.addEventListener('click', () => { st.heatAll = !st.heatAll; drawHeat(); }); b.append(mb); }
    b.insertAdjacentHTML('beforeend', html + `<div class="xb-leg"><span><i style="background:rgba(196,70,52,.8)"></i>Giảm</span><span><i style="background:#e6e9f0"></i>Thiếu số</span><span><i style="background:rgba(42,159,163,.8)"></i>Tăng</span></div>`);
    caption(b, 'Màu đậm khi chênh lệch từ 40% trở lên. Dịch chuyển giữa các tuyến có thể liên quan đến tuyến mới đi vào khai thác; sự kiện chỉ ghi khi có nguồn xác thực.');
  }

  /* --- 4.4.4 doanh thu bình quân trên lượt xe --- */
  const revSum = p => [...opsByPeriod(p.id, 'year').values()].reduce((t, v) => t + (fin(v.rev) ? v.rev : 0), 0);
  function drawAvg() {
    const L = scope(), b = body(cAvg); cAvg.hidden = false;
    const types = ['month', 'quarter', 'year'].filter(t => L.some(p => [...opsByPeriod(p.id, t).values()].some(v => fin(v.rev) && fin(v.traffic) && v.traffic > 0)));
    if (!types.length) { cAvg.hidden = true; return; }
    if (!types.includes(st.ap)) st.ap = types[types.length - 1];
    const cand = L.filter(p => [...opsByPeriod(p.id, st.ap).values()].some(v => fin(v.rev) && fin(v.traffic) && v.traffic > 0)).sort((a, c) => revSum(c) - revSum(a)).slice(0, 12);
    if (!st.apick.size || ![...st.apick].some(id => cand.some(p => p.id === id))) { st.apick = new Set(cand.slice(0, 5).map(p => p.id)); }
    const bar = el('div', 'xb-bar2'); bar.append(X.segBar(types.map(t => [t, {month: 'Tháng', quarter: 'Quý', year: 'Năm'}[t]]), st.ap, k => { st.ap = k; drawAvg(); }, 'Kỳ')); b.append(bar);
    const pickRow = el('div', 'xb-picks'); pickRow.innerHTML = cand.map((p, i) => `<button type="button" data-id="${esc(p.id)}" aria-pressed="${st.apick.has(p.id)}" style="--c:${PALETTE[i % PALETTE.length]}">${esc(p.name)}</button>`).join(''); pickRow.addEventListener('click', e => { const bt = e.target.closest('[data-id]'); if (!bt) return; st.apick.has(bt.dataset.id) ? st.apick.delete(bt.dataset.id) : st.apick.add(bt.dataset.id); drawAvg(); }); b.append(pickRow);
    const per = [...new Set(cand.filter(p => st.apick.has(p.id)).flatMap(p => [...opsByPeriod(p.id, st.ap).keys()]))].sort().slice(-(st.ap === 'month' ? 12 : 8));
    const series = cand.map((p, i) => ({p, color: PALETTE[i % PALETTE.length]})).filter(x => st.apick.has(x.p.id)).map(x => ({name: x.p.name, color: x.color, values: per.map(k => { const r = opsByPeriod(x.p.id, st.ap).get(k); return r && fin(r.rev) && fin(r.traffic) && r.traffic > 0 ? r.rev * 1e9 / r.traffic : null; })}));
    setSub(cAvg, 'Đồng/lượt xe = doanh thu thu phí ÷ lưu lượng cùng kỳ, cùng phạm vi dự án hoặc trạm');
    const all = series.flatMap(x => x.values).filter(fin); if (!all.length) { b.append(emptyNote('Chưa có doanh thu và lưu lượng cùng kỳ.')); return; }
    const W = 560, Hh = 290, ml = 70, mr = 14, mt = 14, mb = 40; const hi = Math.max(...all) * 1.1, lo = Math.min(...all) * .9;
    const sy = v => Hh - mb - (v - lo) / (hi - lo) * (Hh - mb - mt), cw = (W - ml - mr) / per.length, x = i => ml + i * cw + cw / 2;
    const mag = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4))), stp = [1, 2, 5, 10].map(k => k * mag).find(k => (hi - lo) / k <= 6) || mag * 10; const yt = []; for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) yt.push(v);
    b.insertAdjacentHTML('beforeend', `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Doanh thu bình quân mỗi lượt xe">${yt.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${sy(v)}" y2="${sy(v)}" class="xb-g-grid"/><text x="${ml - 6}" y="${sy(v) + 3}" text-anchor="end" class="xb-g-ax">${nf(v, 0)}</text>`).join('')}${per.map((k, i) => `<text x="${x(i)}" y="${Hh - mb + 16}" text-anchor="middle" class="xb-g-ax">${esc(H.lab(k, st.ap))}</text>`).join('')}
      ${series.map(s => { const pts = s.values.map((v, i) => fin(v) ? [x(i), sy(v), v, i] : null); const segs = []; let cur = []; pts.forEach(p => { if (p) cur.push(p); else { if (cur.length) segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur); return segs.map(sg => `<path d="${sg.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('')}" fill="none" stroke="${s.color}" stroke-width="2.4"/>`).join('') + pts.filter(Boolean).map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${s.color}" data-xbtip="${esc(`<b>${esc(s.name)}</b><span><em>${esc(H.lab(per[p[3]], st.ap))}:</em> ${nf(p[2], 0)} đồng/lượt</span>`)}"/>`).join(''); }).join('')}</svg>`);
    caption(b, 'Doanh thu bình quân thực tế trên mỗi lượt ghi nhận, không phải mức phí niêm yết của một loại xe. Chỉ tiêu thay đổi theo biểu giá, cơ cấu loại xe, quãng đường, miễn giảm, vé tháng và vé quý.');
  }

  const wrapDraw = () => { drawRev(); drawTrf(); drawHeat(); drawAvg(); };
  onChange(wrapDraw); wrapDraw();
  const holder = el('div', 'xb-group'); holder.append(s);
  const upd = () => { s.hidden = cRev.hidden && cTrf.hidden && cHeat.hidden && cAvg.hidden; };
  onChange(upd); upd();
  return holder;
});

/* ===== 4.1 Lưu lượng xe theo dự án (mỗi dự án một đường, không cộng gộp) ===== */
XdBot.register('trafficline', 5, X => {
  const {D, el, esc, fin, scope, PALETTE, sec, card, segBar, emptyNote, onChange} = X;
  const H = mk(X);
  if (!D.ops.some(o => fin(o.traffic) && (o.type === 'month' || o.type === 'quarter'))) return null;
  const s = sec('4.1', 'Lưu lượng xe theo dự án');
  const c = card('Lưu lượng xe theo dự án'); c.classList.add('xb-wide');
  s.append(c);
  const st = {tp: 'month'}; const TOP = 8, N = {month: 24, quarter: 10};
  const pkey = (y, i, type) => type === 'month' ? y + '-' + String(i).padStart(2, '0') : y + '-Q' + i;
  const nrm = k => String(k).replace(/^(\d{4})Q(\d)$/, '$1-Q$2');
  // Một đường cho một dự án: ưu tiên số cấp dự án; chỉ khi dự án không có số cấp dự án nào thì cộng các trạm, và chỉ ở kỳ mọi trạm từng báo cáo đều có số.
  function series1(p, type) {
    const rows = D.ops.filter(o => o.p === p.id && o.type === type && fin(o.traffic));
    const prj = rows.filter(o => o.scope === 'project'), m = new Map(), used = [];
    if (prj.length) { prj.forEach(o => { const k = nrm(o.per); if (!m.has(k)) { m.set(k, o.traffic); used.push(o); } }); return {m, level: 'project', used}; }
    const stn = rows.filter(o => o.scope === 'station'); if (!stn.length) return null;
    const ids = [...new Set(stn.map(o => o.s || ''))], by = new Map();
    stn.forEach(o => { const k = nrm(o.per); if (!by.has(k)) by.set(k, new Map()); if (!by.get(k).has(o.s || '')) by.get(k).set(o.s || '', o); });
    by.forEach((e, k) => { if (ids.every(i => e.has(i))) { m.set(k, [...e.values()].reduce((t, o) => t + o.traffic, 0)); e.forEach(o => used.push(o)); } });
    return m.size ? {m, level: 'station', n: ids.length, used} : null;
  }
  function build(type) {
    const all = scope().map(p => ({p, r: series1(p, type)})).filter(x => x.r);
    const latest = all.flatMap(x => [...x.r.m.keys()]).sort().pop(); if (!latest) return null;
    const cats = []; let y = +latest.slice(0, 4), i = type === 'month' ? +latest.slice(5, 7) : +latest.slice(-1);
    for (let n = 0; n < N[type]; n++) { cats.unshift(pkey(y, i, type)); i--; if (i < 1) { i = type === 'month' ? 12 : 4; y--; } }
    const rows = all.map(x => ({...x, vals: cats.map(k => x.r.m.has(k) ? x.r.m.get(k) : null)})).filter(x => x.vals.some(fin));
    if (!rows.length) return null;
    const last = x => { for (let j = x.vals.length - 1; j >= 0; j--) if (fin(x.vals[j])) return x.vals[j]; return 0; };
    return {cats, top: rows.slice().sort((a, b) => last(b) - last(a)).slice(0, TOP), total: rows.length};
  }
  const link = id => { const m = D.sources[id]; if (!m) return ''; const t = [m.publisher, m.title].filter(Boolean).join(': ') || id; return m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t); };
  function draw() {
    c.replaceChildren(el('div', 'chart-title', 'Lưu lượng xe theo dự án'));
    const B = {month: build('month'), quarter: build('quarter')};
    const types = ['month', 'quarter'].filter(t => B[t]);
    if (!types.length) { c.append(emptyNote('Chưa có lưu lượng theo tháng hoặc quý cho các dự án đang chọn.')); return; }
    if (!types.includes(st.tp)) st.tp = types[0];
    const type = st.tp, b = B[type], cats = b.cats.map(k => H.lab(k, type));
    c.append(el('div', 'chart-sub', `Nghìn lượt xe qua trạm · ${type === 'month' ? 'theo tháng' : 'theo quý'}, ${cats[0]} – ${cats[cats.length - 1]} · ${b.top.length < b.total ? `${b.top.length} dự án lớn nhất trong ${b.total} dự án có số` : `${b.top.length} dự án`}`));
    if (types.length > 1) { const bar = el('div', 'xb-bar2'); bar.append(segBar(types.map(t => [t, {month: 'Tháng', quarter: 'Quý'}[t]]), type, k => { st.tp = k; draw(); }, 'Kỳ')); c.append(bar); }
    const host = el('div', 'pp-host xb-trline'); host.id = 'xb-trline-' + type; c.append(host);
    const model = {key: 'xdbot-trline-' + type, categories: cats, time: false, series: b.top.map((x, j) => ({name: x.p.name, color: PALETTE[j % PALETTE.length], values: x.vals.map(v => fin(v) ? v / 1000 : null)})), unit: 'nghìn lượt', digits: 0, native: 'line', zeroBase: true};
    if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, 'line'); }); else host.append(emptyNote('Không tải được bộ vẽ biểu đồ.'));
    const srcs = [...new Set(b.top.flatMap(x => x.r.used.map(o => o.m && o.m.src)).filter(Boolean))].map(link).filter(Boolean);
    if (srcs.length) c.append(el('div', 'pw-src', 'Nguồn: ' + srcs.slice(0, 6).join('; ') + (srcs.length > 6 ? ` và ${srcs.length - 6} nguồn khác` : '')));
    const stn = b.top.filter(x => x.r.level === 'station');
    const d = el('details', 'xb-note');
    d.innerHTML = `<summary>Chi tiết</summary><div>Mỗi đường là một dự án, giữ nguyên một phạm vi đo trong cả chuỗi: dùng số cấp dự án nếu dự án có công bố cấp dự án; chỉ khi không có thì cộng các trạm, và chỉ ở kỳ mọi trạm từng báo cáo đều có số. Không cộng số cấp dự án với số cấp trạm. Kỳ thiếu số để trống, không nội suy và không điền 0. Khi có nhiều dự án chỉ hiện ${TOP} dự án có lưu lượng lớn nhất ở kỳ gần nhất, không gộp phần còn lại vì sẽ trộn phạm vi đo. Đây là lượt xe qua trạm thu phí, không phải số phương tiện duy nhất; các dự án khác nhau về số trạm và cách công bố nên so sánh mức tuyệt đối giữa các dự án cần thận trọng.${stn.length ? ' Dự án đang cộng các trạm: ' + stn.map(x => esc(x.p.name) + ' (' + x.r.n + ' trạm)').join('; ') + '.' : ''} Bấm tên dự án ở chú giải để ẩn hoặc hiện đường.</div>`;
    c.append(d);
  }
  onChange(draw); draw();
  const holder = el('div', 'xb-group'); holder.append(s);
  return holder;
});
})();
