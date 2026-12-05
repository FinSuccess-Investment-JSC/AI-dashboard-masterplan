/* BĐS KCN · Tài chính ngành › 01 · khối B "Thu tiền và ghi nhận doanh thu" và khối C "Vốn nằm ở đâu" (05/12/2026).
   Đăng ký qua window.KcnFinBlocks (kcn-finance.js dựng theo order). Chỉ KPI, chart, bảng, tooltip định nghĩa; không có nhận định đầu tư.
   Quy ước số: chỉ tiêu dòng chạy theo Quý / TTM / Năm; chỉ tiêu số dư lấy cuối kỳ tương ứng (TTM của bảng cân đối là số dư ngày chốt, không cộng 4 quý).
   Tỷ lệ gộp = tổng tử ÷ tổng mẫu trên cùng tập mã có đủ hai vế; mẫu số 0 hoặc không dương thì không hiện; null khác 0.
   Mọi khoản mục từ BCTC là số toàn doanh nghiệp (không phải riêng mảng KCN). */
(() => {
'use strict';
(window.KcnFinBlocks = window.KcnFinBlocks || []).push(
  {id: 'b', order: 30, build: ctx => buildB(ctx)},
  {id: 'c', order: 40, build: ctx => buildC(ctx)}
);

/* Số dư doanh thu chưa thực hiện / người mua trả tiền trước trên bảng cân đối năm kiểm toán (data/kcn/company-policy.json, mục unearned_revenue + source).
   Đây là số dư toàn doanh nghiệp, KHÔNG phải giá trị hợp đồng chờ bàn giao. Đơn vị tỷ đồng. */
const POLICY_BAL = [
  {t: 'KBC', per: '31/12/2025', st: 3.6, lt: 31.2, adv: 1572.5, ref: 'BCĐKT hợp nhất tr. 7', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/KBC_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf'},
  {t: 'IDC', per: '31/12/2024', st: 1144.3, lt: 4599.8, adv: 307.1, ref: 'BCĐKT hợp nhất tr. 7; TM 24, 26', url: 'https://static2.vietstock.vn/data/HNX/2024/BCTC/VN/NAM/IDC_Baocaotaichinh_2024_Kiemtoan_Hopnhat.pdf'},
  {t: 'SZC', per: '31/12/2025', st: 19.9, lt: 290.6, adv: 285.3, ref: 'BCĐKT hợp nhất tr. 6; TM 4.12, 4.16', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/SZC_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf'},
  {t: 'BCM', per: '31/12/2025', st: 0, lt: 1398.6, adv: 857.6, ref: 'BCĐKT hợp nhất tr. 10; TM V.16a, V.23', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/BCM_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf'},
  {t: 'VGC', per: '31/12/2025', st: 142.3, lt: 2532.4, adv: 1201.5, ref: 'BCĐKT hợp nhất tr. 7; TM 20, 23', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/VGC_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf'},
  {t: 'LHG', per: '31/12/2025', st: 0.05, lt: 2.8, adv: 28.8, ref: 'BCĐKT (riêng) tr. 9; TM 5.15', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/LHG_Baocaotaichinh_2025_Kiemtoan.pdf'},
  {t: 'NTC', per: '31/12/2025', st: 363.3, lt: 4018.5, adv: 2.7, ref: 'BCĐKT (riêng) tr. 7; TM 16, 19', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/NTC_Baocaotaichinh_2025_Kiemtoan.pdf'},
  {t: 'D2D', per: '31/12/2025', st: 27.9, lt: 576.7, adv: 6.8, ref: 'BCĐKT (riêng) tr. 6; TM 4.15', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/D2D_Baocaotaichinh_2025_Kiemtoan.pdf'},
  {t: 'SIP', per: '31/12/2025', st: 399.0, lt: 12976.4, adv: 25.2, ref: 'BCĐKT hợp nhất tr. 8; TM 19', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/SIP_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf'},
  {t: 'TIP', per: '31/12/2025', st: 5.7, lt: 143.8, adv: 0.7, ref: 'BCĐKT hợp nhất tr. 7; TM 17, 20', url: 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/TIP_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf'}
];

function helpers(ctx) {
  const {D, E, S, sel, fin, esc, nf, el, qLabel, LINE, endIdx} = ctx;
  const sum = a => a.reduce((x, y) => x + y, 0);
  // Số dư lấy cuối kỳ tương ứng: Quý và TTM dùng số dư cuối quý; Năm dùng số dư cuối năm (quý 4).
  const bal = () => S.mode === 'y' ? {mode: 'y', i: endIdx('y')} : {mode: 'q', i: S.end};
  const balLabel = () => { const b = bal(); return b.i >= 0 ? qLabel(E.labels(b.mode)[b.i] || '') : '—'; };
  const style = () => {
    if (document.getElementById('kb-style')) return;
    const st = document.createElement('style'); st.id = 'kb-style';
    st.textContent = `.kb-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:10px;margin:8px 0 12px}
.kb-tile{position:relative;padding:10px 12px;border:1px solid var(--line,#e3e7f0);border-radius:12px;background:var(--card,#fff)}
.kb-tile .l{font:600 11.5px Inter,sans-serif;color:var(--muted,#7a8399);padding-right:18px}
.kb-tile .v{font:700 22px Inter,sans-serif;margin:4px 0 2px;font-variant-numeric:tabular-nums}.kb-tile .v small{font-size:12px;font-weight:600;color:var(--muted,#7a8399)}
.kb-tile .v.kb-pair{font-size:14.5px;line-height:1.35}.kb-tile .s{font:500 11px Inter,sans-serif;color:var(--muted,#7a8399)}
.kb-tile.kb-gap{border-style:dashed;background:transparent}.kb-tile.kb-gap .v{font-size:14px;color:var(--muted,#7a8399)}
.kb-i{position:absolute;top:8px;right:9px;width:16px;height:16px;border-radius:50%;border:1px solid var(--line,#c9cfdf);font:700 10px/14px Inter,sans-serif;text-align:center;color:var(--muted,#7a8399);cursor:help;background:var(--card,#fff)}
.kb-tag{display:inline-block;margin-left:8px;padding:1px 7px;border:1px solid var(--line,#d6dbe8);border-radius:999px;font:600 10.5px Inter,sans-serif;color:var(--muted,#7a8399);vertical-align:2px;text-transform:none;letter-spacing:0}
.kb-tag.kcn{border-color:#2938A8;color:#2938A8}
.kb-stack{display:grid;gap:12px}.kb-det{margin:6px 0 12px;border:1px solid var(--line,#e3e7f0);border-radius:10px;padding:6px 12px;background:var(--card,#fff)}
.kb-det summary{cursor:pointer;font:600 12.5px Inter,sans-serif;color:var(--ink2,#3b4256);padding:4px 0}.kb-det table{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0}
.kb-det th{text-align:left;font:600 11px Inter,sans-serif;color:var(--muted,#7a8399);padding:5px 8px;border-bottom:1px solid var(--line,#e3e7f0)}.kb-det td{padding:5px 8px;border-bottom:1px solid var(--line,#eef0f6)}
.kb-det td.n{text-align:right;font-variant-numeric:tabular-nums}.kb-det p{margin:6px 0;font-size:11.5px;color:var(--muted,#7a8399)}
.kb-open{display:grid;gap:6px;margin:8px 0}.kb-open div{display:grid;grid-template-columns:minmax(200px,1.2fr) auto 2fr;gap:8px 12px;align-items:center;padding:6px 10px;border:1px dashed var(--line,#d6dbe8);border-radius:8px;font-size:12.5px}
.kb-open em{font-style:normal;font-size:11px;color:var(--muted,#7a8399)}@media (max-width:640px){.kb-open div{grid-template-columns:1fr}}`;
    document.head.append(st);
  };
  // Ô số: val là HTML đã escape; tip là văn bản thuần (xuống dòng bằng \n) hiện trong tooltip.
  const tile = (label, valHtml, sub, tip, o = {}) => {
    const t = el('div', 'kpi pp-kpi kb-tile' + (o.gap ? ' kb-gap' : ''));
    t.innerHTML = `<div class="label l">${esc(label)}</div><div class="value v${o.pair ? ' kb-pair' : ''}">${valHtml}</div><div class="sub s">${sub}</div><span class="kb-i" tabindex="0" role="note" aria-label="${esc(label + ': ' + tip.replace(/\n/g, ' '))}" title="${esc(tip)}">i</span>`;
    t.title = tip; return t;
  };
  const tag = (c, text, kcn) => { const h = c.el.querySelector('.chart-title'); if (h) h.insertAdjacentHTML('beforeend', `<span class="kb-tag${kcn ? ' kcn' : ''}">${esc(text)}</span>`); };
  // Vẽ chart theo đoạn kỳ [a, b] dùng chung (hai chart xếp dọc cùng nhãn kỳ, cùng số cột).
  const chartAt = (host, key, labels, series, [a, b], o = {}) => {
    const model = {key, categories: labels.slice(a, b + 1).map(qLabel), series: series.map(s => ({...s, values: s.values.slice(a, b + 1).map(v => fin(v) ? Math.round(v * 100) / 100 : null)})), unit: o.unit || '', digits: o.digits ?? 0, stackable: !!o.stackable, native: o.native || 'line', zeroBase: o.zeroBase !== false, aria: o.aria || key};
    if (!window.ChartTypes) { host.textContent = ''; return; }
    ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
  };
  const rangeOf = (series, n) => { let a = 0, b = n - 1; while (a < n && series.every(s => !fin(s.values[a]))) a++; while (b > a && series.every(s => !fin(s.values[b]))) b--; return [a, b]; };
  return {sum, bal, balLabel, style, tile, tag, chartAt, rangeOf};
}

/* ---------- Khối B ---------- */
function buildB(ctx) {
  const {D, E, S, sel, fin, esc, nf, el, qLabel, LINE, renders, card, foot, section, modeName} = ctx;
  const H = helpers(ctx); H.style();
  const s = section('B', 'Thu tiền và ghi nhận doanh thu');
  const tiles = el('div', 'kb-tiles'); const detail = el('div');
  const c1 = card('kcn-fin-b-flow', 'CFO và LNST toàn doanh nghiệp (tỷ đồng)', 'Dòng chạy theo chu kỳ đang chọn · tổng các mã trong mẫu có đủ cả CFO và LNST kỳ đó');
  const c2 = card('kcn-fin-b-balance', 'Số dư phải thu, tiền khách trả trước và doanh thu chưa thực hiện (tỷ đồng)', 'Số dư cuối kỳ tương ứng · mỗi khoản mục một chuỗi riêng, không gộp');
  H.tag(c1, 'toàn DN'); H.tag(c2, 'toàn DN');
  const stackWrap = el('div', 'kb-stack'); stackWrap.append(c1.el, c2.el);
  // 05/12/2026 (người dùng): bỏ 4 ô số (CFO/LNST 12 quý, khách trả trước/tồn kho, số năm DTCTH, tỷ lệ ứng trước); tiles không gắn vào trang.
  s.append(detail, stackWrap);

  // Tổng CFO 12 quý ÷ tổng LNST 12 quý: CFO quý riêng (số quý khớp báo cáo năm, builder đã loại quý không khớp); thiếu quý thì thay bằng báo cáo năm
  // khi cả 4 quý của năm dương lịch đều nằm trong cửa sổ; không nội suy. Mã chỉ vào tử/mẫu khi đủ 12/12 quý cả CFO lẫn LNST.
  function cfo12(ts, end) {
    const P = D.periods, lo = end - 11;
    const cq = E.per('cfo', ts, 'q'), nq = E.per('npat', ts, 'q'), cy = E.per('cfo', ts, 'y');
    const out = {lo, end, rows: []};
    if (lo < 0) return {...out, short: true};
    ts.forEach(t => {
      const byYear = {}; for (let i = lo; i <= end; i++) (byYear[P[i].slice(0, 4)] ||= []).push(i);
      let cov = 0, C = 0, annualYears = [];
      Object.entries(byYear).forEach(([y, idx]) => {
        const q = idx.map(i => cq[t][i]);
        if (q.every(fin)) { C += H.sum(q); cov += idx.length; return; }
        const yi = E.years.indexOf(y);
        if (idx.length === 4 && yi >= 0 && fin(cy[t][yi])) { C += cy[t][yi]; cov += 4; annualYears.push(y); return; }
        cov += q.filter(fin).length;
      });
      const nn = []; for (let i = lo; i <= end; i++) nn.push(nq[t][i]);
      const nCov = nn.filter(fin).length, full = cov === 12 && nCov === 12;
      out.rows.push({t, cov, nCov, full, C: full ? C : null, N: full ? H.sum(nn) : null, annualYears});
    });
    return out;
  }
  function drawTiles() {
    const x = sel(), n = x.length, b = H.bal(), bi = b.i;
    tiles.textContent = '';
    // 1) CFO/LNST 12 quý
    const r = cfo12(x, S.end), win = r.short ? '' : `${qLabel(D.periods[r.lo])}–${qLabel(D.periods[r.end])}`;
    const full = (r.rows || []).filter(z => z.full), C = H.sum(full.map(z => z.C)), N = H.sum(full.map(z => z.N));
    const best = (r.rows || []).reduce((m, z) => z.cov > m ? z.cov : m, 0), miss = (r.rows || []).filter(z => !z.full).map(z => `${z.t} ${Math.min(z.cov, z.nCov)}/12`);
    let v1, sub1;
    if (r.short) { v1 = '—'; sub1 = `chưa đủ 12 quý đến kỳ chốt · 0/${n} mã có dữ liệu`; }
    else if (!full.length) { v1 = '—'; sub1 = `chỉ có tối đa ${best}/12 quý · 0/${n} mã đủ 12 quý · ${esc(win)}`; }
    else if (N > 0) { v1 = `${nf(C / N, 2)}<small> lần</small>`; sub1 = `${full.length}/${n} mã có đủ 12 quý · ${esc(win)}`; }
    else { v1 = `CFO ${nf(C)}<br>LNST ${nf(N)} <small>tỷ đ</small>`; sub1 = `LNST lũy kế không dương nên không hiện tỷ lệ · ${full.length}/${n} mã đủ 12 quý · ${esc(win)}`; }
    const tip1 = `CFO/LNST lũy kế 12 quý = Σ CFO 12 quý ÷ Σ LNST 12 quý (LNST hợp nhất toàn doanh nghiệp), cửa sổ 12 quý kết thúc ở kỳ chốt (${win || 'chưa đủ'}), chỉ tính các mã có đủ 12/12 quý cả CFO lẫn LNST (cùng một tập ở tử và mẫu).\nCFO là số phát sinh từng quý (nguồn quý đã đối chiếu với báo cáo năm; quý lệch trên 5% bị loại). Quý nào thiếu thì dùng số báo cáo năm nếu cả 4 quý của năm đó nằm trong cửa sổ; không nội suy. Mã có dữ liệu: ${full.map(z => z.t).join(', ') || 'không có'}. Mã chưa đủ (quý có số/12): ${miss.join(', ') || 'không có'}.\nLNST lũy kế không dương thì hiện CFO và LNST tuyệt đối thay cho tỷ lệ. Số toàn doanh nghiệp, không phải riêng KCN. Phạm vi mẫu: ${n} mã đang chọn; không đổi theo Quý/TTM/Năm.`;
    tiles.append(H.tile('CFO/LNST lũy kế 12 quý', v1, sub1, tip1, {pair: !r.short && full.length > 0 && !(N > 0)}));
    // 2) Khách trả trước / tồn kho và dở dang (số dư cuối kỳ)
    const pa = E.per('adv_customers', x, b.mode), pi = E.per('inventory', x, b.mode), pw = E.per('wip_lt', x, b.mode), pc = E.per('cip', x, b.mode);
    const ok = x.filter(t => bi >= 0 && [pa, pi, pw, pc].every(z => fin(z[t][bi]))), A = H.sum(ok.map(t => pa[t][bi])), Dn = H.sum(ok.map(t => pi[t][bi] + pw[t][bi] + pc[t][bi]));
    const v2 = ok.length && Dn > 0 ? `${nf(A / Dn * 100, 1)}<small> %</small>` : '—';
    const tip2 = `Khách trả trước/Tồn kho và dở dang = Σ người mua trả tiền trước ngắn hạn ÷ Σ (hàng tồn kho + chi phí SXKD dở dang dài hạn + XDCB dở dang), số dư cuối kỳ ${H.balLabel()}, cùng tập mã có đủ bốn khoản mục.\nHai vế chưa cùng phạm vi dự án: tiền trả trước có thể thuộc dự án chưa nằm trong tồn kho/dở dang (và ngược lại); mẫu số còn gồm bất động sản đô thị của doanh nghiệp đa ngành. Vì vậy đây không phải mức khách hàng tài trợ vốn dự án. Số toàn doanh nghiệp, ghép theo cuối kỳ; TTM cũng là số dư ngày chốt.`;
    tiles.append(H.tile('Khách trả trước/Tồn kho và dở dang', v2, `${ok.length}/${n} mã có dữ liệu · ${esc(H.balLabel())} · toàn DN`, tip2));
    // 3) và 4) cần dữ liệu hợp đồng: chưa có
    const lst = POLICY_BAL.map(z => `${z.t} (${z.per}): DTCTH ngắn hạn ${z.st}, dài hạn ${z.lt}; người mua trả trước ${z.adv} tỷ đ; ${z.ref}; ${z.url}`).join('\n');
    const need = 'Nguồn cần: (1) thuyết minh biến động doanh thu chưa thực hiện (số kết chuyển vào doanh thu trong kỳ), (2) giá trị hợp đồng đã ký chờ bàn giao theo dự án, (3) tiền đã ứng của đúng các hợp đồng đó, cùng cách xử lý VAT ở cả hai vế. Trong repo hiện chưa có.';
    const tip3 = `Số năm doanh thu chưa thực hiện quy đổi theo tốc độ phân bổ TTM = số dư doanh thu chưa thực hiện (ngắn + dài hạn, cùng xử lý VAT) ÷ doanh thu đã phân bổ từ khoản chưa thực hiện trong 12 tháng gần nhất (số kết chuyển ghi ở thuyết minh).\n${need}\nKhông dùng doanh thu TTM toàn doanh nghiệp làm mẫu số. Số dư đã biết trên bảng cân đối năm kiểm toán (chưa phải số liệu để tính chỉ tiêu này):\n${lst}`;
    const tip4 = `Tỷ lệ ứng trước của hợp đồng đã ký chờ bàn giao = tiền khách đã ứng của các hợp đồng đã ký nhưng chưa bàn giao ÷ giá trị các hợp đồng đó (cùng xử lý VAT).\n${need}\nKhông dùng số dư doanh thu chưa thực hiện hay người mua trả tiền trước toàn doanh nghiệp làm giá trị hợp đồng chờ bàn giao: hai khoản này là số dư kế toán, không phải giá trị hợp đồng. Số dư đã biết trên bảng cân đối năm kiểm toán:\n${lst}`;
    // Số năm = số dư còn lại của nhóm hợp đồng thuê đất nhận trước ÷ doanh thu ghi nhận trong năm từ chính nhóm đó (thuyết minh, năm 2025); chỉ mã có cả hai số
    const SD = window.KCN_SEG && window.KCN_SEG.balances || [], bv = (t, nm) => (SD.find(z => z.t === t && z.g === 5 && z.period === '2025' && z.ptype === 'năm' && z.n.startsWith(nm)) || {}).v;
    const yrs = x.map(t => ({t, rem: bv(t, 'Số dư doanh thu chưa thực hiện còn lại của nhóm hợp đồng'), rec: bv(t, 'Ghi nhận doanh thu trong năm từ nhóm hợp đồng')})).filter(z => fin(z.rem) && fin(z.rec) && z.rec > 0);
    const Rm = H.sum(yrs.map(z => z.rem)), Rc = H.sum(yrs.map(z => z.rec));
    const tip3b = tip3 + (yrs.length ? `
Đã tính được ${yrs.length}/${n} mã: ${yrs.map(z => `${z.t} số dư còn lại ${nf(z.rem, 0)} tỷ đ ÷ ghi nhận trong năm 2025 ${nf(z.rec, 0)} tỷ đ`).join('; ')} (thuyết minh 19 của BCTC kiểm toán 2025, nhóm hợp đồng thuê đất, hạ tầng nhận trước). Chưa tính được TTM theo quý vì BCTC quý chỉ công bố phần ghi nhận lũy kế từ đầu năm.` : '');
    tiles.append(yrs.length ? H.tile('Số năm doanh thu chưa thực hiện (theo tốc độ phân bổ năm 2025)', `${nf(Rm / Rc, 1)}<small> năm</small>`, `${yrs.length}/${n} mã có số kết chuyển (${esc(yrs.map(z => z.t).join(', '))}) · 31/12/2025 · nhóm hợp đồng thuê đất nhận trước · BCTC riêng`, tip3b) : H.tile('Số năm doanh thu chưa thực hiện (theo tốc độ phân bổ TTM)', 'Chưa đủ dữ liệu', `0/${n} mã có số kết chuyển doanh thu chưa thực hiện`, tip3, {gap: true}),
      H.tile('Tỷ lệ ứng trước của hợp đồng đã ký chờ bàn giao', 'Chưa đủ dữ liệu', `0/${n} mã có giá trị hợp đồng chờ bàn giao`, tip4, {gap: true}));
    // Danh sách số dư đã có (không dùng thay giá trị hợp đồng)
    const have = new Set(x);
    detail.innerHTML = `<details class="kb-det"><summary>Mã đã có số dư doanh thu chưa thực hiện trên BCTC kiểm toán (nguồn để bóc thuyết minh) · ${POLICY_BAL.filter(z => have.has(z.t)).length}/${n} mã trong mẫu</summary>
      <table><thead><tr><th>Mã</th><th>Số dư tại</th><th>DTCTH ngắn hạn</th><th>DTCTH dài hạn</th><th>Người mua trả trước</th><th>Vị trí trong BCTC</th></tr></thead><tbody>${POLICY_BAL.map(z => `<tr${have.has(z.t) ? '' : ' style="opacity:.45"'}><td><b>${z.t}</b></td><td>${z.per}</td><td class="n">${nf(z.st, 1)}</td><td class="n">${nf(z.lt, 1)}</td><td class="n">${nf(z.adv, 1)}</td><td><a href="${esc(z.url)}" target="_blank" rel="noopener">${esc(z.ref)}</a></td></tr>`).join('')}</tbody></table>
      <p>Tỷ đồng, làm tròn từ bảng cân đối kế toán. Đây là số dư kế toán toàn doanh nghiệp, không phải giá trị hợp đồng chờ bàn giao; thuyết minh chi tiết (phần kết chuyển, phần thuộc hợp đồng thuê đất, VAT) chưa được đọc nên hai chỉ tiêu hợp đồng ở trên chưa tính được. IDC dùng BCTC 2024. Nguồn: data/kcn/company-policy.json (kiểm ngày 26/11/2026).</p></details>`;
  }
  renders.push(drawTiles);

  function drawCharts() {
    const x = sel(), b = H.bal(), pc = E.per('cfo', x, S.mode), pn = E.per('npat', x, S.mode), L = E.labels(S.mode), Lb = E.labels(b.mode);
    const both = x.map(t => L.map((_, i) => fin(pc[t][i]) && fin(pn[t][i]) ? t : null));
    const tot = (pv, mode) => L.map((_, i) => { const v = x.filter(t => both[x.indexOf(t)][i]).map(t => pv[t][i]); return v.length ? H.sum(v) : null; });
    const cov = L.map((_, i) => both.filter(r => r[i]).length);
    const top = [{name: 'CFO (lưu chuyển tiền từ hoạt động kinh doanh)', color: LINE[0], values: tot(pc)}, {name: 'LNST hợp nhất', color: LINE[2], values: tot(pn)}];
    const T = m => E.total(m, x, b.mode).values;
    const bot = [['receivables', 'Phải thu khách hàng ngắn hạn', LINE[4]], ['adv_customers', 'Người mua trả tiền trước ngắn hạn', LINE[2]], ['unearned_st', 'Doanh thu chưa thực hiện ngắn hạn', LINE[1]], ['unearned_lt', 'Doanh thu chưa thực hiện dài hạn', LINE[0]]].map(([k, n, c]) => ({name: n, color: c, values: T(k)}));
    // Cùng nhãn kỳ: khi Quý/TTM cả hai đều theo quý (31 mốc), khi Năm cả hai theo năm.
    const same = L.length === Lb.length, rng = H.rangeOf([...top, ...bot], Math.min(L.length, Lb.length));
    H.chartAt(c1.host, 'kcn-fin-b-flow', L, top, rng, {unit: 'tỷ đ', zeroBase: false, native: 'line'});
    H.chartAt(c2.host, 'kcn-fin-b-balance', Lb, bot, rng, {unit: 'tỷ đ', native: 'line'});
    const iEnd = Math.min(rng[1], L.length - 1);
    foot(c1, `${S.mode === 'ttm' ? 'TTM' : modeName(S.mode)}; phủ ${cov[iEnd] || 0}/${x.length} mã kỳ cuối; null không thành 0, mã thiếu CFO hoặc LNST kỳ đó không được cộng`);
    foot(c2, `số dư cuối ${b.mode === 'y' ? 'năm' : 'quý'}${S.mode === 'ttm' ? ' (TTM của số dư là số dư ngày chốt)' : ''}; cùng trục thời gian với chart trên; người mua trả tiền trước: tiền đã thu chờ bàn giao; doanh thu chưa thực hiện: tiền thuê đã nhận chưa ghi nhận, phụ thuộc chính sách ghi nhận từng mã`);
    if (!same) console.warn('kcn-finance-b-c: nhãn hai chart lệch');
  }
  renders.push(drawCharts);
  return s;
}

/* ---------- Khối C ---------- */
function buildC(ctx) {
  const {D, E, S, sel, fin, esc, nf, el, qLabel, LINE, renders, card, foot, seg, section, grid2} = ctx;
  const H = helpers(ctx); H.style();
  const s = section('C', 'Vốn nằm ở đâu');
  const tiles = el('div', 'kb-tiles');
  const c1 = card('kcn-fin-c-capital', 'Vốn nằm ở hàng tồn kho, dở dang, XDCB và bất động sản đầu tư (tỷ đồng)', 'Số dư cuối kỳ tương ứng · cột chồng · đổi giữa lịch sử của mẫu và so sánh theo mã tại kỳ chốt');
  H.tag(c1, 'toàn DN');
  let view = 'hist';
  seg(c1, 'Cách xem', [['hist', 'Lịch sử của mẫu'], ['cmp', 'So sánh theo mã tại kỳ chốt']], () => view, k => { view = k; drawChart(); });
  const open = el('div', 'kb-open');
  open.innerHTML = [['Đất và hạ tầng đang phát triển', 'thuyết minh hàng tồn kho / chi phí dở dang theo dự án'], ['Nhà xưởng, kho đang khai thác', 'thuyết minh bất động sản đầu tư và tài sản cố định theo loại'], ['Tài sản ngoài KCN', 'thuyết minh theo bộ phận / dự án khác khu công nghiệp']]
    .map(([a, b]) => `<div><span><b>${esc(a)}</b> <span class="kb-tag">KCN</span></span><span class="kb-tag">chưa bóc được</span><em>Cần ${esc(b)}; chưa đọc được trong repo nên chưa vẽ. Các khoản mục BCTC ở trên là toàn DN.</em></div>`).join('');
  s.append(tiles, c1.el, open);
  const ITEMS = [['inventory', 'Hàng tồn kho', LINE[2]], ['wip_lt', 'Chi phí SXKD dở dang dài hạn', LINE[3]], ['cip', 'XDCB dở dang', LINE[4]], ['inv_property', 'Bất động sản đầu tư', LINE[0]]];

  // Kiểm tra trùng: tổng 5 khoản mục tài sản con ≤ tổng tài sản ở mọi mã-kỳ có đủ số.
  const overlap = (() => { let n = 0, bad = 0, mx = 0; D.companies.forEach(c => D.periods.forEach((_, i) => { const g = m => D.data[c.ticker]?.[m]?.[i]; const v = ['inventory', 'wip_lt', 'cip', 'inv_property', 'ppe_net', 'total_assets'].map(g); if (v.every(fin)) { n++; const r = (v[0] + v[1] + v[2] + v[3] + v[4]) / v[5]; mx = Math.max(mx, r); if (r > 1.0001) bad++; } })); return {n, bad, mx}; })();

  function drawTiles() {
    const x = sel(), n = x.length, b = H.bal(), bi = b.i;
    tiles.textContent = '';
    const pv = Object.fromEntries(['inventory', 'wip_lt', 'cip', 'total_assets'].map(m => [m, E.per(m, x, b.mode)]));
    const ok = x.filter(t => bi >= 0 && Object.values(pv).every(z => fin(z[t][bi])));
    const X = H.sum(ok.map(t => pv.inventory[t][bi] + pv.wip_lt[t][bi] + pv.cip[t][bi])), TA = H.sum(ok.map(t => pv.total_assets[t][bi]));
    const v = ok.length && TA > 0 ? `${nf(X / TA * 100, 1)}<small> %</small>` : '—';
    const tip = `Tồn kho và dở dang/Tổng tài sản = Σ (hàng tồn kho + chi phí SXKD dở dang dài hạn + XDCB dở dang) ÷ Σ tổng tài sản, số dư cuối kỳ ${H.balLabel()}, cùng tập mã có đủ bốn khoản mục. Bất động sản đầu tư hiện trên chart nhưng KHÔNG nằm trong tử số.\nKiểm tra trùng: ${overlap.n} mã-kỳ có đủ số, tổng (hàng tồn kho + dở dang dài hạn + XDCB + BĐS đầu tư + TSCĐ hữu hình) ≤ tổng tài sản ở ${overlap.n - overlap.bad}/${overlap.n} mã-kỳ (cao nhất ${nf(overlap.mx * 100, 1)}% tổng tài sản) nên các khoản mục là các dòng riêng, không nằm lồng trong nhau; không cộng lần hai.\nSố toàn doanh nghiệp (gồm bất động sản đô thị ở doanh nghiệp đa ngành), không phải riêng mảng KCN; TTM của số dư là số dư ngày chốt.`;
    tiles.append(H.tile('Tồn kho và dở dang/Tổng tài sản', v, `${ok.length}/${n} mã có dữ liệu · ${esc(H.balLabel())} · toàn DN`, tip));
  }
  renders.push(drawTiles);

  function drawChart() {
    const x = sel(), b = H.bal();
    if (view === 'hist') {
      const L = E.labels(b.mode), T = m => E.total(m, x, b.mode).values;
      ctx.chart(c1.host, 'kcn-fin-c-hist', L, ITEMS.map(([k, n, c]) => ({name: n, color: c, values: T(k)})), {unit: 'tỷ đ', native: 'stack', stackable: true, zeroBase: true});
      foot(c1, `số dư cuối ${b.mode === 'y' ? 'năm' : 'quý'}, tổng mẫu đang chọn; chọn "So sánh theo mã" để xem từng mã tại kỳ chốt`);
    } else {
      const i = b.i, pv = Object.fromEntries(ITEMS.map(([k]) => [k, E.per(k, x, b.mode)]));
      const rows = x.filter(t => i >= 0 && ITEMS.some(([k]) => fin(pv[k][t][i]))).map(t => ({t, tot: H.sum(ITEMS.map(([k]) => pv[k][t][i]).filter(fin))})).sort((a, c) => c.tot - a.tot);
      const m = {key: 'kcn-fin-c-cmp', categories: rows.map(r => r.t), series: ITEMS.map(([k, n, c]) => ({name: n, color: c, values: rows.map(r => fin(pv[k][r.t][i]) ? Math.round(pv[k][r.t][i] * 10) / 10 : null)})), unit: 'tỷ đ', digits: 0, stackable: true, native: 'stack', time: false, zeroBase: true};
      if (window.ChartTypes) ChartTypes.mount(c1.host, m, () => { c1.host.innerHTML = ChartTypes.render(m, 'stack'); });
      foot(c1, `${H.balLabel()}; mỗi cột là một mã, xếp theo tổng bốn khoản mục giảm dần; ô trống là mã không có số khoản mục đó (không phải 0)`);
    }
  }
  renders.push(drawChart);
  return s;
}
})();
