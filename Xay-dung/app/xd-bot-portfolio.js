/* BOT Monitor · 4.1 Danh mục dự án (Portfolio Explorer, cơ cấu doanh thu) và 4.3 Thời hạn khai thác (Concession Timeline, bubble). */
(() => {
'use strict';
if (!window.XdBot || !window.XdBot.register || !window.BOT_DATA) return;

/* ===== phép tính chung ===== */
const pctOwn = o => !o ? null : (Number.isFinite(o.econ) ? o.econ : (Number.isFinite(o.direct) || Number.isFinite(o.indirect)) ? (o.direct || 0) + (o.indirect || 0) : null);

function helpers(X) {
  const {S, D, fin, nf, esc, owners, scope, opsByPeriod, periodsOf, STATUS, PALETTE, colorOf} = X;
  const yearsWithRev = () => periodsOf('year').filter(k => /^\d{4}$/.test(k)).sort().reverse();
  // doanh thu năm gần nhất: năm có nhiều dự án (trong tập đang xét) nhất, ưu tiên năm mới
  function revYear(list) {
    let best = null;
    yearsWithRev().forEach(y => { const n = list.filter(p => { const r = opsByPeriod(p.id, 'year').get(y); return r && fin(r.rev); }).length; if (n && (!best || n > best.n)) best = {y, n}; });
    return best && best.y;
  }
  const revOf = (p, y) => { const r = opsByPeriod(p.id, 'year').get(y); return r && fin(r.rev) ? r.rev : null; };
  const trafficOf = (p, y) => { const r = opsByPeriod(p.id, 'year').get(y); return r && fin(r.traffic) ? r.traffic : null; };
  const debtOf = p => { const f = D.fin.filter(x => x.p === p.id && fin(x.out)).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]; return f ? f.out : null; };
  // phần quy thuộc theo tỷ lệ sở hữu: chỉ khi có doanh nghiệp được chọn và có tỷ lệ công bố
  const attrib = p => { if (!S.cos.size) return null; const os = owners(p).filter(o => S.cos.has(o.t)); const ps = os.map(o => pctOwn(o)); return ps.length && ps.every(Number.isFinite) ? Math.max(...ps) / 100 : null; }; // CII qua LGC cùng một chuỗi sở hữu: lấy mức lớn nhất, không cộng
  const coColor = p => { const t = [...S.cos].find(c => owners(p).some(o => o.t === c)) || (owners(p)[0] && owners(p)[0].t); return t ? colorOf(t) : '#6b7486'; };
  const glyph = {tolling: '●', under_construction: '◆', preparing: '○', completed_not_tolling: '◇'};
  const parseT = s => { if (s == null) return null; const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(String(s)); if (!m) return null; return {y: +m[1], dec: +m[1] + (m[2] ? (+m[2] - 1) / 12 : 0), prec: m[3] ? 'day' : m[2] ? 'month' : 'year'}; };
  return {revYear, revOf, trafficOf, debtOf, attrib, coColor, glyph, parseT};
}

/* ===== bộ vẽ thanh ngang dùng chung ===== */
function hbarRows(X, host, rows, o) {
  const {el, esc, nf, S} = X;
  const max = Math.max(...rows.map(r => r.value), 0) || 1;
  const wrap = el('div', 'xb-hb');
  wrap.innerHTML = rows.map(r => `<div class="xb-hb-r${S.sel === r.id ? ' sel' : ''}" data-pid="${esc(r.id)}" tabindex="0" role="button" aria-label="${esc(r.label + ': ' + o.fmt(r.value))}" data-xbtip="${esc(r.tip || '')}">
      <span class="xb-hb-l">${r.glyph ? `<i class="xb-gl" style="color:${r.color}">${r.glyph}</i>` : ''}${esc(r.label)}</span>
      <span class="xb-hb-t"><i style="width:${Math.max(.8, r.value / max * 100).toFixed(2)}%;background:${r.color};${r.dash ? 'opacity:.78' : ''}"></i></span>
      <span class="xb-hb-v">${esc(o.fmt(r.value))}</span></div>`).join('');
  wrap.addEventListener('click', e => { const r = e.target.closest('[data-pid]'); if (r) X.openPanel(r.dataset.pid, 'overview'); });
  wrap.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const r = e.target.closest('[data-pid]'); if (r) { e.preventDefault(); X.openPanel(r.dataset.pid, 'overview'); } });
  host.append(wrap);
  return wrap;
}
const legendStatus = (X) => `<div class="xb-leg">${['tolling', 'under_construction', 'preparing', 'toll_suspended'].map(k => `<span><i style="background:${X.STATUS[k][1]}"></i>${k === 'toll_suspended' ? 'Tạm dừng, chuyển nhượng, hết hạn' : X.STATUS[k][0]}</span>`).join('')}</div>`;

