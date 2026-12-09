/* BOT Monitor · 4.5 Cơ cấu vốn và tài trợ dự án, 4.6 Gantt các dự án BOT mới.
   Dấu "—" của nguồn là chưa công bố riêng, không phải 0; không ép tổng khớp; không dùng hạn mức tín dụng thay dư nợ. */
(() => {
'use strict';
if (!window.XdBot || !window.XdBot.register || !window.BOT_DATA) return;

XdBot.register('fin', 30, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, owners, colorOf, PALETTE, sec, card, caption, segBar, emptyNote, tipRows, onChange, sourceOf, NOW_Y} = X;
  const latestFin = pid => D.fin.filter(x => x.p === pid).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const setSub = (c, t) => { c.querySelector('.chart-sub')?.remove(); c.querySelector('.chart-title').after(el('div', 'chart-sub', t)); };
  const body = c => { let b = c.querySelector(':scope > .xb-body'); if (!b) { b = el('div', 'xb-body'); c.append(b); } b.replaceChildren(); return b; };
  const holder = el('div', 'xb-group');

  /* ===== 4.6 ===== */
  const s6 = sec('4.3', 'Cơ cấu vốn đầu tư và dư nợ BOT');
  const cCap = card('Cơ cấu nguồn vốn từng dự án'); cCap.classList.add('xb-wide');
  const cDebt = card('Dư nợ vay theo từng dự án'); cDebt.classList.add('xb-half');
  const cSched = card('Lịch trả nợ dự án'); cSched.classList.add('xb-half');
  const cDscr = card('DSCR từng dự án'); cDscr.classList.add('xb-half');
  const row6 = el('div', 'xb-two'); row6.append(cDebt, cSched, cDscr);
  s6.append(cCap, row6);
  let capMode = 'abs';
  const SEG = [['state', 'Vốn nhà nước', '#c9902c'], ['equity', 'Vốn chủ sở hữu nhà đầu tư', '#1D2678'], ['debtOther', 'Vốn vay và vốn khác', '#2a9fa3'], ['unclass', 'Vốn BOT chưa tách chi tiết', '#8f7bb5']];
  function drawCap() {
    const L = scope().map(p => ({p, f: latestFin(p.id)})).filter(x => x.f && fin(x.f.total) && SEG.some(([k]) => fin(x.f[k]))), b = body(cCap);
    if (!L.length) { cCap.hidden = true; return; } cCap.hidden = false;
    const bar = el('div', 'xb-bar2'); bar.append(segBar([['abs', 'Giá trị tuyệt đối'], ['pct', 'Cơ cấu 100%']], capMode, k => { capMode = k; drawCap(); }, 'Hiển thị')); b.append(bar);
    setSub(cCap, `Tỷ đồng, theo công bố tại ngày báo cáo gần nhất của từng dự án · ${L.length}/${scope().length} dự án có số`);
    const max = Math.max(...L.map(x => x.f.total));
    b.insertAdjacentHTML('beforeend', `<div class="xb-hb xb-stk">${L.sort((a, c) => c.f.total - a.f.total).map(({p, f}) => { const known = SEG.reduce((s, [k]) => s + (fin(f[k]) ? f[k] : 0), 0), rest = f.total - known; const den = capMode === 'pct' ? f.total : max;
      const seg = SEG.filter(([k]) => fin(f[k])).map(([k, t, c]) => `<i style="width:${(f[k] / den * 100).toFixed(2)}%;background:${c}" data-xbtip="${esc(`<b>${esc(p.name)}</b>${tipRows([[t, nf(f[k], 0) + ' tỷ đồng (' + nf(f[k] / f.total * 100, 1) + '% tổng mức)'], ['Tổng mức đầu tư', nf(f.total, 0) + ' tỷ đồng'], ['Ngày báo cáo', f.date]])}`)}"></i>`).join('') + (rest > 0.5 ? `<i class="xb-rest" style="width:${(rest / den * 100).toFixed(2)}%" data-xbtip="${esc(`<b>${esc(p.name)}</b><span>Phần chưa phân loại chi tiết trong nguồn: ${nf(rest, 0)} tỷ đồng (${nf(rest / f.total * 100, 1)}% tổng mức)</span>`)}"></i>` : '');
      return `<div class="xb-hb-r" data-pid="${esc(p.id)}" tabindex="0" role="button"><span class="xb-hb-l">${esc(p.name)}</span><span class="xb-hb-t">${seg}</span><span class="xb-hb-v">${nf(f.total, 0)}</span></div>`; }).join('')}</div>
      <div class="xb-leg">${SEG.map(([, t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span><i class="xb-restsw"></i>Chưa phân loại chi tiết trong nguồn</span></div>`);
    b.querySelector('.xb-hb').addEventListener('click', e => { const r = e.target.closest('[data-pid]'); if (r) X.openPanel(r.dataset.pid, 'cap'); });
    caption(b, 'Dấu "—" trong nguồn là chưa công bố riêng, không phải bằng 0. Phần chưa phân loại là chênh lệch giữa tổng mức đầu tư và các cấu phần đã công bố; số nguồn không bị điều chỉnh để khớp tổng.');
  }
  function drawDebt() {
    const L = scope(), b = body(cDebt), dates = [...new Set(D.fin.filter(f => L.some(p => p.id === f.p) && fin(f.out)).map(f => f.date))].sort();
    if (dates.length < 2) { cDebt.hidden = true; return; } cDebt.hidden = false;
    setSub(cDebt, 'Dư nợ thực tế cuối kỳ (tỷ đồng) theo ngày báo cáo; không dùng hạn mức tín dụng hay tổng vốn vay trong phương án');
    const ps = L.filter(p => D.fin.some(f => f.p === p.id && fin(f.out))); const W = 1000, Hh = 300, ml = 56, mr = 14, mt = 14, mb = 40;
    const tot = dates.map(d => ps.reduce((s, p) => s + (D.fin.find(f => f.p === p.id && f.date === d && fin(f.out))?.out || 0), 0)); const hi = Math.max(...tot) * 1.08, cw = (W - ml - mr) / dates.length, bw = Math.min(60, cw * .6), sy = v => Hh - mb - v / hi * (Hh - mb - mt);
    b.insertAdjacentHTML('beforeend', `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}">${dates.map((d, i) => { let acc = 0; const cx = ml + i * cw + cw / 2; return ps.map((p, j) => { const f = D.fin.find(x => x.p === p.id && x.date === d && fin(x.out)); if (!f) return ''; const y1 = sy(acc + f.out), y0 = sy(acc); acc += f.out; return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${(y0 - y1).toFixed(1)}" fill="${PALETTE[j % PALETTE.length]}" data-xbtip="${esc(`<b>${esc(p.name)}</b><span><em>Dư nợ ${esc(d)}:</em> ${nf(f.out, 0)} tỷ đồng</span>`)}"/>`; }).join('') + `<text x="${cx}" y="${Hh - mb + 16}" text-anchor="middle" class="xb-g-ax">${esc(d)}</text>`; }).join('')}</svg><div class="xb-leg">${ps.map((p, j) => `<span><i style="background:${PALETTE[j % PALETTE.length]}"></i>${esc(p.name)}</span>`).join('')}</div>`);
    caption(b, 'Chỉ dư nợ thực tế tại thời điểm báo cáo; dư nợ đầu kỳ, giải ngân mới và trả nợ gốc hiển thị khi nguồn công bố đủ các mốc.');
  }
  function drawSched() {
    const rows = D.sched || []; const L = scope().filter(p => rows.some(r => r.p === p.id));
    if (!L.length) { cSched.hidden = true; return; } cSched.hidden = false; const b = body(cSched);
    const years = [...new Set(rows.filter(r => L.some(p => p.id === r.p)).map(r => r.y))].sort();
    const val = (y, k) => rows.filter(r => r.y === y && L.some(p => p.id === r.p) && fin(r[k])).reduce((s, r) => s + r[k], 0);
    const hi = Math.max(...years.map(y => val(y, 'prin') + val(y, 'int'))) * 1.1 || 1; const W = 1000, Hh = 300, ml = 56, mr = 14, mt = 14, mb = 40, cw = (W - ml - mr) / years.length, bw = Math.min(40, cw * .6), sy = v => Hh - mb - v / hi * (Hh - mb - mt);
    setSub(cSched, 'Nghĩa vụ trả nợ gốc và lãi theo năm (tỷ đồng), theo lịch công bố');
    b.insertAdjacentHTML('beforeend', `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}">${years.map((y, i) => { const cx = ml + i * cw + cw / 2, a = val(y, 'prin'), c = val(y, 'int'); return `<rect x="${cx - bw / 2}" y="${sy(a)}" width="${bw}" height="${sy(0) - sy(a)}" fill="#a8842c"/><rect x="${cx - bw / 2}" y="${sy(a + c)}" width="${bw}" height="${sy(a) - sy(a + c)}" fill="#d9c28a"/><text x="${cx}" y="${Hh - mb + 16}" text-anchor="middle" class="xb-g-ax">${y}</text>`; }).join('')}</svg><div class="xb-leg"><span><i style="background:#a8842c"></i>Nợ gốc</span><span><i style="background:#d9c28a"></i>Lãi vay</span></div>`);
  }
  function drawDscr() {
    const L = scope().map(p => ({p, f: D.fin.filter(x => x.p === p.id && fin(x.dscr)).sort((a, c) => String(c.date).localeCompare(String(a.date)))[0]})).filter(x => x.f);
    if (!L.length) { cDscr.hidden = true; return; } cDscr.hidden = false; const b = body(cDscr);
    setSub(cDscr, 'DSCR = dòng tiền phục vụ trả nợ (CFADS) ÷ nghĩa vụ trả gốc và lãi trong kỳ');
    const max = Math.max(2, ...L.map(x => x.f.dscr)) * 1.05;
    b.insertAdjacentHTML('beforeend', `<div class="xb-bullet">${L.map(({p, f}) => `<div class="xb-hb-r"><span class="xb-hb-l">${esc(p.name)}</span><span class="xb-hb-t xb-bt"><i style="width:${(f.dscr / max * 100).toFixed(1)}%;background:#1D2678"></i><u style="left:${(1 / max * 100).toFixed(1)}%"></u></span><span class="xb-hb-v">${nf(f.dscr, 2)}x</span></div>`).join('')}</div>`);
  }

  /* ===== 4.6: một Gantt các dự án BOT mới ===== */
  const s7 = sec('4.4', 'Dự án BOT mới: khi nào vào khai thác, vòng đời kinh tế đến khi nào');
  const cGantt = card('Thi công và vòng đời khai thác dự kiến của các dự án BOT mới'); cGantt.classList.add('xb-wide');
  s7.append(cGantt);
  const PT = s => { const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(String(s || '')); return m ? {y: +m[1], dec: +m[1] + (m[2] ? (+m[2] - 1) / 12 : 0), prec: m[3] ? 'day' : m[2] ? 'month' : 'year', raw: s} : null; };
  function drawGantt() {
    const rows = (D.gantt || []).map(g => ({g, p: P.get(g.p), b0: PT(g.build && g.build.start), b1: PT(g.build && g.build.end), o0: PT(g.op && g.op.start), o1: PT(g.op && g.op.end)}))
      .filter(r => r.p && scope().some(x => x.id === r.p.id) && (r.b0 || r.b1 || r.o0)).sort((a, c) => (a.o0 ? a.o0.dec : 9999) - (c.o0 ? c.o0.dec : 9999));
    const b = body(cGantt);
    if (!rows.length) { cGantt.hidden = true; return; } cGantt.hidden = false;
    setSub(cGantt, 'Trục ngang theo năm · thanh vàng: thi công · thanh xanh nét đứt: thời gian khai thác dự kiến (vòng đời kinh tế) · dự án chưa vận hành, không dự báo doanh thu');
    const all = rows.flatMap(r => [r.b0, r.b1, r.o0, r.o1].filter(Boolean).map(v => v.dec));
    const lo = Math.floor(Math.min(...all, NOW_Y) - 5), hi = Math.ceil(Math.max(...all, NOW_Y) + 3); // chừa chỗ bên trái cho nhãn ngày khởi công, không đè tên dự án
    const W = 1000, LW = 250, RW = 175, TW = W - LW - RW, RH = 62, TOP = 30, Hh = TOP + rows.length * RH + 6;
    const x = v => LW + (v - lo) / (hi - lo) * TW;
    const step = hi - lo > 22 ? 5 : 2, ticks = []; for (let y = Math.ceil(lo / step) * step; y <= hi; y += step) ticks.push(y);
    const fmtD = t => t ? (t.prec === 'year' ? String(t.y) : t.prec === 'month' ? `${String(+t.raw.slice(5, 7)).padStart(2, '0')}/${t.y}` : `${t.raw.slice(8, 10)}/${t.raw.slice(5, 7)}/${t.y}`) : '';
    const life = r => r.o0 && r.o1 ? Math.round((r.o1.dec - r.o0.dec) * 10) / 10 : null;
    const svgRows = rows.map((r, i) => {
      const y0 = TOP + i * RH, ym = y0 + RH / 2, own = X.owners(r.p).map(o => o.t).join(', ');
      const g = r.g, segs = [];
      // thi công: phần đã diễn ra (xám đặc, chỉ khi có ngày khởi công thực tế), phần kế hoạch (vàng nét đứt)
      if (r.b1) {
        const bs = r.b0 ? r.b0.dec : null;
        if (bs != null && g.build.start_actual && bs < NOW_Y) { const e = Math.min(r.b1.dec, NOW_Y); segs.push(`<rect x="${x(bs).toFixed(1)}" y="${ym - 20}" width="${Math.max(2, x(e) - x(bs)).toFixed(1)}" height="16" rx="3" class="xb-g-done"/>`); if (r.b1.dec > NOW_Y) segs.push(`<rect x="${x(NOW_Y).toFixed(1)}" y="${ym - 20}" width="${(x(r.b1.dec) - x(NOW_Y)).toFixed(1)}" height="16" rx="3" class="xb-g-plan"/>`); }
        else if (bs != null) segs.push(`<rect x="${x(bs).toFixed(1)}" y="${ym - 20}" width="${(x(r.b1.dec) - x(bs)).toFixed(1)}" height="16" rx="3" class="xb-g-plan"/>`);
        else segs.push(`<path d="M${x(r.b1.dec).toFixed(1)} ${ym - 22} l7 10 l-7 10 l-7 -10 z" class="xb-g-ms"/>`);
        segs.push(`<text x="${(x(r.b1.dec) + (bs == null ? 12 : 5)).toFixed(1)}" y="${ym - 8}" class="xb-g-yr">hoàn thành ${esc(fmtD(r.b1))}${g.build.start_actual ? '' : ' (kế hoạch)'}</text>`);
        if (bs != null) segs.push(`<text x="${(x(bs) - 5).toFixed(1)}" y="${ym - 8}" text-anchor="end" class="xb-g-yr">${esc(fmtD(r.b0))}</text>`);
      }
      // khai thác: từ ngày bắt đầu thu phí đến hết thời hạn (dự kiến)
      if (r.o0) {
        if (r.o1) segs.push(`<rect x="${x(r.o0.dec).toFixed(1)}" y="${ym + 4}" width="${(x(r.o1.dec) - x(r.o0.dec)).toFixed(1)}" height="16" rx="3" class="xb-g-op"/><text x="${(x(r.o1.dec) + 5).toFixed(1)}" y="${ym + 16}" class="xb-g-yr">hết ${esc(fmtD(r.o1))}${life(r) ? ' · ~' + nf(life(r), 0) + ' năm khai thác' : ''}</text>`);
        else segs.push(`<path d="M${x(r.o0.dec).toFixed(1)} ${ym + 2} l7 10 l-7 10 l-7 -10 z" fill="#2a9fa3"/><text x="${(x(r.o0.dec) + 12).toFixed(1)}" y="${ym + 16}" class="xb-g-yr">thời hạn thu phí chưa công bố</text>`);
        segs.push(`<text x="${(x(r.o0.dec) - 5).toFixed(1)}" y="${ym + 16}" text-anchor="end" class="xb-g-yr">${r.o1 ? 'thu phí từ ' : 'thu phí dự kiến '}${esc(fmtD(r.o0))}</text>`);
      }
      const tip = `<b>${esc(r.p.name)}</b>${tipRows([['Doanh nghiệp', own], ['Tổng mức đầu tư', fin(r.p.inv) ? nf(r.p.inv, 0) + ' tỷ đồng (toàn dự án)' : ''], ['Khởi công', r.b0 ? fmtD(r.b0) + (g.build.start_actual ? '' : ' (kế hoạch)') : 'chưa công bố'], ['Hoàn thành dự kiến', fmtD(r.b1)], ['Bắt đầu thu phí dự kiến', fmtD(r.o0)], ['Kết thúc thu phí dự kiến', r.o1 ? fmtD(r.o1) : 'chưa công bố'], ['Nguồn', g.source]])}`;
      return `<g class="xb-g-row${S.sel === r.p.id ? ' sel' : ''}" data-pid="${esc(r.p.id)}" tabindex="0" role="button" data-xbtip="${esc(tip)}"><rect x="0" y="${y0}" width="${W}" height="${RH}" class="xb-g-hit"/><line x1="0" x2="${W}" y1="${y0 + RH}" y2="${y0 + RH}" class="xb-g-grid"/>
        <text x="${LW - 12}" y="${ym - 3}" text-anchor="end" class="xb-g-lab">${esc(r.p.name.length > 36 ? r.p.name.slice(0, 35) + '…' : r.p.name)}</text>
        <text x="${LW - 12}" y="${ym + 12}" text-anchor="end" class="xb-g-yr">${esc(own)}${fin(r.p.inv) ? ' · ' + nf(r.p.inv, 0) + ' tỷ đồng' : ''}</text>${segs.join('')}</g>`;
    }).join('');
    b.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Thi công và thời gian khai thác dự kiến của các dự án BOT mới">${ticks.map(y => `<line x1="${x(y).toFixed(1)}" x2="${x(y).toFixed(1)}" y1="${TOP - 6}" y2="${Hh - 4}" class="xb-g-grid"/><text x="${x(y).toFixed(1)}" y="14" text-anchor="middle" class="xb-g-ax">${y}</text>`).join('')}${svgRows}<line x1="${x(NOW_Y).toFixed(1)}" x2="${x(NOW_Y).toFixed(1)}" y1="${TOP - 8}" y2="${Hh - 4}" class="xb-g-now"/><text x="${(x(NOW_Y) + 4).toFixed(1)}" y="${TOP - 10}" class="xb-g-nowt">hiện tại</text></svg>
      <div class="xb-leg"><span><i style="background:#9aa3b5"></i>Thi công đã diễn ra</span><span><i class="xb-dashsw"></i>Thi công theo kế hoạch</span><span><i class="xb-opsw"></i>Khai thác dự kiến (vòng đời kinh tế)</span><span><i class="xb-nowsw"></i>Hiện tại</span></div>`;
    b.querySelector('svg').addEventListener('click', e => { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); });
    b.querySelector('svg').addEventListener('keydown', e => { if (e.key === 'Enter') { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); } });
    caption(b, 'Mốc ngày theo kế hoạch và công bố của doanh nghiệp, chỉ có năm thì không tự thêm ngày, tháng. Thời hạn khai thác là kế hoạch, không phải doanh thu hay hiệu quả đầu tư dự báo. Nguồn từng dự án ở chú giải khi rê chuột.');
  }
  const all = () => { drawCap(); drawDebt(); drawSched(); drawDscr(); drawGantt(); s6.hidden = [cCap, cDebt, cSched, cDscr].every(c => c.hidden); s7.hidden = cGantt.hidden; };
  onChange(all); all();
  holder.append(s6, s7);
  return holder;
});
})();
