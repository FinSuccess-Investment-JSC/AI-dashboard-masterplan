/* BĐS KCN · Tài chính ngành › 01: khối 'kpi' (4 ô số) và khối 'a' (Nguồn lợi nhuận). 05/12/2026.
   Đăng ký vào window.KcnFinBlocks (kcn-finance.js dựng theo order). Chỉ mô tả dữ liệu: không nhận định, không chấm điểm.
   Số: window.KCN_FIN (BCTC quý VNDirect finfo) qua engine IndustryFin (ctx.E). Doanh thu theo mảng CHƯA có số trong repo: khối A chỉ
   liệt kê tên mảng và trang thuyết minh (chép từ data/kcn/company-policy.json, kiểm 26/11/2026), không bịa số. */
(() => {
'use strict';
const POLICY_CHECKED = '26/11/2026';
// Mảng kinh doanh trong BCTC kiểm toán (data/kcn/company-policy.json › segments). n = [] nghĩa là BCTC không lập báo cáo bộ phận.
const SEG = {
  KBC: {n: [], note: 'Thuyết minh 4.27, trang 20: chỉ một bộ phận (bất động sản và dịch vụ tiện ích liên quan), không trình bày theo bộ phận'},
  IDC: {n: ['Hoạt động kinh doanh khu công nghiệp', 'Hoạt động kinh doanh điện', 'Hoạt động xây lắp', 'Hoạt động thu phí đường bộ', 'Hoạt động kinh doanh bất động sản', 'Các hoạt động còn lại'], gp: true, p: '2024', ref: 'Thuyết minh 42 Thông tin theo bộ phận, trang 57-58'},
  SZC: {n: ['Cho thuê đất khu công nghiệp và hoạt động khác', 'Golf và nhà hàng', 'Thu phí'], gp: false, p: '2025', ref: 'Thuyết minh 7 Báo cáo bộ phận, trang 46'},
  SIP: {n: ['Cho thuê lại đất và cung cấp tiện ích khu công nghiệp', 'Khác'], gp: false, p: '2025', ref: 'Thuyết minh 36 Thông tin theo bộ phận, trang 55-56'},
  LHG: {n: [], note: 'Thuyết minh 9.3, trang 45: không trình bày báo cáo bộ phận (BCTC riêng)'},
  NTC: {n: [], note: 'Thuyết minh 2.27, trang 19: không lập báo cáo bộ phận; doanh thu và giá vốn nằm ở thuyết minh 24, 25 (BCTC riêng)'},
  D2D: {n: ['Cho thuê đất và hạ tầng khu công nghiệp', 'Kinh doanh bất động sản', 'Các lĩnh vực khác'], gp: false, p: '2025', ref: 'Thuyết minh 6 Báo cáo bộ phận, trang 41-43'},
  TIP: {n: [], note: 'Thuyết minh 2.27, trang 20: không lập báo cáo bộ phận; doanh thu và giá vốn nằm ở thuyết minh 24, 25'},
  BCM: {n: ['Bất động sản và bất động sản đầu tư', 'Xây dựng', 'Thương mại', 'Sản xuất', 'Khác'], gp: false, p: '2025', ref: 'Phụ lục 07, trang 85-86'},
  VGC: {n: ['Bất động sản và xây dựng', 'Kính, gương', 'Sứ, sen vòi, phụ kiện', 'Gạch ốp lát', 'Gạch, ngói đất sét nung', 'Khác'], gp: false, p: '2025', ref: 'Thuyết minh 34, trang 53-54'}
};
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

    // Chart phải: doanh thu theo mảng chưa có số, dựng ở trạng thái thu gọn
    const c2 = ctx.card('kcn-fin-a-seg', 'Doanh thu theo mảng kinh doanh (chưa có số theo mảng)', 'Cột chồng 1 lần / phân bổ / nhà xưởng, kho / điện nước, dịch vụ / khác / chưa phân loại chưa dựng được · mở để xem phần đã có');
    const det = el('details', 'pf-a-det');
    det.innerHTML = '<summary class="pf-sum"></summary><div class="pf-a-body"></div>';
    c2.host.append(det);
    function draw2() {
      const mode = S.mode, st = sel(), i = idxOf(mode), k = kOf(mode), pv = E.per('revenue', st, mode);
      const rec = st.filter(t => i >= 0 && fin(pv[t][i])), segs = st.filter(t => SEG[t]?.n.length);
      det.querySelector('summary').textContent = `Chưa có số doanh thu theo mảng · ${segs.length}/${st.length} mã có tên mảng trong BCTC · mở xem`;
      const trows = st.map(t => { const a = i - k >= 0 ? pv[t][i - k] : null, b = i >= 0 ? pv[t][i] : null; return `<tr><td>${esc(t)}</td><td class="n">${fin(a) ? plain(a) : '—'}</td><td class="n">${fin(b) ? plain(b) : '—'}</td></tr>`; }).join('');
      const both = st.filter(t => i - k >= 0 && fin(pv[t][i]) && fin(pv[t][i - k]));
      const tp = sum(both.map(t => pv[t][i - k])), tc = sum(both.map(t => pv[t][i]));
      const seg = st.map(t => { const g = SEG[t]; if (!g) return `<tr><td>${esc(t)}</td><td colspan="3">chưa có trong company-policy.json</td></tr>`;
        return g.n.length ? `<tr><td>${esc(t)}</td><td>${g.n.map(esc).join('; ')}</td><td>${esc(g.ref)} (năm ${esc(g.p)})</td><td>Doanh thu${g.gp ? ', lợi nhuận gộp' : ', kết quả bộ phận'} từng mảng chưa nhập vào repo; chưa có giá vốn và diện tích theo mảng</td></tr>`
          : `<tr><td>${esc(t)}</td><td><i>Không có báo cáo bộ phận</i></td><td>${esc(g.note)}</td><td>Cần doanh thu và giá vốn theo hoạt động ở thuyết minh doanh thu</td></tr>`; }).join('');
      det.querySelector('.pf-a-body').innerHTML = `<p class="pf-a-note">Chưa có doanh thu theo mảng cho mã nào, nên không vẽ cột chồng và không gộp phần thiếu vào KCN. Đối chiếu duy nhất hiện có là doanh thu thuần (hợp nhất${st.some(t => SEPARATE.includes(t)) ? '; LHG, NTC, D2D là BCTC riêng' : ''}), ${esc(lab(mode, i))}; mã thiếu số không được cộng.</p>
        <table class="pf-table"><thead><tr><th>Mã</th><th>${esc(lab(mode, i - k))}</th><th>${esc(lab(mode, i))}</th></tr></thead><tbody>${trows}<tr class="pf-a-tot"><td>Tổng ${both.length} mã đủ hai kỳ</td><td class="n">${both.length ? plain(tp) : '—'}</td><td class="n">${both.length ? plain(tc) : '—'}</td></tr></tbody></table>
        <p class="pf-a-note">Doanh thu thuần ${esc(lab(mode, i))}: ${rec.length}/${st.length} mã có số. Tên mảng và trang thuyết minh chép từ BCTC kiểm toán (kiểm ${POLICY_CHECKED}):</p>
        <table class="pf-table"><thead><tr><th>Mã</th><th>Mảng trong BCTC</th><th>Căn cứ (thuyết minh, trang)</th><th>Khoản còn thiếu</th></tr></thead><tbody>${seg}</tbody></table>`;
      ctx.foot(c2, `doanh thu thuần ${lab(mode, i)}`);
    }
    ctx.renders.push(draw2);

    // Hai chỉ tiêu chưa đủ dữ liệu
    const na = (title, tip, need) => `<div class="kpi pp-kpi pf-na" title="${attr(tip)}"><div class="label l">${esc(title)} <span class="pf-info" title="${attr(tip)}" aria-label="Công thức">ⓘ</span></div><div class="value v">—</div><div class="sub s">Chưa đủ dữ liệu (cần: ${esc(need)})</div></div>`;
    const nas = el('div', 'grid two g2 pf-g2 pf-nas');
    nas.innerHTML = na('Lợi nhuận gộp / ha ghi nhận', 'Công thức: lợi nhuận gộp từ cho thuê đất KCN trong kỳ ÷ diện tích đất thương phẩm đã ghi nhận doanh thu trong kỳ (ha).\nLợi nhuận gộp = doanh thu − giá vốn của chính mảng cho thuê đất KCN.\nKhông ước tính từ số toàn doanh nghiệp vì doanh thu và giá vốn còn gồm bất động sản đô thị, điện, nước, xây lắp.', 'giá vốn và doanh thu theo mảng cho thuê đất KCN, diện tích ghi nhận theo kỳ')
      + na('Tỷ trọng LN gộp từ tài sản KCN đang khai thác', 'Công thức: lợi nhuận gộp của các mảng gắn với tài sản KCN đang khai thác (cho thuê đất, nhà xưởng, kho, điện nước, dịch vụ) ÷ tổng lợi nhuận gộp toàn doanh nghiệp.\nPhần mảng chưa phân loại hoặc không thuộc KCN không được cộng vào tử số.', 'lợi nhuận gộp theo mảng (một lần, phân bổ, nhà xưởng - kho, điện nước - dịch vụ, khác), phân loại mảng theo mã');
    s.append(ctx.grid2(c1, c2), nas);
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
.pf-na{opacity:.85;border-style:dashed}.pf-na .v{color:var(--muted,#7a8399)}.pf-nas{margin-top:10px}`;
  document.head.append(st);
}

let api = null;
const get = ctx => { if (!api) { style(); api = install(ctx); } return api; };
window.KcnFinBlocks.push({id: 'kpi', order: 10, build: ctx => get(ctx).buildKpi()});
window.KcnFinBlocks.push({id: 'a', order: 20, build: ctx => get(ctx).buildA()});
})();