/* ===== 4.1 ===== */
XdBot.register('portfolio', 10, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, DTYPE, REGION, owners, colorOf, sec, card, caption, srcLine, segBar, emptyNote, tipRows, onChange, sourceOf} = X;
  const H = helpers(X);
  const s = sec('4.1', 'Danh mục dự án BOT theo doanh nghiệp');
  const METRICS = [['inv', 'Tổng mức đầu tư'], ['cap', 'Vốn doanh nghiệp tham gia'], ['rev', 'Doanh thu thu phí'], ['traffic', 'Lưu lượng xe'], ['debt', 'Dư nợ dự án']];
  const c1 = card('Danh mục dự án BOT theo chỉ tiêu'); c1.classList.add('xb-wide');
  const bar = el('div', 'xb-bar2'); c1.append(bar);
  const body = el('div'); c1.append(body);
  const unitOf = {inv: 'tỷ đồng', cap: 'tỷ đồng', rev: 'tỷ đồng', traffic: 'triệu lượt', debt: 'tỷ đồng'};
  const c2 = card('Cơ cấu doanh thu thu phí theo dự án'); c2.classList.add('xb-wide');
  const body2 = el('div'); const bar2 = el('div', 'xb-bar2'); c2.append(bar2, body2);
  let mode2 = 'abs';
  s.append(c1, c2);
  function valueOf(p, m, ry) {
    const att = S.view === 'attr' ? H.attrib(p) : null; if (S.view === 'attr' && att == null) return null;
    const k = att == null ? 1 : att;
    if (m === 'inv') return fin(p.inv) ? p.inv * k : null;
    if (m === 'cap') return X.capOf(p);
    if (m === 'rev') { const v = H.revOf(p, ry); return fin(v) ? v * k : null; }
    if (m === 'traffic') { const v = H.trafficOf(p, ry); return fin(v) ? v / 1e6 * k : null; }
    if (m === 'debt') { const v = H.debtOf(p); return fin(v) ? v * k : null; }
    return null;
  }
  function tipOf(p, val, m, ry) {
    const os = owners(p).map(o => `${o.t}${Number.isFinite(pctOwn(o)) ? ' ' + nf(pctOwn(o), 2).replace(/,00$/, '') + '%' : ''}`).join(', ');
    const own = S.cos.size ? owners(p).filter(o => S.cos.has(o.t)) : owners(p);
    const cap = own.filter(o => fin(o.cap)).map(o => `${o.t} ${nf(o.cap, 0)} tỷ đồng`).join(', ');
    const term = p.tollStart || p.tollEnd ? `${p.tollStart || '?'} – ${p.tollEnd || '?'}${p.dtype ? ' (' + DTYPE[p.dtype] + ')' : ''}` : '';
    return `<b>${esc(p.name)}</b>${tipRows([['Doanh nghiệp đầu tư', os], ['Pháp nhân dự án', p.co], ['Tổng mức đầu tư', fin(p.inv) ? nf(p.inv, 0) + ' tỷ đồng (toàn dự án)' : ''], ['Vốn doanh nghiệp tham gia', cap], ['Chiều dài tuyến', fin(p.km) ? nf(p.km, 1) + ' km' : ''], ['Thu phí', term], ['Trạng thái', STATUS[p.status] ? STATUS[p.status][0] : ''], [METRICS.find(x => x[0] === m)[1] + (S.view === 'attr' ? ' (quy thuộc theo tỷ lệ sở hữu)' : ''), nf(val, m === 'traffic' ? 2 : 0) + ' ' + unitOf[m] + (m === 'rev' || m === 'traffic' ? ' · năm ' + ry : '')]])}<span class="xb-src2">${esc(sourceOf(p.m && p.m.inv))}</span>`;
  }
  function draw1() {
    const L = scope(), m = S.metric, ry = H.revYear(L);
    body.replaceChildren(); bar.replaceChildren();
    const mt = METRICS.filter(([k]) => { if (k === 'cap') return L.some(p => fin(X.capOf(p))); if (k === 'rev') return !!ry; if (k === 'traffic') return L.some(p => fin(H.trafficOf(p, ry || ''))); if (k === 'debt') return L.some(p => fin(H.debtOf(p))); return L.some(p => fin(p.inv)); });
    if (!mt.some(x => x[0] === S.metric) && mt.length) S.metric = mt[0][0];
    bar.append(segBar(mt, S.metric, k => { S.metric = k; draw1(); }, 'Chỉ tiêu'));
    const canAttr = S.cos.size > 0 && L.some(p => H.attrib(p) != null);
    if (canAttr) bar.append(segBar([['full', '100% quy mô dự án'], ['attr', 'Quy thuộc theo tỷ lệ sở hữu']], S.view, k => { S.view = k; draw1(); draw2(); }, 'Góc nhìn'));
    else if (S.view === 'attr') S.view = 'full';
    const mm = S.metric;
    const multi = S.cos.size > 1;
    let rows = L.map(p => ({p, v: valueOf(p, mm, ry)})).filter(r => fin(r.v)).sort((a, b) => b.v - a.v)
      .map(({p, v}) => ({id: p.id, label: p.name, value: v, color: multi ? H.coColor(p) : (STATUS[p.status] ? STATUS[p.status][1] : '#8a93a6'), glyph: multi ? H.glyph[p.status] || '■' : '', dash: p.status === 'preparing', tip: tipOf(p, v, mm, ry)}));
    const missing = L.length - rows.length;
    if (!rows.length) { body.append(emptyNote('Chưa có số cho chỉ tiêu này ở nhóm dự án đang chọn.')); return; }
    c1.querySelector('.chart-sub')?.remove();
    c1.querySelector('.chart-title').after(el('div', 'chart-sub', `${METRICS.find(x => x[0] === mm)[1]} (${unitOf[mm]}${mm === 'rev' || mm === 'traffic' ? ', năm ' + ry : ''}) · mỗi thanh một dự án, sắp giảm dần`));
    hbarRows(X, body, rows, {fmt: v => nf(v, mm === 'traffic' ? 1 : 0)});
    body.insertAdjacentHTML('beforeend', multi ? `<div class="xb-leg">${[...S.cos].map(t => `<span><i style="background:${colorOf(t)}"></i>${esc(t)}</span>`).join('')}<span>● thu phí · ◆ đang xây dựng · ○ chuẩn bị · ◇ chưa thu phí · ■ khác</span></div>` : legendStatus(X));
    const notes = [];
    if (missing > 0) notes.push(`${missing} dự án trong bộ lọc chưa có số cho chỉ tiêu này nên không được vẽ.`);
    if (mm === 'inv') notes.push('Tổng mức đầu tư là quy mô toàn dự án, không phải vốn của doanh nghiệp niêm yết.');
    if (mm === 'cap') notes.push('Vốn doanh nghiệp tham gia theo công bố của doanh nghiệp; không dùng để suy ra tỷ lệ sở hữu.');
    if (mm === 'rev') notes.push('Doanh thu thu phí toàn dự án (không phải doanh thu hợp nhất); cơ sở VAT ghi ở chú giải từng dự án.');
    if (mm === 'debt') notes.push('Dư nợ thực tế của dự án tại ngày báo cáo gần nhất; khác với tổng nợ vay hợp nhất của doanh nghiệp.');
    if (S.view === 'attr') notes.push('Quy mô quy thuộc là phép tính phân tích, không đồng nghĩa với doanh thu hợp nhất, lợi nhuận thuộc cổ đông hoặc dòng tiền công ty mẹ nhận được.');
    caption(body, notes.join(' '));
  }
  function draw2() {
    const L = scope(), ry = H.revYear(L); body2.replaceChildren(); bar2.replaceChildren();
    const rows0 = L.map(p => ({p, v: H.revOf(p, ry)})).filter(r => fin(r.v) && r.v > 0);
    if (!rows0.length) { c2.hidden = true; return; } c2.hidden = false;
    const total = rows0.reduce((s, r) => s + r.v, 0), multi = S.cos.size > 1;
    bar2.append(segBar([['abs', 'Doanh thu tuyệt đối'], ['share', 'Tỷ trọng trong danh mục']], mode2, k => { mode2 = k; draw2(); }, 'Hiển thị'));
    c2.querySelector('.chart-sub')?.remove();
    c2.querySelector('.chart-title').after(el('div', 'chart-sub', `Doanh thu thu phí năm ${ry} (tỷ đồng, toàn dự án) · ${rows0.length}/${L.length} dự án có số`));
    const rows = rows0.sort((a, b) => b.v - a.v).map(({p, v}) => ({id: p.id, label: p.name, value: mode2 === 'abs' ? v : v / total * 100, color: multi ? H.coColor(p) : (STATUS[p.status] ? STATUS[p.status][1] : '#8a93a6'), glyph: '', tip: `<b>${esc(p.name)}</b>${tipRows([['Doanh thu thu phí ' + ry, nf(v, 1) + ' tỷ đồng'], ['Tỷ trọng trong danh mục đang chọn', nf(v / total * 100, 1) + '%'], ['Cơ sở', (() => { const r = X.opsByPeriod(p.id, 'year').get(ry); return r ? (r.vat === 'incl_vat' ? 'gồm VAT' : r.vat === 'excl_vat' ? 'chưa VAT' : 'chưa rõ cơ sở VAT') + ' · cấp ' + (r.level === 'project' ? 'dự án' : 'cộng các trạm') : ''; })()]])}`}));
    hbarRows(X, body2, rows, {fmt: v => mode2 === 'abs' ? nf(v, 0) : nf(v, 1) + '%'});
    caption(body2, 'Chỉ gồm dự án có doanh thu công bố; không dùng tổng mức đầu tư thay cho doanh thu. Tỷ trọng tính trong tập dự án đang chọn.');
  }
  onChange(() => { draw1(); draw2(); }); draw1(); draw2();
  return s;
});

