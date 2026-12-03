/* BOT Monitor · 4.6 Cơ cấu vốn và tài trợ dự án, 4.7 Danh mục dự án BOT mới.
   Dấu "—" của nguồn là chưa công bố riêng, không phải 0; không ép tổng khớp; không dùng hạn mức tín dụng thay dư nợ. */
(() => {
'use strict';
if (!window.XdBot || !window.XdBot.register || !window.BOT_DATA) return;

XdBot.register('fin', 50, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, owners, colorOf, PALETTE, sec, card, caption, segBar, emptyNote, tipRows, onChange, sourceOf, NOW_Y} = X;
  const latestFin = pid => D.fin.filter(x => x.p === pid).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const setSub = (c, t) => { c.querySelector('.chart-sub')?.remove(); c.querySelector('.chart-title').after(el('div', 'chart-sub', t)); };
  const body = c => { let b = c.querySelector(':scope > .xb-body'); if (!b) { b = el('div', 'xb-body'); c.append(b); } b.replaceChildren(); return b; };
  const holder = el('div', 'xb-group');

  /* ===== 4.6 ===== */
  const s6 = sec('4.6', 'Cơ cấu vốn đầu tư và dư nợ BOT');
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

  /* ===== 4.7 ===== */
  const s7 = sec('4.7', 'Danh mục dự án BOT mới');
  const cPipe = card('Quy mô đầu tư các dự án BOT mới'); cPipe.classList.add('xb-wide');
  const cGantt = card('Tiến độ triển khai và thời điểm khai thác'); cGantt.classList.add('xb-wide');
  const cMile = card('Các mốc bổ sung tài sản thu phí trong tương lai'); cMile.classList.add('xb-wide');
  s7.append(cPipe, cGantt, cMile);
  const PST = {contract_signed: ['Đã ký hợp đồng', '#1D2678'], under_construction: ['Đang thi công', '#c9902c'], proposed: ['Có đề xuất đầu tư', '#7fb6ee'], not_approved: ['Chưa được phê duyệt', '#b9c0d0']};
  const pipeOf = p => (D.pipe || []).find(x => x.p === p.id);
  const pipeStatus = p => { const q = pipeOf(p); if (q && q.status) return q.status; return p.status === 'under_construction' ? 'under_construction' : p.status === 'preparing' ? 'proposed' : p.status === 'completed_not_tolling' ? 'under_construction' : null; };
  let pm = 'inv';
  function drawPipe() {
    const L = scope().filter(p => pipeStatus(p)), b = body(cPipe);
    if (!L.length) { cPipe.hidden = true; return; } cPipe.hidden = false;
    const val = (p, m) => { const q = pipeOf(p) || {}, f = latestFin(p.id) || {}; if (m === 'inv') return fin(p.inv) ? p.inv : null; if (m === 'equity') return fin(f.equity) ? f.equity : null; if (m === 'cap') return X.capOf(p); if (m === 'disb') return fin(q.disb) ? q.disb : null; if (m === 'rest') return fin(p.inv) && fin(q.disb) ? p.inv - q.disb : null; return null; };
    const METR = [['inv', 'Tổng mức đầu tư'], ['equity', 'Vốn chủ sở hữu'], ['cap', 'Vốn doanh nghiệp tham gia'], ['disb', 'Vốn đã giải ngân'], ['rest', 'Vốn đầu tư còn lại']].filter(([k]) => L.some(p => fin(val(p, k))));
    if (!METR.some(x => x[0] === pm)) pm = METR[0][0];
    const bar = el('div', 'xb-bar2'); bar.append(segBar(METR, pm, k => { pm = k; drawPipe(); }, 'Chỉ tiêu')); b.append(bar);
    const rows = L.map(p => ({p, v: val(p, pm), st: pipeStatus(p)})).filter(r => fin(r.v)).sort((a, c) => c.v - a.v); const max = Math.max(...rows.map(r => r.v)) || 1;
    setSub(cPipe, `${METR.find(x => x[0] === pm)[1]} (tỷ đồng) · dự án chưa đưa vào khai thác · ${rows.length}/${L.length} dự án có số`);
    b.insertAdjacentHTML('beforeend', `<div class="xb-hb">${rows.map(r => `<div class="xb-hb-r" data-pid="${esc(r.p.id)}" tabindex="0" role="button" data-xbtip="${esc(`<b>${esc(r.p.name)}</b>${tipRows([['Giai đoạn', PST[r.st][0]], ['Tổng mức đầu tư', fin(r.p.inv) ? nf(r.p.inv, 0) + ' tỷ đồng (toàn dự án)' : ''], ['Doanh nghiệp', owners(r.p).map(o => o.t).join(', ')], ['Bắt đầu thu phí dự kiến', (pipeOf(r.p) || {}).planToll || r.p.opPlan]])}`)}"><span class="xb-hb-l"><i class="xb-gl" style="color:${PST[r.st][1]}">●</i>${esc(r.p.name)}</span><span class="xb-hb-t"><i style="width:${Math.max(.8, r.v / max * 100).toFixed(2)}%;background:${PST[r.st][1]}"></i></span><span class="xb-hb-v">${nf(r.v, 0)}</span></div>`).join('')}</div><div class="xb-leg">${Object.values(PST).map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`);
    b.querySelector('.xb-hb').addEventListener('click', e => { const r = e.target.closest('[data-pid]'); if (r) X.openPanel(r.dataset.pid, 'overview'); });
    const committed = rows.filter(r => ['contract_signed', 'under_construction'].includes(r.st));
    caption(b, `Dự án mới đề xuất hoặc chưa phê duyệt không được cộng vào danh mục đầu tư cam kết${committed.length ? ` (đã ký hoặc đang thi công: ${committed.length} dự án)` : ''}. Tổng mức đầu tư là quy mô toàn dự án; không suy vốn chủ sở hữu doanh nghiệp phải góp từ tổng mức nhân tỷ lệ sở hữu.`);
  }
  function drawGantt() {
    const L = scope().map(p => ({p, q: pipeOf(p) || {}})).filter(x => pipeStatus(x.p) && (x.p.cs || x.q.planDone || x.p.opPlan || x.q.planToll) ), b = body(cGantt);
    const T = s => { const m = /^(\d{4})(?:-(\d{2}))?/.exec(String(s || '')); return m ? +m[1] + (m[2] ? (+m[2] - 1) / 12 : 0) : null; };
    const rows = L.map(x => ({p: x.p, q: x.q, a: T(x.p.cs), b: T(x.q.actDone || x.q.planDone), c: T(x.q.actToll || x.q.planToll || x.p.opPlan), cReal: !!(x.q.actToll), bReal: !!x.q.actDone})).filter(r => [r.a, r.b, r.c].filter(v => v != null).length >= 2);
    if (!rows.length) { cGantt.hidden = true; return; } cGantt.hidden = false;
    setSub(cGantt, 'Mốc ngày thực tế (đặc) và kế hoạch (nét đứt); chỉ vẽ khoảng có hai mốc công bố trở lên');
    const lo = Math.min(...rows.flatMap(r => [r.a, r.b, r.c].filter(v => v != null)), NOW_Y) - .5, hi = Math.max(...rows.flatMap(r => [r.a, r.b, r.c].filter(v => v != null)), NOW_Y) + .6;
    const W = 1000, LW = 230, TW = W - LW - 20, RH = 34, TOP = 26, Hh = TOP + rows.length * RH + 8, x = v => LW + (v - lo) / (hi - lo) * TW; const ticks = []; for (let y = Math.ceil(lo); y <= hi; y++) ticks.push(y);
    b.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Tiến độ dự án BOT mới">${ticks.map(y => `<line x1="${x(y)}" x2="${x(y)}" y1="${TOP - 6}" y2="${Hh - 4}" class="xb-g-grid"/><text x="${x(y)}" y="12" text-anchor="middle" class="xb-g-ax">${y}</text>`).join('')}
      ${rows.map((r, i) => { const y0 = TOP + i * RH + 7, h = RH - 14, segs = []; const mid = [r.a, r.b, r.c];
        if (r.a != null && (r.b != null || r.c != null)) { const e = r.b != null ? r.b : r.c; segs.push(`<rect x="${x(r.a)}" y="${y0}" width="${Math.max(2, x(e) - x(r.a))}" height="${h}" rx="4" class="${r.bReal || e < NOW_Y ? 'xb-g-done' : 'xb-g-plan'}"/>`); }
        if (r.b != null && r.c != null && r.c > r.b) segs.push(`<rect x="${x(r.b)}" y="${y0}" width="${x(r.c) - x(r.b)}" height="${h}" rx="4" class="xb-g-plan"/>`);
        if (r.c != null) segs.push(`<path d="M${x(r.c)} ${y0 - 2} l6 ${h / 2 + 2} l-6 ${h / 2 + 2} l-6 -${h / 2 + 2} z" fill="#2a9fa3"/>`);
        const prog = fin(r.q.prog) ? `${nf(r.q.prog, 1)}%` : ''; return `<g class="xb-g-row" data-pid="${esc(r.p.id)}" tabindex="0" role="button" data-xbtip="${esc(`<b>${esc(r.p.name)}</b>${tipRows([['Khởi công', r.p.cs], ['Hoàn thành', (r.bReal ? '' : 'kế hoạch ') + (r.q.actDone || r.q.planDone || '')], ['Bắt đầu thu phí', (r.cReal ? '' : 'dự kiến ') + (r.q.actToll || r.q.planToll || r.p.opPlan || '')], ['Tỷ lệ hoàn thành thực tế', prog], ['Giải phóng mặt bằng', fin(r.q.site) ? nf(r.q.site, 1) + '%' : '']])}`)}"><rect x="0" y="${TOP + i * RH}" width="${W}" height="${RH}" class="xb-g-hit"/><text x="${LW - 10}" y="${y0 + h / 2 + 4}" text-anchor="end" class="xb-g-lab">${esc(r.p.name.length > 34 ? r.p.name.slice(0, 33) + '…' : r.p.name)}</text>${segs.join('')}${prog ? `<text x="${x(r.a ?? r.b) + 6}" y="${y0 + h / 2 + 4}" class="xb-g-ratio" fill="#fff">${prog}</text>` : ''}</g>`; }).join('')}
      <line x1="${x(NOW_Y)}" x2="${x(NOW_Y)}" y1="${TOP - 8}" y2="${Hh - 4}" class="xb-g-now"/></svg><div class="xb-leg"><span><i style="background:#9aa3b5"></i>Đã diễn ra</span><span><i class="xb-dashsw"></i>Kế hoạch</span><span><i style="background:#2a9fa3;transform:rotate(45deg)"></i>Bắt đầu thu phí</span><span><i class="xb-nowsw"></i>Hiện tại</span></div>`;
    b.querySelector('svg').addEventListener('click', e => { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); });
  }
  function drawMile() {
    const L = scope().filter(p => pipeStatus(p)).map(p => ({p, y: (() => { const q = pipeOf(p) || {}; const m = /^(\d{4})/.exec(String(q.actToll || q.planToll || p.opPlan || '')); return m ? +m[1] : null; })()})).filter(r => r.y), b = body(cMile);
    if (!L.length) { cMile.hidden = true; return; } cMile.hidden = false;
    setSub(cMile, 'Mỗi dự án đặt vào năm dự kiến bắt đầu thu phí · kích thước bóng: tổng mức đầu tư · không dự báo doanh thu dự án chưa vận hành');
    const ys = L.map(r => r.y), lo = Math.min(...ys, Math.floor(NOW_Y)) , hi = Math.max(...ys, Math.floor(NOW_Y)) + 1, imax = Math.max(...L.map(r => r.p.inv || 0), 1); const W = 1000, Hh = 160 + Math.ceil(L.length / 8) * 30, ml = 40, mr = 40, x = v => ml + (v - lo) / (hi - lo) * (W - ml - mr);
    const by = {}; L.forEach(r => { (by[r.y] = by[r.y] || []).push(r); });
    b.innerHTML = `<svg class="xb-svg" viewBox="0 0 ${W} ${Hh}"><line x1="${ml}" x2="${W - mr}" y1="90" y2="90" class="xb-zero"/>${Array.from({length: hi - lo + 1}, (_, i) => lo + i).map(y => `<text x="${x(y)}" y="${Hh - 8}" text-anchor="middle" class="xb-g-ax">${y}</text><line x1="${x(y)}" x2="${x(y)}" y1="80" y2="100" class="xb-g-grid"/>`).join('')}
      ${Object.entries(by).map(([y, rs]) => rs.map((r, i) => { const rad = 7 + Math.sqrt((r.p.inv || 0) / imax) * 20; return `<circle cx="${x(+y)}" cy="${90 - 30 - i * 30}" r="${rad.toFixed(1)}" fill="${colorOf((owners(r.p)[0] || {}).t)}" fill-opacity=".7" stroke="${colorOf((owners(r.p)[0] || {}).t)}" data-pid="${esc(r.p.id)}" tabindex="0" role="button" class="xb-bub" data-xbtip="${esc(`<b>${esc(r.p.name)}</b>${tipRows([['Năm dự kiến thu phí', y], ['Tổng mức đầu tư', fin(r.p.inv) ? nf(r.p.inv, 0) + ' tỷ đồng' : ''], ['Doanh nghiệp', owners(r.p).map(o => o.t).join(', ')]])}`)}"/>`; }).join('')).join('')}</svg>`;
    b.querySelector('svg').addEventListener('click', e => { const g = e.target.closest('[data-pid]'); if (g) X.openPanel(g.dataset.pid, 'overview'); });
  }
  const all = () => { drawCap(); drawDebt(); drawSched(); drawDscr(); drawPipe(); drawGantt(); drawMile(); s6.hidden = [cCap, cDebt, cSched, cDscr].every(c => c.hidden); s7.hidden = [cPipe, cGantt, cMile].every(c => c.hidden); };
  onChange(all); all();
  holder.append(s6, s7);
  return holder;
});
})();
