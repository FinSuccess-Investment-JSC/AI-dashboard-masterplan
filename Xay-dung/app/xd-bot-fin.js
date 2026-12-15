/* BOT Monitor · 4.5 Cơ cấu vốn và tài trợ dự án, 4.6 Gantt các dự án BOT mới.
   Dấu "—" của nguồn là chưa công bố riêng, không phải 0; không ép tổng khớp; không dùng hạn mức tín dụng thay dư nợ. */
(() => {
'use strict';
if (!window.XdBot || !window.XdBot.register || !window.BOT_DATA) return;

XdBot.register('fin', 30, X => {
  const {S, D, P, el, esc, fin, nf, scope, STATUS, owners, colorOf, PALETTE, sec, card, caption, segBar, emptyNote, tipRows, onChange, sourceOf, NOW_Y, verifyTxt} = X;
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
  let capMode = 'abs', capLayer = 'cur';
  const SEG = [['state', 'Vốn nhà nước', '#c9902c'], ['equity', 'Vốn chủ sở hữu nhà đầu tư', '#1D2678'], ['debtOther', 'Vốn vay và vốn khác', '#2a9fa3'], ['unclass', 'Vốn BOT chưa tách chi tiết', '#8f7bb5']];
  const CAPSEG = {state: ['Vốn nhà nước', '#c9902c'], equity: ['Vốn chủ sở hữu (CSH)', '#1D2678'], debt: ['Vay theo phương án / vay', '#2a9fa3'], bcc: ['Vốn BCC', '#d0684a'], other: ['Vốn khác', '#7aa86a'], debtOther: ['Vay/vốn khác gộp', '#5b7f9e'], investor: ['Vốn nhà đầu tư/BOT – chưa xác minh tách CSH/vay theo phương án này', '#8f7bb5']};
  const LAYERS = [['cur', 'Phương án hiện hành'], ['his', 'Phương án lịch sử'], ['real', 'Vốn đã thực hiện']];
  const caps = () => D.cap || [];
  const srcTxt = r => (r.src || []).map(id => (D.sources && D.sources[id] && D.sources[id].title) || id).join('; ');
  const isoD = v => v == null ? v : String(v).replace(/^before_/, 'trước ').replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1');
  const recRows = r => [['Nguồn', srcTxt(r)], ['Trang/mục', r.loc], ['Ngày công bố', isoD(r.disclosed)], ['Kỳ', isoD(r.periodLabel || r.period || r.planDate)], ['Mức kiểm chứng', verifyTxt ? verifyTxt(r.verify) : r.verify], ['Bản ghi', r.id]];
  const isHis = r => (r.kind === 'financial_plan' || r.kind === 'audit_reported_funding_snapshot') && String(r.use || '').startsWith('historical');
  function capRows() {
    const ids = scope().map(p => p.id), pn = id => (P.get(id) || {}).name || id, out = [];
    if (capLayer === 'cur') {
      scope().forEach(p => {
        const r = caps().find(c => c.p === p.id && c.kind === 'financial_plan' && c.use === 'current_disclosed_plan');
        if (r) out.push({pid: p.id, name: p.name, total: fin(r.total) ? r.total : null, stack: r.stack || [], v: r, rec: r, extra: [['Lớp dữ liệu', 'Phương án hiện hành']]});
        else { const f = latestFin(p.id); if (f && fin(f.total) && SEG.some(([k]) => fin(f[k]))) out.push({pid: p.id, name: p.name, total: f.total, stack: SEG.filter(([k]) => fin(f[k])).map(([k]) => k), v: f, legacy: true, extra: [['Lớp dữ liệu', 'Dữ liệu nền 03/12/2026'], ['Ngày báo cáo', f.date]]}); }
      });
    } else caps().filter(r => ids.includes(r.p) && (capLayer === 'his' ? isHis(r) : r.kind === 'realized_funding_inputs')).forEach(r => {
      const lab = capLayer === 'his' ? [/^\d{4}-\d{2}-\d{2}$/.test(r.periodLabel || r.period || r.planDate || '') ? (r.periodLabel || r.period || r.planDate).split('-').reverse().join('/') : (r.periodLabel || r.period || r.planDate), /pháp nhân cũ|legacy/i.test(r.entity || '') || r.id === 'V08' ? 'pháp nhân cũ' : '', r.id === 'V16' ? 'gồm QL91B' : ''].filter(Boolean).join(' · ') : (r.periodLabel || r.period || '');
      out.push({pid: r.p, name: pn(r.p) + (lab ? ' (' + lab + ')' : ''), total: fin(r.total) ? r.total : null, stack: r.stack || [], v: r, rec: r, extra: [['Lớp dữ liệu', capLayer === 'his' ? 'Phương án lịch sử' : 'DN mô tả là thực tế, đầu vào dự phóng; không phải BCTC kiểm toán']]});
    });
    return out;
  }
  const hasCapLayer = k => { const s = capLayer; capLayer = k; const n = capRows().length; capLayer = s; return n; };
  function drawCap() {
    const b = body(cCap), anyL = LAYERS.some(([k]) => hasCapLayer(k));
    if (!anyL) { cCap.hidden = true; return; } cCap.hidden = false;
    const bar = el('div', 'xb-bar2'); bar.append(segBar(LAYERS, capLayer, k => { capLayer = k; drawCap(); }, 'Lớp dữ liệu'), segBar([['abs', 'Giá trị tuyệt đối'], ['pct', 'Cơ cấu 100%']], capMode, k => { capMode = k; drawCap(); }, 'Hiển thị')); b.append(bar);
    let L = capRows();
    const nullTot = L.filter(r => r.total == null);
    if (capMode === 'pct') L = L.filter(r => r.total != null);
    const sumOf = r => r.stack.reduce((s, k) => s + (fin(r.v[k]) ? r.v[k] : 0), 0), wOf = r => r.total != null ? r.total : sumOf(r);
    setSub(cCap, `Tỷ đồng · ${capLayer === 'cur' ? 'phương án hiện hành của từng dự án; dự án chưa có bản ghi phương án dùng dữ liệu nền 03/12/2026' : capLayer === 'his' ? 'mỗi phiên bản/kỳ công bố một hàng, không cộng chéo với phương án hiện hành' : 'vốn đã thực hiện do doanh nghiệp mô tả; không phải BCTC kiểm toán'} · ${L.length} hàng`);
    if (!L.length) { b.append(emptyNote(capMode === 'pct' ? 'Các bản ghi trong lớp này không nêu tổng mức, không vẽ cơ cấu 100%.' : 'Chưa có dữ liệu ở lớp này cho bộ lọc hiện tại.')); }
    else {
      const max = Math.max(...L.map(wOf)), used = new Set();
      b.insertAdjacentHTML('beforeend', `<div class="xb-hb xb-stk">${L.sort((a, c) => wOf(c) - wOf(a)).map(r => {
        const den = capMode === 'pct' ? r.total : max, rest = r.total != null ? r.total - sumOf(r) : 0;
        const head = `<b>${esc(r.name)}</b>`, tot = r.total != null ? nf(r.total, 0) + ' tỷ đồng' : 'nguồn không nêu tổng';
        const tail = r.rec ? tipRows(recRows(r.rec)) : tipRows([['Nguồn', 'dữ liệu nền 03/12/2026 (bản ghi fin cũ)']]);
        const seg = r.stack.filter(k => fin(r.v[k])).map(k => { const m = CAPSEG[k] || (SEG.find(s => s[0] === k) ? SEG.find(s => s[0] === k).slice(1) : [k, '#999']); used.add(k);
          return `<i style="width:${(r.v[k] / den * 100).toFixed(2)}%;background:${m[1]}" data-xbtip="${esc(head + tipRows([[m[0], nf(r.v[k], 1) + ' tỷ đồng' + (r.total != null ? ' (' + nf(r.v[k] / r.total * 100, 1) + '% tổng)' : '')], ['Tổng mức đầu tư', tot], ...r.extra]) + tail)}"></i>`; }).join('')
          + (rest > 0.5 ? `<i class="xb-rest" style="width:${(rest / den * 100).toFixed(2)}%" data-xbtip="${esc(head + `<span>Phần chưa phân loại chi tiết trong nguồn: ${nf(rest, 0)} tỷ đồng (${nf(rest / r.total * 100, 1)}% tổng mức)</span>` + tail)}"></i>` : '');
        const note = r.total != null && rest < -0.005 ? ' title="Tổng các cấu phần vượt tổng mức do làm tròn trong nguồn, không vẽ phần âm"' : '';
        return `<div class="xb-hb-r" data-pid="${esc(r.pid)}" tabindex="0" role="button"${note}><span class="xb-hb-l">${esc(r.name)}</span><span class="xb-hb-t">${seg}</span><span class="xb-hb-v">${r.total != null ? nf(r.total, 0) : '—'}</span></div>`; }).join('')}</div>
        <div class="xb-leg">${[...used].map(k => { const m = CAPSEG[k] || (SEG.find(s => s[0] === k) ? SEG.find(s => s[0] === k).slice(1) : [k, '#999']); return `<span><i style="background:${m[1]}"></i>${esc(m[0])}</span>`; }).join('')}<span><i class="xb-restsw"></i>Chưa phân loại chi tiết trong nguồn</span></div>`);
      b.querySelector('.xb-hb').addEventListener('click', e => { const r = e.target.closest('[data-pid]'); if (r) X.openPanel(r.dataset.pid, 'cap'); });
    }
    const extra = [];
    if (capMode === 'pct' && nullTot.length) extra.push('Không vẽ cơ cấu 100% cho: ' + nullTot.map(r => r.name).join(', ') + ' (nguồn không nêu tổng).');
    if (capLayer === 'real') extra.push('Doanh nghiệp mô tả là thực tế, là đầu vào dự phóng; không phải BCTC kiểm toán.');
    caption(b, esc('Dấu "—" trong nguồn là chưa công bố riêng, không phải bằng 0. Các lớp dữ liệu tách riêng, không cộng chéo và không so tỷ trọng khác mẫu số. Phần chưa phân loại là chênh lệch giữa tổng mức và các cấu phần đã công bố; số nguồn không bị điều chỉnh để khớp tổng. ' + extra.join(' ')));
  }

  /* ===== bảng bổ sung: hạn mức, số dư tài trợ, vốn điều lệ SPV, khoảng trống ===== */
  const cFac = card('Hạn mức tín dụng và vốn đã góp (không phải dư nợ)'); cFac.classList.add('xb-wide');
  const cBal = card('Số dư các khoản tài trợ tại 31/12/2025'); cBal.classList.add('xb-wide');
  const cChr = card('Vốn điều lệ thực góp của doanh nghiệp dự án HHV (30/09/2026)'); cChr.classList.add('xb-wide');
  const cGap = card('Khoảng trống dữ liệu'); cGap.classList.add('xb-wide');
  s6.append(cFac, cBal, cChr, cGap);
  const pname = id => (P.get(id) || {}).name || id;
  const isNum = c => /^(hơn )?-?[\d.,]+$|^—$/.test(String(c).trim());
  const tbl = (head, rows) => { const numCol = head.map((_, i) => i > 0 && rows.length && rows.every(r => isNum(r[i]))); return `<div class="xb-cap-wrap"><table class="xb-cap-tbl" data-fs-bars="1" data-fs-tl="1"><thead><tr>${head.map((h, i) => `<th${numCol[i] ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${numCol[i] ? ' class="num"' : ''}>${typeof c === 'string' && c.startsWith('<') ? c : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
  const bn = v => fin(v) ? nf(v, 1) : '—';
  const vnD = d => { const v = String(d || ''); let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (m) return `${m[3]}/${m[2]}/${m[1]}`; m = /^(\d{4})-(\d{2})$/.exec(v); return m ? `${m[2]}/${m[1]}` : v; };
  const srcA = id => { const s = D.sources && D.sources[id]; if (!s) return esc(id); const pub = String(s.publisher || s.title || id).split(/[;,]/)[0].replace(/^Công ty CP /, '').trim(); const t = esc(pub + (s.publication_date ? ' · ' + vnD(s.publication_date) : '')); return s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.title || '')}">${t}</a>` : t; };
  const srcCell = r => `<span data-xbtip="${esc(`<b>${esc(pname(r.p))}</b>` + tipRows(recRows(r)))}">${(r.src || []).map(srcA).join('<br>') || '—'}</span>`;
  const inScope = kind => { const ids = scope().map(p => p.id); return caps().filter(r => r.kind === kind && ids.includes(r.p)); };
  function drawFac() {
    const R = inScope('credit_facility'); if (!R.length) { cFac.hidden = true; return; } cFac.hidden = false; const b = body(cFac);
    setSub(cFac, 'Tỷ đồng · hạn mức/hợp đồng tín dụng tại ngày công bố; không phải dư nợ');
    b.insertAdjacentHTML('beforeend', tbl(['Dự án', 'Ngày HĐ/công bố', 'TMĐT tham chiếu cùng nguồn', 'Hạn mức', 'Vốn đã góp', 'Ngân hàng', 'Nguồn'],
      R.map(r => [pname(r.p), vnD(r.creditDate || r.disclosed) || '—', fin(r.totalRef) ? (r.totalQual === 'more_than' ? 'hơn ' : '') + nf(r.totalRef, 1) : '—', bn(r.limit), bn(r.paidEq), Array.isArray(r.lenders) ? r.lenders.join(', ') : (r.lenders || '—'), srcCell(r)])));
    caption(b, esc('Dữ liệu lịch sử theo ngày hợp đồng/công bố, không xác nhận khoản nợ còn đến 2026. Không lấy tổng mức đầu tư trừ hạn mức để suy ra vốn chủ sở hữu hay dư nợ.'));
  }
  function drawBal() {
    const R = inScope('debt_balance'); if (!R.length) { cBal.hidden = true; return; } cBal.hidden = false; const b = body(cBal);
    setSub(cBal, 'Tỷ đồng · số dư tại 31/12/2025, từng khoản tài trợ một cột, không có cột tổng');
    b.insertAdjacentHTML('beforeend', tbl(['Dự án', 'Vay ngân hàng', 'BCC', 'Trái phiếu', 'Nguồn'], R.map(r => [pname(r.p), bn(r.outBank), bn(r.outBcc), bn(r.outBonds), srcCell(r)])));
    const est = caps().find(r => r.kind === 'issuer_estimate' && scope().some(p => p.id === r.p));
    caption(b, esc('BCC và trái phiếu là tài trợ nội bộ trong nhóm CII. ' + (est && fin(est.est) ? `Ước tính BCC Ninh Thuận ${nf(est.est, 3)} tỷ đồng là ước tính của doanh nghiệp, không thuộc số thực tế ở bảng trên.` : '')));
  }
  function drawChr() {
    const R = inScope('spv_paid_charter_capital').filter(r => fin(r.charter)); if (!R.length) { cChr.hidden = true; return; } cChr.hidden = false; const b = body(cChr);
    setSub(cChr, 'Tỷ đồng · vốn điều lệ thực góp, không phải vốn chủ sở hữu theo phương án tài chính');
    const max = Math.max(...R.map(r => r.charter));
    b.insertAdjacentHTML('beforeend', `<div class="xb-hb">${R.sort((a, c) => c.charter - a.charter).map(r => `<div class="xb-hb-r" data-pid="${esc(r.p)}" tabindex="0" role="button"><span class="xb-hb-l">${esc(pname(r.p))}</span><span class="xb-hb-t"><i style="width:${(r.charter / max * 100).toFixed(2)}%;background:#1D2678" data-xbtip="${esc(`<b>${esc(pname(r.p))}</b>` + tipRows([['Vốn điều lệ thực góp', nf(r.charter, 1) + ' tỷ đồng'], ...recRows(r)]))}"></i></span><span class="xb-hb-v">${nf(r.charter, 1)}</span></div>`).join('')}</div>`);
    b.querySelector('.xb-hb').addEventListener('click', e => { const r = e.target.closest('[data-pid]'); if (r) X.openPanel(r.dataset.pid, 'cap'); });
    caption(b, esc(D.charterNote || 'Vốn điều lệ SPV khác vốn chủ sở hữu theo phương án tài chính của dự án.'));
  }
  function drawGap() {
    const G = D.capGaps || []; if (!G.length) { cGap.hidden = true; return; } cGap.hidden = false; const b = body(cGap);
    b.insertAdjacentHTML('beforeend', `<details class="xb-note"><summary>${G.length} khoảng trống dữ liệu về cơ cấu vốn</summary><div><ul class="xb-cap-gaps">${G.map(g => typeof g === 'string' ? `<li>${esc(g)}</li>` : `<li><b>${esc(g.scope || '')}</b>: ${esc(g.status || '')}${g.action ? ` · <span class="xb-na">${esc(g.action)}</span>` : ''}</li>`).join('')}</ul></div></details>`);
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
  const all = () => { drawCap(); drawFac(); drawBal(); drawChr(); drawGap(); drawDebt(); drawSched(); drawDscr(); drawGantt(); s6.hidden = [cCap, cFac, cBal, cChr, cGap, cDebt, cSched, cDscr].every(c => c.hidden); s7.hidden = cGantt.hidden; };
  onChange(all); all();
  holder.append(s6, s7);
  return holder;
});
})();
