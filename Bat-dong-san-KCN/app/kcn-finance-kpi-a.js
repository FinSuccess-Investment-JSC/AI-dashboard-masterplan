/* BĐS KCN · Tài chính ngành › 01: khối 'kpi' (4 ô số) và khối 'a' (Nguồn lợi nhuận). 05/12/2026.
   Đăng ký vào window.KcnFinBlocks (kcn-finance.js dựng theo order). Chỉ mô tả dữ liệu: không nhận định, không chấm điểm.
   Số: window.KCN_FIN (BCTC quý VNDirect finfo) qua engine IndustryFin (ctx.E); doanh thu, giá vốn, lợi nhuận gộp theo mảng từ
   window.KCN_SEG (data/kcn/segments.js, dựng bằng scripts/build_kcn_segments.py từ file thuyết minh BCTC 05/12/2026): chỉ dùng kỳ có
   tổng các dòng khớp doanh thu thuần; mã không có số theo mảng không được gộp vào mảng nào. */
(() => {
'use strict';
const SEPARATE = ['LHG', 'NTC', 'D2D'];

window.KcnFinBlocks = window.KcnFinBlocks || [];

/* ---------- Tính toán dùng chung ---------- */
const sum = a => a.reduce((x, y) => x + y, 0);
const kOf = mode => mode === 'y' ? 1 : 4;
function install(ctx) {
  const {D, E, S, sel, fin, esc, nf, sg, el, qLabel} = ctx;
  const idxOf = mode => mode === 'y' ? ctx.endIdx('y') : S.end;
  const lab = (mode, i) => i == null || i < 0 ? '—' : mode === 'y' ? `năm ${E.years[i]}` : mode === 'ttm' ? `TTM ${qLabel(D.periods[i])}` : qLabel(D.periods[i]);
  const attr = s => esc(s).replace(/\n/g, '&#10;');
  const plain = (v, d = 0) => nf(v, d);

  // Chỉ tiêu dòng chảy/số dư tuyệt đối: tổng cuối kỳ + so cùng kỳ trên cùng tập mã (like-for-like).
  function absKpi(m, mode) {
    const s = sel(), i = idxOf(mode), k = kOf(mode), pv = E.per(m, s, mode), have = s.filter(t => i >= 0 && fin(pv[t][i]));
    const both = have.filter(t => i - k >= 0 && fin(pv[t][i - k]));
    const cur = have.length ? sum(have.map(t => pv[t][i])) : null;
    const c2 = sum(both.map(t => pv[t][i])), p2 = sum(both.map(t => pv[t][i - k]));
    const series = E.total(m, s, mode).values;
    return {i, k, n: s.length, have, both, cur, curL: both.length ? c2 : null, prevL: both.length ? p2 : null, series, mode};
  }
  // Tỷ lệ gộp = tổng tử ÷ tổng mẫu trên tập mã đủ hai vế; số dư cuối kỳ (Q/TTM: cuối quý chốt, Năm: cuối năm).
  function ratioKpi(numMs, denMs, mode) {
    const s = sel(), sm = mode === 'y' ? 'y' : 'q', i = idxOf(mode), k = kOf(mode), all = [...new Set([...numMs, ...denMs])];
    const pv = Object.fromEntries(all.map(m => [m, E.per(m, s, sm)]));
    const val = (ms, t, j) => { if (j < 0) return null; let a = 0; for (const m of ms) { const v = pv[m][t][j]; if (!fin(v)) return null; a += v; } return a; };
    const pairAt = (t, j) => { const a = val(numMs, t, j), b = val(denMs, t, j); return fin(a) && fin(b) ? {a, b} : null; };
    const set = s.filter(t => pairAt(t, i)), both = set.filter(t => pairAt(t, i - k));
    const N = sum(set.map(t => pairAt(t, i).a)), Dn = sum(set.map(t => pairAt(t, i).b));
    const comp = Object.fromEntries(all.map(m => [m, sum(set.map(t => pv[m][t][i]))]));
    const bN = sum(both.map(t => pairAt(t, i).a)), bD = sum(both.map(t => pairAt(t, i).b)), pN = sum(both.map(t => pairAt(t, i - k).a)), pD = sum(both.map(t => pairAt(t, i - k).b));
    const r = set.length && Dn > 0 ? N / Dn : null;
    const delta = both.length && bD > 0 && pD > 0 ? bN / bD - pN / pD : null;
    // chuỗi sparkline: tỷ lệ gộp theo từng kỳ (cùng quy tắc)
    const L = sm === 'y' ? E.years : D.periods;
    const series = L.map((_, j) => { const ts = s.filter(t => pairAt(t, j)); if (!ts.length) return null; const d = sum(ts.map(t => pairAt(t, j).b)); return d > 0 ? sum(ts.map(t => pairAt(t, j).a)) / d : null; });
    return {i, k, n: s.length, set, both, N, D: Dn, r, delta, comp, series, mode};
  }
  const miss = (n, have) => have.length < n ? ` · thiếu: ${esc(sel().filter(t => !have.includes(t)).join(', '))}` : '';

  /* ---------- Khối KPI ---------- */
  function buildKpi() {
    const g = el('section', 'grid kpis pp-kpis pf-kpis pf-kpis4');
    const tile = (label, tip, valHtml, deltaTxt, spk, sub) => `<div class="kpi pp-kpi" title="${attr(tip)}"><div class="label l">${esc(label)} <span class="pf-info" title="${attr(tip)}" aria-label="Định nghĩa">ⓘ</span></div><div class="value v">${valHtml}</div><div class="delta">${deltaTxt}</div>${spk || ''}<div class="sub s">${sub}</div></div>`;
    const nA = (v, d = 0) => nf(v, d);
    ctx.renders.push(() => {
      const mode = S.mode, s = sel(), n = s.length, sep = SEPARATE.filter(t => s.includes(t));
      // (a) LNST cổ đông công ty mẹ
      const a = absKpi('npat_parent', mode);
      const aTip = `LNST thuộc cổ đông công ty mẹ (BCTC hợp nhất, khoản "lợi nhuận sau thuế của cổ đông công ty mẹ").\nDoanh nghiệp chỉ lập BCTC riêng (LHG, NTC, D2D) dùng LNST của BCTC riêng.\nTổng các mã có số kỳ chốt; ${lab(mode, a.i)}.\nSo cùng kỳ: cùng tập mã có số cả hai kỳ (${a.both.length} mã)${fin(a.prevL) ? `; kỳ trước ${nA(a.prevL)} tỷ đ` : ''}; kỳ gốc phải dương mới tính %.`;
      const aG = a.both.length && a.prevL > 0 ? (a.curL / a.prevL - 1) * 100 : null;
      const aDelta = fin(aG) ? `${sg(aG)}% so cùng kỳ` : fin(a.curL) && fin(a.prevL) ? `${sg(a.curL - a.prevL, 0)} tỷ đ so cùng kỳ` : 'so cùng kỳ: —';
      // (b) CFO
      const b = absKpi('cfo', mode);
      const bTip = `Dòng tiền thuần từ hoạt động kinh doanh (CFO, LCTT).\nQuý: số phát sinh trong quý; TTM: tổng 4 quý liền; Năm: số báo cáo năm. LCTT quý công bố thưa nên mã thiếu số kỳ này không được cộng (hiện "—" nếu không mã nào có).\nChi phát triển hạ tầng, tồn kho đất nằm trong CFO nên CFO của doanh nghiệp KCN thường âm khi đang đầu tư quỹ đất.\nSo cùng kỳ: cùng tập ${b.both.length} mã có số cả hai kỳ${fin(b.prevL) ? `, kỳ trước ${nA(b.prevL)} tỷ đ` : ''}.`;
      const bDelta = fin(b.curL) && fin(b.prevL) ? (b.prevL > 0 ? `${sg((b.curL / b.prevL - 1) * 100)}% so cùng kỳ` : `${sg(b.curL - b.prevL, 0)} tỷ đ so cùng kỳ`) : 'so cùng kỳ: —';
      // (c) vốn nằm ở quỹ đất, hạ tầng
      const c = ratioKpi(['inventory', 'wip_lt', 'cip'], ['total_assets'], mode);
      const cTip = `Tỷ trọng vốn nằm ở quỹ đất và hạ tầng = (hàng tồn kho + chi phí SXKD dở dang dài hạn + XDCB dở dang) ÷ tổng tài sản, số dư cuối ${mode === 'y' ? 'năm' : 'quý'}.\nTử số ${nA(c.N)} tỷ đ (tồn kho ${nA(c.comp.inventory)}; dở dang dài hạn ${nA(c.comp.wip_lt)}; XDCB dở dang ${nA(c.comp.cip)}). Mẫu số ${nA(c.D)} tỷ đ. Tỷ lệ gộp trên ${c.set.length} mã đủ cả hai vế.\n0 công bố khác với thiếu số (mã thiếu số không được tính). Hàng tồn kho gồm cả bất động sản đô thị ở doanh nghiệp đa ngành; chưa tách riêng quỹ đất KCN.`;
      // (d) tiền ÷ nợ vay ngắn hạn
      const d = ratioKpi(['cash', 'st_invest'], ['st_debt'], mode);
      const dTip = `Tiền và tiền gửi ngắn hạn ÷ nợ vay ngắn hạn = (tiền và tương đương tiền + đầu tư tài chính ngắn hạn) ÷ nợ vay ngắn hạn, số dư cuối ${mode === 'y' ? 'năm' : 'quý'}.\nTử số ${nA(d.N)} tỷ đ (tiền ${nA(d.comp.cash)}; đầu tư ngắn hạn ${nA(d.comp.st_invest)}). Mẫu số ${nA(d.D)} tỷ đ. Tỷ lệ gộp trên ${d.set.length} mã đủ cả hai vế; mẫu số không dương thì không hiện tỷ lệ.\nNợ vay ngắn hạn đã gồm vay dài hạn đến hạn trả (chỉ tính một lần). Chưa trừ tiền bị hạn chế sử dụng vì nguồn chưa tách khoản này, nên đây chưa phải "tiền khả dụng" đúng nghĩa.`;
      const rDelta = (r, u, dg) => fin(r.delta) ? `${sg(r.delta * (u === 'pp' ? 100 : 1), dg)} ${u === 'pp' ? 'đ.p.' : 'lần'} so cùng kỳ` : 'so cùng kỳ: —';
      const cov = (x, nn) => `${esc(lab(mode, x.i))} · ${x.have ? x.have.length : x.set.length}/${nn} mã có dữ liệu`;
      const sub = (x, tail) => `${cov(x, n)}${tail || ''}`;
      const spkA = ctx.spark(a.series), spkB = ctx.spark(b.series);
      g.innerHTML = [
        tile(`LNST cổ đông công ty mẹ · ${n} mã`, aTip, fin(a.cur) ? `${nA(a.cur)}<small> tỷ đ</small>` : '—', aDelta, spkA, sub(a, sep.length ? ` · ${esc(sep.join(', '))}: BCTC riêng` : '') + miss(n, a.have)),
        tile('Dòng tiền kinh doanh (CFO)', bTip, fin(b.cur) ? `${nA(b.cur)}<small> tỷ đ</small>` : '—', bDelta, spkB, sub(b) + miss(n, b.have)),
        tile('Vốn nằm ở quỹ đất, hạ tầng / tổng tài sản', cTip, fin(c.r) ? `${nA(c.r * 100, 1)}<small> %</small>` : '—', rDelta(c, 'pp', 1), '', `${esc(lab(mode, c.i))} · ${c.set.length}/${n} mã có dữ liệu · ${nA(c.N)} / ${nA(c.D)} tỷ đ`),
        tile('Tiền, tiền gửi ngắn hạn / nợ vay ngắn hạn', dTip, fin(d.r) ? `${nA(d.r, 2)}<small> lần</small>` : '—', rDelta(d, 'x', 2), '', `${esc(lab(mode, d.i))} · ${d.set.length}/${n} mã có dữ liệu · ${nA(d.N)} / ${nA(d.D)} tỷ đ · chưa trừ tiền hạn chế`)
      ].join('');
    });
    return g;
  }

  /* ---------- Khối A: Nguồn lợi nhuận ---------- */
  function buildA() {
    const s = ctx.section('A', 'Lợi nhuận ngành KCN đến từ doanh nghiệp nào, và từ mảng kinh doanh nào?');
    let pick = null;
    // Chart trái: thác nước LNST cổ đông công ty mẹ, kỳ so sánh → kỳ hiện tại
    const c1 = ctx.card('kcn-fin-a-wf', 'Thay đổi LNST cổ đông công ty mẹ: kỳ so sánh đến kỳ hiện tại (tỷ đồng)', 'Mỗi cột là mức đóng góp của một mã (chênh lệch tuyệt đối) · bấm một mã để xem số hai kỳ');
    c1.host.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) { pick = pick === r.dataset.id ? null : r.dataset.id; draw1(); } });
    c1.host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-id]')) { e.preventDefault(); const r = e.target.closest('[data-id]'); pick = pick === r.dataset.id ? null : r.dataset.id; draw1(); } });
    function draw1() {
      const mode = S.mode, st = sel(), i = idxOf(mode), k = kOf(mode), pv = E.per('npat_parent', st, mode);
      const ok = i - k >= 0 ? st.filter(t => fin(pv[t][i]) && fin(pv[t][i - k])) : [], out = st.filter(t => !ok.includes(t));
      if (!ok.length) { c1.host.innerHTML = '<p class="kc-gap">Chưa đủ số hai kỳ để dựng thác nước.</p>'; c1.extra.innerHTML = ''; ctx.foot(c1, `LNST ${lab(mode, i)}`); return; }
      const prev = sum(ok.map(t => pv[t][i - k])), cur = sum(ok.map(t => pv[t][i]));
      const rows = ok.map(t => ({t, p: pv[t][i - k], c: pv[t][i], d: pv[t][i] - pv[t][i - k]})).sort((x, y) => y.d - x.d);
      const dsum = sum(rows.map(r => r.d)), okSum = Math.abs(dsum - (cur - prev)) < 1e-6;
      c1.host.innerHTML = ctx.wf([{l: `LNST ${lab(mode, i - k)}`, v: prev, total: true}, ...rows.map(r => ({l: `${r.t}${pick === r.t ? ' ◂' : ''}`, v: r.d, id: r.t, c: ctx.GC[E.groupOf[r.t]]})), {l: `LNST ${lab(mode, i)}`, v: cur, total: true}], 'tỷ đồng');
      c1.host.dataset.check = okSum ? 'ok' : 'lech';
      const one = pick && rows.find(r => r.t === pick);
      c1.extra.innerHTML = `${one ? `<div class="pf-a-detail"><b>${esc(one.t)}</b> · ${esc(lab(mode, i - k))}: ${plain(one.p)} tỷ đ → ${esc(lab(mode, i))}: ${plain(one.c)} tỷ đ · chênh lệch ${sg(one.d, 0)} tỷ đ${one.p > 0 ? ` (${sg((one.c / one.p - 1) * 100)}%)` : ''}${SEPARATE.includes(one.t) ? ' · BCTC riêng' : ''}</div>` : '<div class="pf-a-detail pf-a-hint">Bấm một mã trên chart để xem số kỳ trước và kỳ hiện tại.</div>'}
        <div class="pf-a-detail pf-a-chk">Tổng ${rows.length} cột đóng góp = ${sg(dsum, 0)} tỷ đ; chênh lệch hai tổng (${plain(cur)} − ${plain(prev)}) = ${sg(cur - prev, 0)} tỷ đ${okSum ? '' : ' · LỆCH, kiểm tra dữ liệu'}.${out.length ? ` Không cộng vì thiếu số một trong hai kỳ: ${esc(out.join(', '))}.` : ''}</div>`;
      ctx.foot(c1, `LNST cổ đông công ty mẹ ${lab(mode, i - k)} → ${lab(mode, i)}; ${ok.length}/${st.length} mã đủ hai kỳ`);
    }
    ctx.renders.push(draw1);

    // Chart phải: doanh thu, giá vốn, lợi nhuận gộp theo mảng (data/kcn/segments.js, dựng từ file BCTC thuyết minh 05/12/2026)
    const SD = window.KCN_SEG || {cats: [], rev_cost: [], balances: []};
    const CATS = SD.cats.filter(c => c.id !== 'adj'), CATID = c => c === 'adj' ? 'other' : c;
    const FAMLAB = k => k[0] === 'Y' ? `Năm ${k.slice(1)}` : k.startsWith('9M') ? `9T/${k.slice(2)}` : k.startsWith('6M') ? `6T/${k.slice(2)}` : `Quý ${k.slice(-1)}/${k.slice(1, 5)}`;
    const famRank = k => (k[0] === 'Y' ? 0 : k[0] === '9' ? 1 : k[0] === '6' ? 2 : 3) * 10000 - Number(k.match(/\d{4}/)[0]);
    const SS = {fam: null, metric: 'rev', view: 'abs'};
    const c2 = ctx.card('kcn-fin-a-seg', 'Doanh thu, giá vốn, lợi nhuận gộp theo mảng kinh doanh (tỷ đồng)', 'Số theo thuyết minh doanh thu, giá vốn của BCTC · mỗi kỳ chỉ dùng khi tổng các dòng khớp doanh thu thuần · mã không có số theo mảng không được gộp vào mảng nào');
    const segBody = el('div', 'pf-seg-body');
    c2.host.append(segBody);
    const sumCat = items => { const o = {}; (items || []).forEach(i => { if (i.add) { const c = CATID(i.cat); o[c] = (o[c] || 0) + i.v; } }); return o; };
    const rowOf = (t, fam) => SD.rev_cost.find(r => r.t === t && r.key === fam && r.rev_status === 'ok');
    const famsFor = st => [...new Set(SD.rev_cost.filter(r => st.includes(r.t) && r.rev_status === 'ok').map(r => r.key))].sort((a, b) => famRank(a) - famRank(b));
    const aggRow = r => ({rev: sumCat(r.rev), cogs: sumCat(r.cogs), revT: r.rev_total, cogsOk: r.cogs_status === 'ok' && r.cogs.length > 0, cogsT: r.cogs_total});
    // Tỷ trọng LN gộp từ tài sản KCN đang khai thác = (đất + nhà xưởng + điện nước, dịch vụ KCN) ÷ tổng LN gộp, trên mã có giá vốn đã đối chiếu tổng
    const kcnShare = (st, fam) => {
        const rows = st.map(t => { const r = rowOf(t, fam); return r ? {t, a: aggRow(r)} : null; }).filter(x => x && x.a.cogsOk);
        if (!rows.length) return null;
        let kcn = 0, tot = 0; const part = {land: 0, factory: 0, util: 0};
        rows.forEach(x => { tot += x.a.revT - x.a.cogsT; ['land', 'factory', 'util'].forEach(c => { const g = (x.a.rev[c] || 0) - (x.a.cogs[c] || 0); kcn += g; part[c] += g; }); });
        return {n: rows.length, tickers: rows.map(x => x.t), kcn, tot, part, r: tot > 0 ? kcn / tot : null};
    };
    function draw2() {
        const st = sel(), fams = famsFor(st);
        if (!SD.rev_cost.length || !fams.length) { segBody.innerHTML = '<p class="kc-gap">Chưa có số doanh thu theo mảng cho các mã đang chọn.</p>'; ctx.foot(c2, 'chưa có số'); return; }
        if (!SS.fam || !fams.includes(SS.fam)) SS.fam = fams[0];
        const fam = SS.fam, have = st.map(t => ({t, r: rowOf(t, fam)})).filter(x => x.r), miss = st.filter(t => !have.some(x => x.t === t));
        const metric = SS.metric, view = SS.view;
        const data = have.map(x => ({t: x.t, r: x.r, a: aggRow(x.r)})).filter(x => metric === 'rev' ? true : metric === 'cogs' ? x.a.cogsOk : x.a.cogsOk);
        const noCogs = have.filter(x => !data.some(d => d.t === x.t)).map(x => x.t);
        const val = (a, c) => metric === 'rev' ? (a.rev[c] || 0) : metric === 'cogs' ? (a.cogs[c] || 0) : (a.rev[c] || 0) - (a.cogs[c] || 0);
        const tot = a => metric === 'rev' ? a.revT : metric === 'cogs' ? a.cogsT : a.revT - a.cogsT;
        const fmt = v => fin(v) ? nf(v, Math.abs(v) < 10 && v !== 0 ? 1 : 0) : '—';
        const used = CATS.filter(c => data.some(d => (d.a.rev[c.id] || 0) !== 0 || (d.a.cogs[c.id] || 0) !== 0));
        const lg = `<div class="pf-seg-lg">${used.map(c => `<span><i style="background:${c.color}"></i>${esc(c.label)}</span>`).join('')}</div>`;
        const ctl = (name, opts, cur, key) => `<div class="pf-seg pf-box${key === 'view' ? ' pf-view' : ''}" role="group" aria-label="${name}">${opts.map(([k, t]) => `<button type="button" data-ctl="${key}" data-k="${esc(k)}" aria-pressed="${String(cur === k)}">${esc(t)}</button>`).join('')}</div>`;
        const ctls = `<div class="pf-ctl pf-seg-ctl">${ctl('Kỳ', fams.map(k => [k, FAMLAB(k)]), fam, 'fam')}${ctl('Chỉ tiêu', [['rev', 'Doanh thu'], ['cogs', 'Giá vốn'], ['gp', 'Lợi nhuận gộp']], metric, 'metric')}${metric === 'gp' ? '' : ctl('Cách xem', [['abs', 'Tuyệt đối'], ['pct', 'Tỷ trọng']], view, 'view')}</div>`;
        let chartHtml = '';
        if (!data.length) chartHtml = `<p class="kc-gap">Không có mã nào đủ ${metric === 'rev' ? 'số' : 'giá vốn đã đối chiếu tổng'} cho ${esc(FAMLAB(fam))}.</p>`;
        else if (metric === 'gp') {
            const sample = {rev: {}, cogs: {}, revT: 0, cogsT: 0};
            data.forEach(d => { CATS.forEach(c => { sample.rev[c.id] = (sample.rev[c.id] || 0) + (d.a.rev[c.id] || 0); sample.cogs[c.id] = (sample.cogs[c.id] || 0) + (d.a.cogs[c.id] || 0); }); sample.revT += d.a.revT; sample.cogsT += d.a.cogsT; });
            const cell = (rv, cg) => { const g = rv - cg; if (!rv && !cg) return '<td class="n kd-na">—</td>'; return `<td class="n${g < 0 ? ' pf-neg' : ''}" title="Doanh thu ${fmt(rv)} − giá vốn ${fmt(cg)}">${g < 0 ? '−' : ''}${fmt(Math.abs(g))}${rv > 0 ? `<small> (${nf(g / rv * 100, 0)}%)</small>` : ''}</td>`; };
            const trs = [...data.map(d => [d.t, d.a, SEPARATE.includes(d.t)]), [`Mẫu ${data.length} mã`, sample, false]].map(([t, a, sp], k, arr) => `<tr${k === arr.length - 1 ? ' class="pf-a-tot"' : ''}><td>${esc(t)}${sp ? ' <small>riêng</small>' : ''}</td>${used.map(c => cell(a.rev[c.id] || 0, a.cogs[c.id] || 0)).join('')}${cell(a.revT, a.cogsT)}</tr>`).join('');
            chartHtml = `<div class="kd-cmp"><table class="pf-table"><thead><tr><th>Mã</th>${used.map(c => `<th title="${esc(c.label)}"><i class="pf-dot" style="background:${c.color}"></i>${esc(c.label)}</th>`).join('')}<th>Tổng lợi nhuận gộp</th></tr></thead><tbody>${trs}</tbody></table></div><div class="pf-unit">tỷ đồng, trong ngoặc là biên lợi nhuận gộp của mảng · lợi nhuận gộp = doanh thu − giá vốn của chính mảng</div>`;
        } else {
            const max = view === 'abs' ? Math.max(...data.map(d => tot(d.a))) : 100;
            const bars = data.map(d => { const T = tot(d.a), parts = used.map(c => ({c, v: Math.max(0, val(d.a, c.id))})).filter(p => p.v > 0), P = parts.reduce((x, y) => x + y.v, 0) || 1;
                const w = p => view === 'abs' ? p.v / max * 100 : p.v / P * 100;
                return `<div class="pf-seg-r"><span class="kd-tk">${esc(d.t)}${SEPARATE.includes(d.t) ? ' <small>riêng</small>' : ''}</span><div class="pf-sbar">${parts.map(p => `<i style="width:${w(p)}%;background:${p.c.color}" title="${esc(p.c.label)}: ${fmt(p.v)} tỷ đ${T > 0 ? ` (${nf(p.v / T * 100, 0)}%)` : ''}"></i>`).join('')}</div><em>${fmt(T)}</em></div>`; }).join('');
            const sm = {}; data.forEach(d => used.forEach(c => { sm[c.id] = (sm[c.id] || 0) + Math.max(0, val(d.a, c.id)); }));
            const ST = data.reduce((x, d) => x + tot(d.a), 0), sparts = used.map(c => ({c, v: sm[c.id] || 0})).filter(p => p.v > 0), SP = sparts.reduce((x, y) => x + y.v, 0) || 1;
            chartHtml = `<div class="pf-seg-liq">${bars}<div class="pf-seg-r pf-seg-s"><span class="kd-tk">Mẫu ${data.length} mã</span><div class="pf-sbar">${sparts.map(p => `<i style="width:${p.v / SP * 100}%;background:${p.c.color}" title="${esc(p.c.label)}: ${fmt(p.v)} tỷ đ${ST > 0 ? ` (${nf(p.v / ST * 100, 0)}%)` : ''}"></i>`).join('')}</div><em>${fmt(ST)}</em></div></div><div class="pf-unit">${view === 'abs' ? 'tỷ đồng, độ dài thanh theo mã lớn nhất' : 'tỷ trọng trong tổng của từng mã (các thanh dài bằng nhau)'} · số bên phải là tổng ${metric === 'rev' ? 'doanh thu thuần' : 'giá vốn'} của mã trong kỳ</div>`;
        }
        // Bảng kiểm: từng dòng thuyết minh xếp vào mảng nào
        const audit = have.map(x => { const r = x.r, rows = [...r.rev.map(i => ({...i, k: 'Doanh thu'})), ...r.cogs.map(i => ({...i, k: 'Giá vốn'}))];
            return `<tr class="pf-a-tot"><td colspan="5">${esc(x.t)} · ${esc(r.scope)} · ${esc(FAMLAB(fam))} · ${r.rev.length} dòng doanh thu cộng = ${fmt(r.rev_sum)} / doanh thu thuần BCTC ${fmt(r.rev_total)}${r.cogs.length ? ` · giá vốn ${fmt(r.cogs_sum)}${r.cogs_status === 'ok' ? ` khớp ${fmt(r.cogs_total)}${r.cogs_check === 'vnd' ? ' (đối chiếu VNDirect)' : ''}` : ' <b>chưa đối chiếu được tổng, không dùng cho lợi nhuận gộp</b>'}` : ' · chưa có giá vốn theo mảng'} · <a href="${esc(r.src.url)}" target="_blank" rel="noopener">${esc((r.src.page || '').split(' · ').pop() || 'BCTC')}</a></td></tr>` + rows.map(i => `<tr><td></td><td>${i.k}</td><td>${esc(i.n)}${i.add ? '' : ' <i>(đã nằm trong dòng khác, không cộng)</i>'}</td><td>${esc((SD.cats.find(c => c.id === CATID(i.cat)) || {}).label || '')}</td><td class="n">${fmt(i.v)}</td></tr>`).join(''); }).join('');
        segBody.innerHTML = `${ctls}${lg}${chartHtml}
          <p class="pf-a-note">${have.length}/${st.length} mã có số theo mảng ${esc(FAMLAB(fam))}${miss.length ? ` · không có: ${esc(miss.join(', '))}` : ''}${noCogs.length && metric !== 'rev' ? ` · chưa đủ giá vốn đã đối chiếu: ${esc(noCogs.join(', '))}` : ''}. Mã thiếu số không được gộp vào mảng nào. ${have.some(x => SEPARATE.includes(x.t)) ? 'LHG, NTC, D2D là BCTC riêng. ' : ''}Mảng xếp theo tên dòng trong thuyết minh (xem bảng kiểm).</p>
          <details class="kd-det"><summary>Bảng kiểm: dòng thuyết minh, mảng được xếp, đối chiếu doanh thu thuần</summary><div class="pf-a-body"><table class="pf-table"><thead><tr><th>Mã</th><th>Loại</th><th>Dòng trong thuyết minh</th><th>Xếp vào mảng</th><th>Tỷ đồng</th></tr></thead><tbody>${audit}</tbody></table></div></details>`;
        ctx.foot(c2, `${FAMLAB(fam)}; tỷ đồng`);
    }
    segBody.addEventListener('click', e => { const b = e.target.closest('button[data-ctl]'); if (!b) return; SS[b.dataset.ctl] = b.dataset.k; draw2(); redrawTiles(); });
    ctx.renders.push(draw2);

    // Hai chỉ tiêu theo mảng
    const nas = el('div', 'grid two g2 pf-g2 pf-nas');
    const tileHtml = (title, tip, valHtml, sub, na) => `<div class="kpi pp-kpi${na ? ' pf-na' : ''}" title="${attr(tip)}"><div class="label l">${esc(title)} <span class="pf-info" title="${attr(tip)}" aria-label="Công thức">ⓘ</span></div><div class="value v">${valHtml}</div><div class="sub s">${sub}</div></div>`;
    const norm = n => n.toLowerCase().replace(/^(doanh thu|giá vốn|lợi nhuận gộp)\s+/, '').replace(/khu công nghiệp/g, 'kcn').replace(/\s+/g, ' ').trim();
    function redrawTiles() {
        const st = sel(), fams = famsFor(st), fam = SS.fam && fams.includes(SS.fam) ? SS.fam : fams[0];
        // (1) Lợi nhuận gộp / ha ghi nhận: chỉ mã có diện tích đã ghi nhận khớp đúng dự án, kỳ với doanh thu và giá vốn của dòng đó
        let ha = null;
        if (fam && fam[0] === 'Y') {
            const items = SD.balances.filter(b => b.g === 4 && st.includes(b.t) && b.period === fam.slice(1)).map(h => {
                const r = rowOf(h.t, fam); if (!r) return null;
                const rv = r.rev.find(i => i.add && norm(i.n).includes('chuyển quyền thuê lại đất')), cg = rv && r.cogs.find(i => i.add && norm(i.n) === norm(rv.n));
                return rv && cg ? {t: h.t, ha: h.v, gp: rv.v - cg.v, rv: rv.v, cg: cg.v, period: h.period} : null;
            }).filter(Boolean);
            if (items.length) ha = {items, gp: items.reduce((x, y) => x + y.gp, 0), ha: items.reduce((x, y) => x + y.ha, 0)};
        }
        const haTip = 'Công thức: lợi nhuận gộp của mảng cho thuê đất KCN trong kỳ ÷ diện tích đã ghi nhận doanh thu trong kỳ (ha).\nChỉ tính mã có diện tích đã ghi nhận khớp đúng dự án và kỳ với doanh thu, giá vốn của chính dòng đó (không dùng diện tích ký MOU, hợp đồng, bàn giao).\nMã không có diện tích không được ước tính từ số toàn doanh nghiệp.';
        const haEl = ha ? tileHtml('Lợi nhuận gộp / ha ghi nhận', haTip, `${nf(ha.gp / ha.ha, 1)}<small> tỷ đ/ha</small>`, `${esc(ha.items.map(i => `${i.t} năm ${i.period}`).join(', '))} · ${ha.items.length}/${st.length} mã có diện tích ghi nhận · ${nf(ha.gp, 0)} tỷ đ / ${nf(ha.ha, 1)} ha (doanh thu ${nf(ha.items[0].rv, 0)} − giá vốn ${nf(ha.items[0].cg, 0)})`, false)
            : tileHtml('Lợi nhuận gộp / ha ghi nhận', haTip, '—', `Chưa đủ dữ liệu: 0/${st.length} mã có diện tích ghi nhận khớp doanh thu, giá vốn cho ${esc(fam ? FAMLAB(fam) : 'kỳ này')} (hiện chỉ có D2D, năm 2025)`, true);
        // (2) Tỷ trọng LN gộp từ tài sản KCN đang khai thác
        const kc = fam ? kcnShare(st, fam) : null;
        const kcTip = 'Công thức: lợi nhuận gộp của các mảng gắn với tài sản KCN đang khai thác (cho thuê đất và hạ tầng, nhà xưởng - kho - văn phòng, điện - nước - xử lý nước thải - dịch vụ KCN) ÷ tổng lợi nhuận gộp của doanh nghiệp.\nBất động sản dân cư, điện phát, thu phí đường bộ, golf, xây lắp, chợ và dòng "khác" không được cộng vào tử số.\nChỉ tính mã có giá vốn theo mảng đã đối chiếu với tổng; tỷ lệ gộp tử ÷ mẫu trên cùng tập mã.';
        const kcEl = kc && kc.r != null ? tileHtml('Tỷ trọng LN gộp từ tài sản KCN đang khai thác', kcTip, `${nf(kc.r * 100, 1)}<small> %</small>`, `${esc(FAMLAB(fam))} · ${kc.n}/${st.length} mã có dữ liệu (${esc(kc.tickers.join(', '))}) · ${nf(kc.kcn, 0)} / ${nf(kc.tot, 0)} tỷ đ · đất & hạ tầng ${nf(kc.part.land, 0)}; nhà xưởng ${nf(kc.part.factory, 0)}; điện nước, dịch vụ ${nf(kc.part.util, 0)}`, false)
            : tileHtml('Tỷ trọng LN gộp từ tài sản KCN đang khai thác', kcTip, '—', `Chưa đủ dữ liệu: 0/${st.length} mã có giá vốn theo mảng đã đối chiếu cho ${esc(fam ? FAMLAB(fam) : 'kỳ này')}`, true);
        nas.innerHTML = haEl + kcEl;
    }
    // 05/12/2026 (người dùng): bỏ hai ô số dưới chart theo mảng (LN gộp/ha, tỷ trọng LN gộp từ tài sản KCN); không gắn vào trang.
    s.append(ctx.grid2(c1, c2));
    return s;
  }
  return {buildKpi, buildA};
}

