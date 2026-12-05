/* BĐS KCN · Tài chính ngành › 01: khối D "Nguồn tài trợ và thanh khoản", bảng "So sánh doanh nghiệp", nhóm thu gọn "Chỉ tiêu bổ sung" (05/12/2026).
   Đăng ký qua window.KcnFinBlocks (kcn-finance.js dựng theo order). Chỉ KPI/chart/bảng/định nghĩa, không nhận định đầu tư.
   Quy tắc: tỷ lệ gộp = tổng tử số ÷ tổng mẫu số trên cùng tập mã đủ hai vế; mẫu số ≤ 0 không hiện; không nội suy; null ≠ 0 (ô thiếu hiện "—").
   Cầu nối tiền: số dư đầu + CFO + CFI + CFF + phần dư (tỷ giá, chênh lệch khác) = số dư cuối; 'cash' của BCTC là tiền và tương đương tiền
   (phần dư kiểm được ≈ 0 ở hầu hết mã/kỳ; lệch lớn do phạm vi hợp nhất đổi hoặc trình bày lại, xem bảng kiểm từng mã). */
(() => {
'use strict';
let X = null;
const kit = ctx => X || (X = makeKit(ctx));

function makeKit(ctx) {
  const {D, E, S, fin, esc, nf, el, qLabel, endIdx} = ctx;
  const P = D.periods;
  const itemName = id => (D.items.find(i => i.id === id) || {}).name || id;
  const iEnd = mode => mode === 'y' ? endIdx('y') : S.end;
  const ser = (t, m, mode = S.mode) => E.series(t, m, mode, false, [t]);
  const V = (t, m, mode = S.mode) => { const i = iEnd(mode); return i >= 0 ? (ser(t, m, mode)[i] ?? null) : null; };
  const gather = (t, ms) => { const o = {}, miss = []; ms.forEach(m => { const v = V(t, m); if (fin(v)) o[m] = v; else miss.push(itemName(m)); }); return {o, miss}; };
  const periodLabel = () => S.mode === 'y' ? `năm ${E.years[iEnd('y')] ?? '—'}` : S.mode === 'ttm' ? `TTM đến ${qLabel(P[S.end])}` : qLabel(P[S.end]);
  const stockLabel = () => S.mode === 'y' ? `cuối năm ${E.years[iEnd('y')] ?? '—'}` : `cuối ${qLabel(P[S.end])}`;
  const ratioTxt = (v, d = 2) => fin(v) ? nf(v, d) + '×' : '—';

  // Cầu nối tiền một mã: đầu + CFO + CFI + CFF + phần dư = cuối; chỉ trả về khi đủ cả 5 số.
  function bridge(t) {
    const mode = S.mode, y = mode === 'y', i1 = iEnd(mode), i0 = y ? i1 - 1 : mode === 'ttm' ? S.end - 4 : S.end - 1;
    const miss = [];
    if (i1 < 0 || i0 < 0) return {t, miss: ['kỳ đầu'], ok: false};
    const cash = ser(t, 'cash', y ? 'y' : 'q'), open = cash[i0], close = cash[i1];
    const fl = m => ser(t, m, mode)[i1];
    const cfo = fl('cfo'), cfi = fl('cfi'), cff = fl('cff');
    if (!fin(open)) miss.push(itemName('cash') + ' đầu kỳ'); if (!fin(close)) miss.push(itemName('cash') + ' cuối kỳ');
    [['cfo', cfo], ['cfi', cfi], ['cff', cff]].forEach(([m, v]) => { if (!fin(v)) miss.push(itemName(m)); });
    if (miss.length) return {t, miss, ok: false};
    const fx = close - open - (cfo + cfi + cff), dm = ['capex', 'asset_sale', 'equity_raised', 'borrow', 'repay', 'dividends'], dv = {};
    dm.forEach(m => { dv[m] = fl(m); });
    const det = dm.every(m => fin(dv[m])) ? dv : null;
    return {t, ok: true, open, close, cfo, cfi, cff, fx, det, tol: Math.max(1, .01 * Math.max(Math.abs(open), Math.abs(close)))};
  }

  /* ---------- Bảng so sánh: định nghĩa cột ---------- */
  const NEED = {land: 'doanh thu đất khu công nghiệp ghi nhận một lần và tổng doanh thu theo mảng (BCTC chỉ có doanh thu hợp nhất, chưa có thuyết minh bộ phận)',
    svc: 'doanh thu nhà xưởng, cho thuê lại và dịch vụ KCN theo mảng (BCTC chỉ có doanh thu hợp nhất, chưa có thuyết minh bộ phận)',
    gpha: 'lợi nhuận gộp theo mảng đất và diện tích đất thương phẩm ghi nhận doanh thu trong kỳ (ha)',
    gpasset: 'lợi nhuận gộp theo mảng (tài sản KCN) và tổng lợi nhuận gộp cùng kỳ',
    unyr: 'doanh thu ghi nhận hằng năm từ khoản doanh thu chưa thực hiện (lịch phân bổ theo thuyết minh), chưa có theo kỳ',
    advbk: 'giá trị hợp đồng đã ký chờ bàn giao (backlog), chưa có theo kỳ'};
  const gapCol = (id, label, tip, def) => ({id, label, unit: '', def, kind: 'gap', tip, calc: () => ({v: null, tip: 'Chưa có dữ liệu. Khoản mục còn thiếu: ' + NEED[id] + '.'})});
  const ratioCol = (id, label, unit, sc, tip, ms, nf_, df_, def) => ({id, label, unit, def, kind: 'ratio', sc, d: unit === '%' ? 1 : 2, tip,
    calc: t => { const g = gather(t, ms); if (g.miss.length) return {v: null, tip: 'Thiếu khoản mục: ' + g.miss.join(', ') + '.'};
      const n = nf_(g.o), dd = df_(g.o); if (!fin(n) || !fin(dd)) return {v: null, tip: 'Thiếu số liệu.'};
      if (!(dd > 0)) return {v: null, tip: `Mẫu số không dương (${nf(dd, 1)} tỷ đ) nên không tính tỷ lệ; tử số ${nf(n, 1)} tỷ đ.`};
      return {v: n / dd * sc, n, dd, tip: `Tử số ${nf(n, 1)} tỷ đ ÷ mẫu số ${nf(dd, 1)} tỷ đ`}; }});
  const sumCol = (id, label, tip, ms, f, def) => ({id, label, unit: 'tỷ đ', def, kind: 'sum', d: 0, tip,
    calc: t => { const g = gather(t, ms); if (g.miss.length) return {v: null, tip: 'Thiếu khoản mục: ' + g.miss.join(', ') + '.'}; const v = f(g.o); return {v, tip: fin(v) ? '' : 'Thiếu số liệu.'}; }});
  const inv = o => o.inventory + o.wip_lt + o.cip;
  // CFO/LNST lũy kế 12 quý: quý riêng, thiếu quý nào thì "—"; kỳ chốt là quý cuối của chu kỳ (chế độ Năm: Q4 của năm).
  const cfoNp12 = {id: 'cfonp12', label: 'CFO/LNST lũy kế 12 quý', unit: 'lần', def: false, kind: 'ratio', sc: 1, d: 2,
    tip: 'Tổng CFO 12 quý liền ÷ tổng LNST 12 quý liền (quý riêng, kết thúc ở kỳ chốt; chế độ Năm lấy Q4 của năm). Thiếu một quý CFO hoặc LNST thì không hiện; LNST lũy kế không dương thì không tính tỷ lệ.',
    calc: t => { const e = S.mode === 'y' ? P.indexOf((E.years[iEnd('y')] ?? '') + 'Q4') : S.end; if (e < 11) return {v: null, tip: 'Chưa đủ 12 quý lịch sử.'};
      const c = ser(t, 'cfo', 'q').slice(e - 11, e + 1), n = ser(t, 'npat', 'q').slice(e - 11, e + 1), nc = c.filter(fin).length, nn = n.filter(fin).length;
      if (nc < 12 || nn < 12) return {v: null, tip: `Thiếu quý: CFO có ${nc}/12 quý, LNST có ${nn}/12 quý (${itemName('cfo')} theo quý còn thưa).`};
      const C = c.reduce((a, b) => a + b, 0), N = n.reduce((a, b) => a + b, 0);
      if (!(N > 0)) return {v: null, tip: `LNST lũy kế 12 quý không dương: CFO ${nf(C, 1)} tỷ đ, LNST ${nf(N, 1)} tỷ đ.`};
      return {v: C / N, n: C, dd: N, tip: `CFO 12 quý ${nf(C, 1)} tỷ đ ÷ LNST 12 quý ${nf(N, 1)} tỷ đ`}; }};
  const COLS = [
    gapCol('land', 'Tỷ trọng doanh thu đất ghi nhận một lần (%)', 'Doanh thu đất ghi nhận một lần ÷ tổng doanh thu. Chưa có dữ liệu theo mảng.', true),
    gapCol('svc', 'Tỷ trọng doanh thu nhà xưởng và dịch vụ KCN (%)', 'Doanh thu nhà xưởng, dịch vụ KCN ÷ tổng doanh thu. Chưa có dữ liệu theo mảng.', true),
    sumCol('npat', 'LNST (tỷ đ)', 'Lợi nhuận sau thuế hợp nhất (hoặc riêng với mã chỉ lập BCTC riêng), theo chu kỳ đang chọn.', ['npat'], o => o.npat, true),
    sumCol('cfo', 'CFO (tỷ đ)', 'Lưu chuyển tiền thuần từ hoạt động kinh doanh, theo chu kỳ đang chọn. CFO theo quý của một số mã còn thưa.', ['cfo'], o => o.cfo, true),
    sumCol('adv', 'Khách trả trước (tỷ đ)', 'Người mua trả tiền trước (ngắn hạn), số dư cuối kỳ chốt.', ['adv_customers'], o => o.adv_customers, true),
    sumCol('unearned', 'Doanh thu chưa thực hiện (tỷ đ)', 'Doanh thu chưa thực hiện ngắn hạn + dài hạn, số dư cuối kỳ chốt; thiếu một trong hai thì không hiện.', ['unearned_st', 'unearned_lt'], o => o.unearned_st + o.unearned_lt, true),
    ratioCol('nd_eq', 'Nợ vay ròng/VCSH (lần)', 'lần', 1, 'Nợ vay ròng = nợ vay ngắn + dài hạn − tiền − đầu tư tài chính ngắn hạn, chia VCSH (gồm lợi ích CĐKKS), số dư cuối kỳ chốt. Âm là tiền lớn hơn nợ vay; VCSH không dương thì không hiện.', ['st_debt', 'lt_debt', 'cash', 'st_invest', 'equity'], o => o.st_debt + o.lt_debt - o.cash - o.st_invest, o => o.equity, true),
    ratioCol('inv_ta', '(Tồn kho + CP dở dang DH + XDCB)/tổng tài sản (%)', '%', 100, 'Hàng tồn kho + chi phí SXKD dở dang dài hạn + xây dựng cơ bản dở dang, chia tổng tài sản cuối kỳ chốt: phần tài sản nằm ở quỹ đất, hạ tầng và công trình chưa bàn giao.', ['inventory', 'wip_lt', 'cip', 'total_assets'], inv, o => o.total_assets, false),
    ratioCol('adv_inv', 'Khách trả trước/(tồn kho + CP dở dang DH + XDCB) (lần)', 'lần', 1, 'Người mua trả tiền trước ÷ (hàng tồn kho + CP dở dang dài hạn + XDCB dở dang), số dư cuối kỳ chốt.', ['adv_customers', 'inventory', 'wip_lt', 'cip'], o => o.adv_customers, inv, false),
    cfoNp12,
    ratioCol('cash_st', 'Tiền khả dụng/nợ vay ngắn hạn (lần)', 'lần', 1, '(Tiền và tương đương tiền + đầu tư tài chính ngắn hạn) ÷ nợ vay ngắn hạn (đã gồm vay dài hạn đến hạn); chưa trừ tiền hạn chế sử dụng; nợ vay ngắn hạn không dương thì không hiện. Mốc 1 lần.', ['cash', 'st_invest', 'st_debt'], o => o.cash + o.st_invest, o => o.st_debt, false),
    gapCol('gpha', 'LN gộp/ha ghi nhận (tỷ đ/ha)', 'Lợi nhuận gộp mảng đất ÷ diện tích ghi nhận. Chưa có dữ liệu.', false),
    gapCol('gpasset', 'Tỷ trọng LN gộp từ tài sản KCN (%)', 'LN gộp từ tài sản KCN ÷ tổng LN gộp. Chưa có dữ liệu.', false),
    gapCol('unyr', 'Số năm doanh thu chưa thực hiện quy đổi (năm)', 'Doanh thu chưa thực hiện ÷ doanh thu phân bổ hằng năm. Chưa có dữ liệu.', false),
    gapCol('advbk', 'Tỷ lệ ứng trước hợp đồng chờ bàn giao (%)', 'Tiền khách đã ứng ÷ giá trị hợp đồng chờ bàn giao. Chưa có dữ liệu.', false)
  ];
  const OPT_ORDER = ['inv_ta', 'adv_inv', 'cfonp12', 'cash_st', 'gpha', 'gpasset', 'unyr', 'advbk'];
  return {ctx, V, ser, gather, periodLabel, stockLabel, ratioTxt, bridge, iEnd, COLS, OPT_ORDER, itemName};
}

function style() {
  if (document.getElementById('kd-style')) return;
  const st = document.createElement('style'); st.id = 'kd-style';
  st.textContent = `.kd-i{display:inline-block;margin-left:6px;color:var(--muted,#7a8399);cursor:help;font-weight:600}
.kd-liq{display:grid;gap:6px;margin:8px 0}.kd-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font:600 11.5px Inter,sans-serif;color:var(--muted,#7a8399)}.kd-lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.kd-r{display:grid;grid-template-columns:64px minmax(0,1fr) 170px;gap:10px;align-items:center;font-size:12.5px;padding:3px 0;border-bottom:1px solid var(--line,#eef0f6)}.kd-r.kd-s{font-weight:700;border-top:1.5px solid var(--line,#d6dbe8)}
.kd-tk{font-weight:700}.kd-bars{display:grid;gap:2px}.kd-b{display:flex;align-items:center;gap:6px;height:14px}.kd-b i{display:block;height:11px;border-radius:2px;min-width:1px}.kd-b em{font-style:normal;font-size:11px;font-variant-numeric:tabular-nums;color:var(--ink2,#3b4256);white-space:nowrap}
.kd-g{display:flex;align-items:center;gap:8px}.kd-g b{font-variant-numeric:tabular-nums;min-width:52px;text-align:right}.kd-gt{position:relative;flex:1;height:10px;background:#f4f5f9;border-radius:3px}.kd-gt i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#2a9fa3}.kd-gt u{position:absolute;top:-3px;bottom:-3px;width:0;border-left:2px dashed #861C52}
.kd-na{color:var(--muted,#7a8399)}.kd-chk{margin:6px 0 0;font-size:11.5px;color:var(--muted,#7a8399)}.kd-tab{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0}.kd-tab th,.kd-tab td{padding:4px 8px;border-bottom:1px solid var(--line,#eef0f6);text-align:right;font-variant-numeric:tabular-nums}.kd-tab th:first-child,.kd-tab td:first-child{text-align:left}.kd-tab td.bad{color:#861C52;font-weight:700}
.kd-det{margin-top:8px}.kd-det>summary,.kd-ex>summary,.kd-pick>summary{cursor:pointer;font:600 12.5px Inter,sans-serif;color:var(--ink2,#3b4256);padding:4px 0}
.kd-cmp{overflow-x:auto}.kd-cmp table{width:100%;border-collapse:collapse;font-size:12.5px}.kd-cmp th{position:sticky;top:0;text-align:right;vertical-align:bottom;font:600 11px Inter,sans-serif;color:var(--muted,#7a8399);padding:6px 8px;border-bottom:1px solid var(--line,#e3e7f0);min-width:96px;background:var(--card,#fff)}.kd-cmp th:first-child{text-align:left;min-width:64px}
.kd-cmp th button{all:unset;cursor:pointer;display:inline-block;text-align:right}.kd-cmp th button:focus-visible{outline:2px solid #2938A8}.kd-cmp th .ar{display:inline-block;width:12px;color:#2938A8}
.kd-cmp td{padding:6px 8px;border-bottom:1px solid var(--line,#eef0f6);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.kd-cmp td:first-child{text-align:left;font-weight:700}.kd-cmp td.na{color:var(--muted,#7a8399);cursor:help}.kd-cmp tr.kd-s td{font-weight:700;border-top:1.5px solid var(--line,#d6dbe8)}.kd-cmp td small{display:block;font-weight:500;font-size:10.5px;color:var(--muted,#7a8399)}
.kd-ex{margin-top:14px;border:1px solid var(--line,#e3e7f0);border-radius:12px;padding:6px 12px;background:var(--card,#fff)}.kd-ex[open]{padding-bottom:12px}.kd-ex>summary{font-size:14px}
@media (max-width:640px){.kd-r{grid-template-columns:48px minmax(0,1fr);}.kd-r .kd-g{grid-column:1/-1}}
:root[data-theme=dark] .kd-gt{background:#262c45}`;
  document.head.append(st);
}

/* ---------- Khối D: Nguồn tài trợ và thanh khoản ---------- */
const COLS3 = [['#2a9fa3', 'Tiền khả dụng (tiền + đầu tư tài chính ngắn hạn)'], ['#c98a00', 'Nợ vay ngắn hạn (đến hạn trong 12 tháng)'], ['#1D2678', 'Nợ vay dài hạn còn lại']];
function blockD(ctx) {
  const K = kit(ctx), {D, E, S, sel, fin, esc, nf, sg, el, card, foot, wf, section} = ctx; style();
  const s = section('D', 'Nguồn tài trợ và thanh khoản');
  // (1) Tiền khả dụng so với nợ đến hạn, theo mã
  const c1 = card('kcn-fin-liq-d', 'Tiền khả dụng, nợ đến hạn trong 12 tháng và nợ vay dài hạn còn lại, theo mã (tỷ đồng)', `Số dư cuối kỳ chốt · cột ngang theo mã · tỷ lệ tiền khả dụng/nợ vay ngắn hạn, mốc 1×`);
  const liqTip = 'Tiền khả dụng = tiền và tương đương tiền + đầu tư tài chính ngắn hạn (chưa trừ tiền hạn chế sử dụng, vì BCTC quý chưa tách). Nợ vay ngắn hạn đã gồm vay dài hạn đến hạn nên chỉ tính một lần; nợ vay dài hạn là phần còn lại sau đó. Nợ vay ngắn hạn không dương thì không hiện tỷ lệ.';
  function draw1() {
    const x = sel(), rows = x.map(t => ({t, c: K.V(t, 'cash_all'), sd: K.V(t, 'st_debt'), ld: K.V(t, 'lt_debt')}));
    const okR = r => fin(r.c) && fin(r.sd) && fin(r.ld), ok = rows.filter(okR), mx = Math.max(1, ...ok.flatMap(r => [r.c, r.sd, r.ld]));
    const ratio = r => okR(r) && r.sd > 0 ? r.c / r.sd : null, rs = ok.map(ratio).filter(fin), top = Math.max(2, Math.ceil(Math.max(0, ...rs)));
    const pool = ok.filter(r => r.sd > 0), pr = pool.length ? pool.reduce((a, r) => a + r.c, 0) / pool.reduce((a, r) => a + r.sd, 0) : null;
    const miss = r => [!fin(r.c) && 'tiền hoặc đầu tư tài chính ngắn hạn', !fin(r.sd) && K.itemName('st_debt'), !fin(r.ld) && K.itemName('lt_debt')].filter(Boolean).join(', ');
    const bars = r => [r.c, r.sd, r.ld].map((v, k) => `<div class="kd-b"><i style="width:${fin(v) ? Math.max(0, v) / mx * 70 : 0}%;background:${COLS3[k][0]}"></i><em>${nf(v)}</em></div>`).join('');
    const gauge = v => `<div class="kd-g"><b>${K.ratioTxt(v)}</b><div class="kd-gt" title="Mốc 1× (tiền khả dụng bằng nợ vay ngắn hạn)">${fin(v) ? `<i style="width:${Math.min(100, Math.max(0, v) / top * 100)}%"></i>` : ''}<u style="left:${100 / top}%"></u></div></div>`;
    c1.host.innerHTML = `<div class="kd-liq"><div class="kd-lg">${COLS3.map(c => `<span><i style="background:${c[0]}"></i>${c[1]}</span>`).join('')}<span><i style="background:#861C52"></i>Mốc 1×</span></div>
      <div class="kd-r kd-h"><span></span><span class="kd-na">Số dư ${esc(K.stockLabel())}, tỷ đ</span><span class="kd-na">Tiền khả dụng/nợ vay NH<span class="kd-i" title="${esc(liqTip)}">ⓘ</span></span></div>
      ${rows.map(r => `<div class="kd-r"><span class="kd-tk">${esc(r.t)}</span>${okR(r) ? `<div class="kd-bars">${bars(r)}</div>${ratio(r) != null ? gauge(ratio(r)) : `<span class="kd-na" title="Nợ vay ngắn hạn không dương: không hiện tỷ lệ">—</span>`}` : `<span class="kd-na" title="Thiếu: ${esc(miss(r))}">— chưa có số liệu kỳ này</span><span></span>`}</div>`).join('')}
      <div class="kd-r kd-s"><span class="kd-tk">Mẫu</span>${ok.length ? `<div class="kd-bars">${bars({c: ok.reduce((a, r) => a + r.c, 0), sd: ok.reduce((a, r) => a + r.sd, 0), ld: ok.reduce((a, r) => a + r.ld, 0)})}</div>${gauge(pr)}` : '<span class="kd-na">—</span><span></span>'}</div></div>
      <p class="kd-chk">${ok.length}/${x.length} mã có đủ ba số dư${pool.length !== ok.length ? `; tỷ lệ gộp trên ${pool.length} mã có nợ vay ngắn hạn dương` : ''}. Tỷ lệ mẫu = tổng tiền khả dụng ÷ tổng nợ vay ngắn hạn trên cùng tập mã.</p>`;
    foot(c1, `Số dư ${K.stockLabel()}; tiền khả dụng chưa trừ tiền hạn chế sử dụng`);
  }
  ctx.renders.push(draw1);

  // (2) Waterfall biến động tiền
  const c2 = card('kcn-fin-cashbridge-d', 'Biến động tiền và tương đương tiền của mẫu đang chọn (tỷ đồng)', 'Số dư đầu kỳ + dòng tiền kinh doanh, đầu tư, tài chính + ảnh hưởng tỷ giá và phần dư = số dư cuối kỳ');
  const detBox = el('details', 'kd-det'); detBox.innerHTML = '<summary>Chi tiết đầu tư, vay/trả nợ, cổ tức và kiểm cầu nối từng mã</summary><div class="kd-det-b"></div>'; c2.extra.append(detBox);
  function draw2() {
    const x = sel(), B = x.map(t => K.bridge(t)), A = B.filter(b => b.ok), n = x.length, sum = f => A.reduce((a, b) => a + f(b), 0);
    const per = S.mode === 'q' ? `quý ${ctx.qLabel(D.periods[S.end])}` : S.mode === 'ttm' ? `4 quý đến ${ctx.qLabel(D.periods[S.end])}` : `năm ${E.years[K.iEnd('y')] ?? '—'}`;
    if (!A.length) { c2.host.innerHTML = `<p class="kd-na">Chưa mã nào đủ số dư tiền hai đầu kỳ và cả ba dòng tiền cho ${esc(per)} (0/${n} mã).</p>`; detBox.querySelector('.kd-det-b').innerHTML = ''; foot(c2, `${per}; 0/${n} mã có dữ liệu`); return; }
    const o = sum(b => b.open), cfo = sum(b => b.cfo), cfi = sum(b => b.cfi), cff = sum(b => b.cff), fx = sum(b => b.fx), cl = sum(b => b.close);
    const steps = [{l: 'Số dư tiền đầu kỳ', v: o, total: true}, {l: 'Dòng tiền kinh doanh (CFO)', v: cfo}, {l: 'Dòng tiền đầu tư (CFI)', v: cfi}, {l: 'Dòng tiền tài chính (CFF)', v: cff}, {l: 'Tỷ giá và phần dư', v: fx}, {l: 'Số dư tiền cuối kỳ', v: cl, total: true}];
    const miss = B.filter(b => !b.ok);
    c2.host.innerHTML = `${wf(steps, 'tỷ đồng · ' + per)}<p class="kd-chk"><b>${A.length}/${n} mã có dữ liệu</b>${miss.length ? ` · bỏ qua (thiếu ${esc(miss.map(b => b.t + ': ' + b.miss.join(', ')).join('; '))})` : ''}. Chỉ cộng các mã có đủ CFO, CFI, CFF và số dư tiền đầu, cuối kỳ; không nội suy kỳ thiếu. Kiểm: ${nf(o, 1)} ${sg(cfo, 1)} ${sg(cfi, 1)} ${sg(cff, 1)} ${sg(fx, 1)} = ${nf(o + cfo + cfi + cff + fx, 1)} (số cuối ${nf(cl, 1)}).</p>`;
    // Chi tiết
    const bad = A.filter(b => Math.abs(b.fx) > b.tol), dA = A.filter(b => b.det), dS = m => dA.reduce((a, b) => a + b.det[m], 0);
    let h = '';
    if (dA.length) {
      const cfiD = dA.reduce((a, b) => a + b.cfi, 0), cffD = dA.reduce((a, b) => a + b.cff, 0);
      const stI = [{l: 'Chi mua sắm, xây dựng TSCĐ (CAPEX)', v: -dS('capex')}, {l: 'Thu thanh lý TSCĐ', v: dS('asset_sale')}, {l: 'Đầu tư tài chính và khoản khác', v: cfiD + dS('capex') - dS('asset_sale')}, {l: 'Dòng tiền đầu tư', v: cfiD, total: true}];
      const stF = [{l: 'Vốn góp, phát hành cổ phiếu', v: dS('equity_raised')}, {l: 'Tiền vay nhận được', v: dS('borrow')}, {l: 'Trả nợ gốc vay', v: -dS('repay')}, {l: 'Cổ tức đã trả', v: -dS('dividends')}, {l: 'Khoản khác', v: cffD - dS('equity_raised') - dS('borrow') + dS('repay') + dS('dividends')}, {l: 'Dòng tiền tài chính', v: cffD, total: true}];
      h += `<h4 class="pf-h4">Dòng tiền đầu tư</h4>${wf(stI, 'tỷ đồng · ' + per)}<h4 class="pf-h4">Dòng tiền tài chính</h4>${wf(stF, 'tỷ đồng · ' + per)}<p class="kd-chk">${dA.length}/${A.length} mã có đủ các dòng chi tiết; khoản "khác" là phần dư so với tổng dòng tiền đầu tư hoặc tài chính của BCTC.</p>`;
    } else h += '<p class="kd-na">Chưa mã nào đủ các dòng chi tiết (CAPEX, thanh lý, vốn góp, vay, trả nợ, cổ tức) cho kỳ này.</p>';
    h += `<h4 class="pf-h4">Kiểm cầu nối từng mã</h4><table class="kd-tab"><thead><tr><th>Mã</th><th>Đầu kỳ</th><th>CFO</th><th>CFI</th><th>CFF</th><th>Tỷ giá, phần dư</th><th>Cuối kỳ</th></tr></thead><tbody>${B.map(b => b.ok ? `<tr><td>${esc(b.t)}</td><td>${nf(b.open, 1)}</td><td>${nf(b.cfo, 1)}</td><td>${nf(b.cfi, 1)}</td><td>${nf(b.cff, 1)}</td><td class="${Math.abs(b.fx) > b.tol ? 'bad' : ''}">${nf(b.fx, 1)}</td><td>${nf(b.close, 1)}</td></tr>` : `<tr><td>${esc(b.t)}</td><td colspan="6" class="kd-na">— thiếu ${esc(b.miss.join(', '))}</td></tr>`).join('')}</tbody></table>
      <p class="kd-chk">Số dư 'cash' là tiền và tương đương tiền theo BCTC. Phần dư = cuối − đầu − (CFO + CFI + CFF) là ảnh hưởng tỷ giá và chênh lệch trình bày${bad.length ? `; lệch lớn hơn 1% số dư cuối ở: ${esc(bad.map(b => `${b.t} (${nf(b.fx, 1)})`).join(', '))} (thường do đổi phạm vi hợp nhất hoặc trình bày lại BCTC)` : '; không mã nào lệch lớn hơn 1% số dư cuối'}.</p>`;
    detBox.querySelector('.kd-det-b').innerHTML = h;
    foot(c2, `${per}; ${A.length}/${n} mã có dữ liệu`);
  }
  ctx.renders.push(draw2);
  s.append(ctx.grid2(c1, c2));
  return s;
}

/* ---------- Bảng so sánh doanh nghiệp ---------- */
function blockCompare(ctx) {
  const K = kit(ctx), {D, S, sel, fin, esc, nf, el, card, foot, section} = ctx; style();
  const s = section('↔', 'So sánh doanh nghiệp');
  const c = card('kcn-fin-compare', 'So sánh doanh nghiệp theo mã', 'Bấm tiêu đề cột để sắp xếp · chọn thêm cột chỉ tiêu KCN · ô thiếu dữ liệu hiện "—" (khác số 0 đã công bố)');
  const byId = Object.fromEntries(K.COLS.map(k => [k.id, k]));
  const shown = new Set(K.COLS.filter(k => k.def).map(k => k.id)); const sort = {k: null, dir: -1};
  const pick = el('details', 'kd-pick'); pick.innerHTML = '<summary>Thêm cột chỉ tiêu KCN</summary><div class="pf-chips"></div>';
  const chips = pick.querySelector('.pf-chips');
  K.OPT_ORDER.forEach(id => { const b = el('button', '', esc(byId[id].label)); b.type = 'button'; b.title = byId[id].tip; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { if (shown.has(id)) shown.delete(id); else shown.add(id); b.setAttribute('aria-pressed', String(shown.has(id))); draw(); }); chips.append(b); });
  c.ctl.append(pick);
  const fmt = (k, v) => fin(v) ? nf(v, k.d ?? 0) + (k.unit === '%' ? '%' : k.unit === 'lần' ? '×' : '') : '—';
  const cols = () => K.COLS.filter(k => shown.has(k.id));
  function draw() {
    const x = sel(), cs = cols(), cells = Object.fromEntries(x.map(t => [t, Object.fromEntries(cs.map(k => [k.id, k.calc(t)]))]));
    const order = sort.k ? x.slice().sort((a, b) => { const va = cells[a][sort.k]?.v, vb = cells[b][sort.k]?.v; if (!fin(va) && !fin(vb)) return 0; if (!fin(va)) return 1; if (!fin(vb)) return -1; return (va - vb) * sort.dir; }) : x;
    const pool = k => { const r = x.map(t => cells[t][k.id]);
      if (k.kind === 'sum') { const a = r.filter(z => fin(z.v)); return {v: a.length ? a.reduce((p, z) => p + z.v, 0) : null, cov: a.length}; }
      if (k.kind === 'ratio') { const a = r.filter(z => fin(z.n) && fin(z.dd) && z.dd > 0), d = a.reduce((p, z) => p + z.dd, 0); return {v: a.length && d > 0 ? a.reduce((p, z) => p + z.n, 0) / d * k.sc : null, cov: a.length}; }
      return {v: null, cov: 0}; };
    const per = S.mode === 'q' ? `quý ${ctx.qLabel(D.periods[S.end])}` : S.mode === 'ttm' ? `TTM đến ${ctx.qLabel(D.periods[S.end])}` : `năm ${ctx.E.years[K.iEnd('y')] ?? '—'}`;
    const tipTxt = t => esc(t || '');
    c.host.innerHTML = `<div class="kd-cmp"><table><thead><tr><th>Mã</th>${cs.map(k => `<th title="${esc(k.tip)}">${k.kind === 'gap' ? esc(k.label) : `<button type="button" data-k="${k.id}" aria-label="Sắp xếp theo ${esc(k.label)}">${esc(k.label)} <span class="ar">${sort.k === k.id ? (sort.dir < 0 ? '▼' : '▲') : ''}</span></button>`}</th>`).join('')}</tr></thead>
      <tbody>${order.map(t => `<tr><td>${esc(t)}</td>${cs.map(k => { const z = cells[t][k.id]; return fin(z.v) ? `<td title="${tipTxt(z.tip)}">${fmt(k, z.v)}</td>` : `<td class="na" title="${tipTxt(z.tip)}">—</td>`; }).join('')}</tr>`).join('')}
      <tr class="kd-s"><td>Mẫu</td>${cs.map(k => { const p = pool(k); const tip = k.kind === 'gap' ? cells[x[0]]?.[k.id]?.tip || '' : k.kind === 'sum' ? `Tổng trên ${p.cov}/${x.length} mã có số liệu` : `Tổng tử số ÷ tổng mẫu số trên ${p.cov}/${x.length} mã đủ hai vế (mẫu số dương)`; return fin(p.v) ? `<td title="${tipTxt(tip)}">${fmt(k, p.v)}<small>${p.cov}/${x.length} mã</small></td>` : `<td class="na" title="${tipTxt(tip)}">—${k.kind === 'gap' ? '' : `<small>${p.cov}/${x.length} mã</small>`}</td>`; }).join('')}</tr></tbody></table></div>`;
    c.host.querySelectorAll('th button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; if (sort.k === k) sort.dir = -sort.dir; else { sort.k = k; sort.dir = -1; } draw(); }));
    foot(c, `${per}; số dư ở cuối kỳ chốt; tỷ lệ mẫu = tổng tử ÷ tổng mẫu trên cùng tập mã`);
  }
  ctx.renders.push(draw);
  s.append(c.el);
  return s;
}

/* ---------- Chỉ tiêu bổ sung (chép từ kcn-finance.js, giữ công thức) ---------- */
function blockExtra(ctx) {
  const {D, E, S, sel, fin, el, card, foot, chart, endIdx, groupPicker, scopeOf, grid2, LINE, modeName} = ctx; style();
  const box = el('details', 'kd-ex'); box.innerHTML = '<summary>Chỉ tiêu bổ sung</summary>';
  const inner = el('div', 'kd-ex-b'); box.append(inner);
  const draws = [];
  const reg = f => { draws.push(f); ctx.renders.push(f); };
  // Cơ cấu chi phí trên 100 đồng doanh thu
  const c3 = card('kcn-fin-cost-x', 'Cơ cấu chi phí trên 100 đồng doanh thu', 'Theo nhóm doanh nghiệp, kỳ chốt · giá vốn trừ khấu hao, khấu hao, bán hàng & QLDN, lãi vay, thuế, lợi nhuận còn lại');
  function drawCost() { const mode = S.mode === 'y' ? 'y' : 'ttm', i = endIdx(mode), x = sel();
    const ms = ['revenue', 'opex_other', 'da', 'sga', 'interest', 'tax', 'npat'], pv = Object.fromEntries(ms.map(m => [m, E.per(m, x, mode)]));
    const gs = D.groups.filter(g => S.groups.includes(g.id)), row = g => { const ts = x.filter(t => E.groupOf[t] === g.id && ms.every(m => fin(pv[m][t][i]))), T = m => ts.reduce((a, t) => a + pv[m][t][i], 0), r = T('revenue'); return r ? ms.slice(1).map(m => T(m) / r * 100) : ms.slice(1).map(() => null); };
    const R = gs.map(row), names = ['Giá vốn trừ khấu hao', 'Khấu hao', 'Bán hàng & QLDN', 'Lãi vay', 'Thuế TNDN', 'LNST'], cols = ['#9AA3BD', '#3d4653', '#8997D6', '#c98a00', '#861C52', '#2938A8'];
    const m = {key: 'kcn-fin-cost-x', categories: gs.map(g => g.label), series: names.map((n, k) => ({name: n, color: cols[k], values: R.map(r => fin(r[k]) ? Math.round(r[k] * 10) / 10 : null)})), unit: 'đồng', digits: 1, stackable: true, native: 'stack', time: false, zeroBase: true};
    if (window.ChartTypes) ChartTypes.mount(c3.host, m, () => { c3.host.innerHTML = ChartTypes.render(m, 'stack'); });
    foot(c3, `${mode === 'y' ? 'năm' : 'TTM'}; khoản còn lại (thu nhập tài chính, liên kết, khác, chi phí tài chính ngoài lãi vay) không vẽ nên tổng có thể khác 100; chưa tách giá vốn đất và hạ tầng theo dự án`); }
  reg(drawCost);
  // CAPEX/khấu hao
  const c2 = card('kcn-fin-intensity-x', 'Cường độ đầu tư', 'CAPEX/khấu hao (đường 1 lần), CAPEX/doanh thu, CAPEX/tổng tài sản bình quân, CAPEX/CFO'); let g2 = 'all'; const p2 = groupPicker(c2, () => g2, (v, q) => { g2 = v; if (!q) drawInt(); });
  function drawInt() { p2(); const x = scopeOf(g2), mode = S.mode === 'q' ? 'ttm' : S.mode, L = E.labels(mode), R = (a, b, avg, sc = 1) => E.ratio({m: a}, {m: b, avg}, x, mode, sc).values;
    chart(c2.host, 'kcn-fin-intensity-x', L, [{name: 'CAPEX/khấu hao (lần)', color: LINE[0], values: R('capex', 'da')}, {name: 'Mốc 1 lần', color: '#9AA3BD', values: L.map(() => 1)}, {name: 'CAPEX/doanh thu (lần)', color: LINE[2], values: R('capex', 'revenue')}, {name: 'CAPEX/tổng tài sản bình quân (lần)', color: LINE[1], values: R('capex', 'total_assets', true)}, {name: 'CAPEX/CFO (lần)', color: LINE[3], values: R('capex', 'cfo')}], {unit: 'lần', digits: 2});
    foot(c2, `${mode === 'y' ? 'năm' : 'TTM'}; CAPEX vượt khấu hao không đồng nghĩa toàn bộ là đầu tư mở rộng`); }
  reg(drawInt);
  // DSO
  const c4 = card('kcn-fin-dso-x', 'Số ngày thu tiền bình quân (DSO) theo nhóm doanh nghiệp (ngày)', 'Phải thu khách hàng bình quân ÷ doanh thu TTM × 365');
  function drawDso() { const mode = S.mode === 'y' ? 'y' : 'ttm', L = E.labels(mode);
    chart(c4.host, 'kcn-fin-dso-x', L, D.groups.filter(g => S.groups.includes(g.id)).map(g => ({name: g.label, color: g.color, values: E.ratio({m: 'receivables', avg: true}, {m: 'revenue'}, scopeOf(g.id), mode, 365).values})), {unit: 'ngày'});
    foot(c4, 'DSO của toàn doanh nghiệp (gồm cả mảng ngoài khu công nghiệp)'); }
  reg(drawDso);
  // DuPont
  const c5 = card('kcn-fin-dupont-x', 'Phân rã ROE (DuPont)', 'Biên LNST × vòng quay tài sản × đòn bẩy (tổng tài sản/VCSH) · chọn nhóm doanh nghiệp'); let g5 = 'all'; const p5 = groupPicker(c5, () => g5, (v, q) => { g5 = v; if (!q) drawDup(); });
  function drawDup() { p5(); const x = scopeOf(g5), mode = S.mode === 'q' ? 'ttm' : S.mode, L = E.labels(mode);
    const n = E.per('npat', x, mode), r = E.per('revenue', x, mode), a = E.per('total_assets', x, mode, true), q = E.per('equity', x, mode, true);
    const parts = L.map((_, i) => { const ts = x.filter(t => [n, r, a, q].every(z => fin(z[t][i]))); if (!ts.length) return null; const S2 = z => ts.reduce((s, t) => s + z[t][i], 0), N = S2(n), R = S2(r), A = S2(a), Qv = S2(q); return R && A && Qv ? {m: N / R * 100, t: R / A, l: A / Qv, roe: N / Qv * 100} : null; });
    chart(c5.host, 'kcn-fin-dupont-x', L, [{name: 'ROE (%)', color: LINE[0], values: parts.map(p => p?.roe ?? null)}, {name: 'Biên LNST (%)', color: LINE[2], values: parts.map(p => p?.m ?? null)}, {name: 'Vòng quay tài sản (lần)', color: LINE[1], values: parts.map(p => p?.t ?? null)}, {name: 'Đòn bẩy (lần)', color: LINE[3], values: parts.map(p => p?.l ?? null)}], {unit: '', digits: 2, zeroBase: false});
    foot(c5, 'ROE = biên × vòng quay × đòn bẩy, cùng tập doanh nghiệp, tài sản và VCSH bình quân'); }
  reg(drawDup);
  inner.append(grid2(c3, c2), grid2(c4, c5));
  // Chart dựng khi đang đóng có thể đo sai chiều rộng: vẽ lại khi mở.
  box.addEventListener('toggle', () => { if (box.open) { draws.forEach(f => { try { f(); } catch (e) { console.error(e); } }); setTimeout(() => window.dispatchEvent(new Event('resize')), 60); } });
  return box;
}

(window.KcnFinBlocks = window.KcnFinBlocks || []).push({id: 'd', order: 50, build: blockD}, {id: 'compare', order: 60, build: blockCompare}, {id: 'extra', order: 70, build: blockExtra});
})();