/* ===== 4.3 ===== */
XdBot.register('concession', 30, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, DTYPE, owners, colorOf, sec, card, caption, segBar, emptyNote, tipRows, onChange, sourceOf, NOW_Y} = X;
  const H = helpers(X);
  const s = sec('4.3', 'Thời hạn khai thác BOT');
  const c1 = card('Thời hạn khai thác theo dự án'); c1.classList.add('xb-wide');
  const bar = el('div', 'xb-bar2'); const body = el('div'); c1.append(bar, body);
  const c2 = card('Quy mô tài sản theo thời hạn khai thác còn lại'); c2.classList.add('xb-wide');
  const body2 = el('div'); c2.append(body2);
  s.append(c1, c2);
  let sortKey = 'rem';
  const ND = H.parseT;
  function term(p) {
    const a = ND(p.tollStart) || ND(p.opPlan), b = ND(p.tollEnd); if (!a || !b) return null;
    const planned = !ND(p.tollStart) || p.status !== 'tolling';
    return {a, b, planned, rem: Math.max(0, b.dec - NOW_Y), remYearOnly: b.prec === 'year'};
  }
  function draw1() {
    const L = scope(), ry = H.revYear(L), rows = L.map(p => ({p, t: term(p)})).filter(r => r.t);
    bar.replaceChildren(); body.replaceChildren();
    if (!rows.length) { c1.hidden = true; return; } c1.hidden = false;
    bar.append(segBar([['rem', 'Thời hạn còn lại'], ['rev', 'Doanh thu thu phí'], ['inv', 'Tổng mức đầu tư']], sortKey, k => { sortKey = k; draw1(); }, 'Sắp xếp'));
    const val = r => sortKey === 'rem' ? r.t.rem : sortKey === 'rev' ? (H.revOf(r.p, ry) ?? -1) : (r.p.inv ?? -1);
    rows.sort((x, y) => val(y) - val(x));
    const lo = Math.min(...rows.map(r => r.t.a.dec), NOW_Y) - 3, hi = Math.max(...rows.map(r => r.t.b.dec), NOW_Y) + 9, span = hi - lo;
    const W = 1000, LW = 230, TW = W - LW - 20, RH = 30, TOP = 26, Hh = TOP + rows.length * RH + 8;
    const x = v => LW + (v - lo) / span * TW;
    const ticks = []; for (let y = Math.ceil(lo / 5) * 5; y <= hi; y += 5) ticks.push(y);
    const svgRows = rows.map((r, i) => {
      const y0 = TOP + i * RH + 5, h = RH - 10, t = r.t, nowX = x(Math.min(Math.max(NOW_Y, t.a.dec), t.b.dec));
      const segs = [];
      if (t.planned || t.a.dec >= NOW_Y) segs.push(`<rect x="${x(t.a.dec).toFixed(1)}" y="${y0}" width="${(x(t.b.dec) - x(t.a.dec)).toFixed(1)}" height="${h}" rx="4" class="xb-g-plan"/>`);
      else {
        if (nowX > x(t.a.dec)) segs.push(`<rect x="${x(t.a.dec).toFixed(1)}" y="${y0}" width="${(nowX - x(t.a.dec)).toFixed(1)}" height="${h}" rx="4" class="xb-g-done"/>`);
        if (x(t.b.dec) > nowX) segs.push(`<rect x="${nowX.toFixed(1)}" y="${y0}" width="${(x(t.b.dec) - nowX).toFixed(1)}" height="${h}" rx="4" class="xb-g-rem"/>`);
      }
      const remTxt = t.b.dec > NOW_Y ? (t.remYearOnly ? `còn ~${Math.max(0, t.b.y - Math.floor(NOW_Y))} năm` : `còn ${nf(t.rem, 1)} năm`) : 'đã hết hạn';
      const m = p => p.m || {};
      const tip = `<b>${esc(r.p.name)}</b>${tipRows([['Bắt đầu thu phí', (t.planned ? 'dự kiến ' : '') + (r.p.tollStart || r.p.opPlan || '')], ['Kết thúc thu phí', r.p.tollEnd + (r.p.dtype ? ' (' + DTYPE[r.p.dtype] + ')' : '')], ['Còn lại', remTxt + (t.remYearOnly ? ' (chỉ có năm, không có ngày tháng)' : '')], ['Trạng thái', STATUS[r.p.status] ? STATUS[r.p.status][0] : ''], ['Nguồn', sourceOf(m(r.p).tollEnd)]])}`;
      return `<g class="xb-g-row${S.sel === r.p.id ? ' sel' : ''}" data-pid="${esc(r.p.id)}" tabindex="0" role="button" aria-label="${esc(r.p.name)}" data-xbtip="${esc(tip)}">
        <rect x="0" y="${TOP + i * RH}" width="${W}" height="${RH}" class="xb-g-hit"/>
        <text x="${LW - 10}" y="${y0 + h / 2 + 4}" text-anchor="end" class="xb-g-lab">${esc(r.p.name.length > 34 ? r.p.name.slice(0, 33) + '…' : r.p.name)}</text>
        ${segs.join('')}
        <text x="${(x(t.a.dec) - 4).toFixed(1)}" y="${y0 + h / 2 + 3.5}" text-anchor="end" class="xb-g-yr">${t.a.y}</text>
        <text x="${(x(t.b.dec) + 4).toFixed(1)}" y="${y0 + h / 2 + 3.5}" class="xb-g-yr">${t.b.y} · ${remTxt}</text></g>`;
    }).join('');
    body.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Thời hạn khai thác theo dự án BOT">
      ${ticks.map(y => `<line x1="${x(y).toFixed(1)}" x2="${x(y).toFixed(1)}" y1="${TOP - 6}" y2="${Hh - 4}" class="xb-g-grid"/><text x="${x(y).toFixed(1)}" y="12" text-anchor="middle" class="xb-g-ax">${y}</text>`).join('')}
      ${svgRows}
      <line x1="${x(NOW_Y).toFixed(1)}" x2="${x(NOW_Y).toFixed(1)}" y1="${TOP - 8}" y2="${Hh - 4}" class="xb-g-now"/><text x="${(x(NOW_Y) + 4).toFixed(1)}" y="${TOP - 10}" class="xb-g-nowt">hiện tại</text></svg>
      <div class="xb-leg"><span><i style="background:#9aa3b5"></i>Đã khai thác</span><span><i style="background:#1D2678"></i>Còn lại</span><span><i class="xb-dashsw"></i>Dự kiến, dự án chưa vận hành</span><span><i class="xb-nowsw"></i>Hiện tại</span></div>`;
    body.querySelector('svg').addEventListener('click', e => { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); });
    body.querySelector('svg').addEventListener('keydown', e => { if (e.key === 'Enter') { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); } });
    body.querySelector('svg').addEventListener('pointerover', () => {});
    const sub = c1.querySelector('.chart-sub') || c1.querySelector('.chart-title').after(el('div', 'chart-sub', '')) || c1.querySelector('.chart-sub');
    (c1.querySelector('.chart-sub') || sub) && (c1.querySelector('.chart-sub').textContent = `Trục ngang theo năm; mỗi hàng một dự án. Thời hạn lấy theo nguồn ghi ở chú giải; thông tin chỉ có năm thì không tự thêm ngày, tháng · ${rows.length}/${L.length} dự án có đủ mốc`);
  }
  function draw2() {
    const L = scope(), ry = H.revYear(L);
    const pts = L.map(p => ({p, t: term(p), rev: H.revOf(p, ry)})).filter(r => r.t && r.t.b.dec > NOW_Y && fin(r.rev) && fin(r.p.inv));
    body2.replaceChildren();
    if (pts.length < 2) { c2.hidden = true; return; } c2.hidden = false;
    c2.querySelector('.chart-sub')?.remove();
    c2.querySelector('.chart-title').after(el('div', 'chart-sub', `Trục X: số năm thu phí còn lại · Trục Y: doanh thu thu phí năm ${ry} (tỷ đồng) · kích thước: tổng mức đầu tư · ${pts.length}/${L.length} dự án có đủ dữ liệu`));
    const W = 1000, Hh = 360, ml = 60, mr = 20, mt = 16, mb = 40;
    const xmax = Math.max(...pts.map(r => r.t.rem)) * 1.08 || 1, ymax = Math.max(...pts.map(r => r.rev)) * 1.12 || 1, imax = Math.max(...pts.map(r => r.p.inv));
    const sx = v => ml + v / xmax * (W - ml - mr), sy = v => Hh - mb - v / ymax * (Hh - mb - mt), rr = v => 6 + Math.sqrt(v / imax) * 26;
    const xt = []; for (let v = 0; v <= xmax; v += xmax > 25 ? 5 : 2) xt.push(v);
    const yt = []; const ys = (() => { const m = ymax, mag = Math.pow(10, Math.floor(Math.log10(m / 4))); return [1, 2, 5, 10].map(k => k * mag).find(k => m / k <= 6) || mag * 10; })(); for (let v = 0; v <= ymax; v += ys) yt.push(v);
    const multi = true;
    body2.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Doanh thu thu phí so với thời hạn khai thác còn lại">
      ${xt.map(v => `<line x1="${sx(v)}" x2="${sx(v)}" y1="${mt}" y2="${Hh - mb}" class="xb-g-grid"/><text x="${sx(v)}" y="${Hh - mb + 16}" text-anchor="middle" class="xb-g-ax">${nf(v, 0)}</text>`).join('')}
      ${yt.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${sy(v)}" y2="${sy(v)}" class="xb-g-grid"/><text x="${ml - 6}" y="${sy(v) + 3}" text-anchor="end" class="xb-g-ax">${nf(v, 0)}</text>`).join('')}
      <text x="${(ml + W - mr) / 2}" y="${Hh - 4}" text-anchor="middle" class="xb-g-ax">Số năm thu phí còn lại</text>
      <text transform="translate(12 ${(mt + Hh - mb) / 2}) rotate(-90)" text-anchor="middle" class="xb-g-ax">Doanh thu thu phí (tỷ đồng)</text>
      ${pts.sort((a, b) => b.p.inv - a.p.inv).map(r => `<circle cx="${sx(r.t.rem).toFixed(1)}" cy="${sy(r.rev).toFixed(1)}" r="${rr(r.p.inv).toFixed(1)}" fill="${H.coColor(r.p)}" fill-opacity=".62" stroke="${H.coColor(r.p)}" stroke-width="1.5" class="xb-bub${S.sel === r.p.id ? ' sel' : ''}" data-pid="${esc(r.p.id)}" tabindex="0" role="button" aria-label="${esc(r.p.name)}" data-xbtip="${esc(`<b>${esc(r.p.name)}</b>${tipRows([['Còn lại', nf(r.t.rem, 1) + ' năm'], ['Doanh thu thu phí ' + ry, nf(r.rev, 1) + ' tỷ đồng'], ['Tổng mức đầu tư', nf(r.p.inv, 0) + ' tỷ đồng (toàn dự án)'], ['Doanh nghiệp', X.owners(r.p).map(o => o.t).join(', ')]])}`)}"/>`).join('')}
      </svg><div class="xb-leg">${[...new Set(pts.map(r => X.owners(r.p)[0] && X.owners(r.p)[0].t).filter(Boolean))].map(t => `<span><i style="background:${colorOf(t)}"></i>${esc(t)}</span>`).join('')}</div>`;
    body2.querySelector('svg').addEventListener('click', e => { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); });
    caption(body2, 'Mỗi bóng một dự án, màu theo doanh nghiệp niêm yết sở hữu chính; chỉ gồm dự án đang khai thác có đủ doanh thu, tổng mức đầu tư và thời hạn kết thúc thu phí.');
  }
  onChange(() => { draw1(); draw2(); }); draw1(); draw2();
  return s;
});
})();