function style() {
  if (document.getElementById('pf-kpi-a-style')) return;
  const st = document.createElement('style'); st.id = 'pf-kpi-a-style';
  st.textContent = `.pf-kpis.pf-kpis4{grid-template-columns:repeat(4,minmax(0,1fr))!important}@media (max-width:1100px){.pf-kpis.pf-kpis4{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media (max-width:560px){.pf-kpis.pf-kpis4{grid-template-columns:1fr!important}}
.pf-info{display:inline-block;margin-left:2px;color:var(--muted,#7a8399);cursor:help;font-size:12px}.pf-kpis4 .kpi{cursor:help}
.pf-a-detail{margin:6px 0 0;padding:7px 10px;border:1px solid var(--line,#e3e7f0);border-radius:8px;font-size:12.5px;background:var(--card,#fff)}.pf-a-hint,.pf-a-chk{color:var(--muted,#7a8399);font-size:11.5px;border-style:dashed}
.pf-a-det .pf-sum{cursor:pointer}.pf-a-note{margin:8px 0 4px;font-size:12px;color:var(--muted,#7a8399)}.pf-a-body{overflow-x:auto}.pf-a-body td,.pf-a-body th{vertical-align:top}.pf-a-tot td{font-weight:700}
.pf-seg-ctl{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.pf-seg-liq{display:grid;gap:2px;margin:8px 0}.pf-seg-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font:600 11.5px Inter,sans-serif;color:var(--muted,#7a8399)}.pf-seg-lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}.pf-seg-s{font-weight:700;border-top:1.5px solid var(--line,#d6dbe8)}.pf-seg-r{display:grid;grid-template-columns:52px minmax(0,1fr) 64px;gap:10px;align-items:center;font-size:12.5px;padding:4px 0;border-bottom:1px solid var(--line,#eef0f6)}.pf-seg-r em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}.pf-sbar{display:flex;height:14px;border-radius:3px;overflow:hidden;background:#f4f5f9}.pf-sbar i{display:block;height:100%}.pf-neg{color:#b3261e}.pf-dot{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}.pf-seg-body td small,.pf-seg-body th small{font-weight:400;color:var(--muted,#7a8399)}.pf-na{opacity:.85;border-style:dashed}.pf-na .v{color:var(--muted,#7a8399)}.pf-nas{margin-top:10px}`;
  document.head.append(st);
}

let api = null;
const get = ctx => { if (!api) { style(); api = install(ctx); } return api; };
window.KcnFinBlocks.push({id: 'kpi', order: 10, build: ctx => get(ctx).buildKpi()});
window.KcnFinBlocks.push({id: 'a', order: 20, build: ctx => get(ctx).buildA()});
})();
