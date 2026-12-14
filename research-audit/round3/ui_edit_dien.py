import sys; sys.path.insert(0, 'research-audit/round3')
from ui_edit import edit
P = 'Dien/app/power-cycle.js'
pairs = []
# (1) MD: tổng sản lượng ngày EVN theo tháng (đối chiếu GSO, F-07)
pairs.append(("    m.days++; if (r.date > m.last) m.last = r.date;\n",
              "    m.days++; m.out = (m.out || 0) + r.output_mkwh; if (r.date > m.last) m.last = r.date;\n"))
pairs.append(("    return [m.p, {p: m.p, ok, days: m.days, cal, known: C.addDays(m.last, 1), avg, share, pmax: m.days >= 0.9 * cal ? m.pmax : null}];",
              "    return [m.p, {p: m.p, ok, days: m.days, cal, known: C.addDays(m.last, 1), avg, share, pmax: m.days >= 0.9 * cal ? m.pmax : null, evnOut: m.days === cal ? m.out / 1000 : null}];"))
# (2) F-13: ngày biết FMP 2023-24 theo ngày đăng tài liệu PGV IR T12/2024 (10/02/2025)
pairs.append(("// FMP (PGV IR) trong script cuối trang; ngày biết theo nhãn nguồn của bảng FMP trên trang: số đến 2024 từ PGV IR T12/2024, từ 2025 từ PGV IR T10/2026.\n",
              "// FMP (PGV IR) trong script cuối trang; ngày biết theo nhãn nguồn của bảng FMP trên trang: số đến 2024 từ PGV IR T12/2024 (tệp đăng 10/02/2025), từ 2025 từ PGV IR T10/2026.\n"))
pairs.append(("known: r.year <= 2024 ? '2024-12-31' : '2026-10-31'}));", "known: r.year <= 2024 ? '2025-02-10' : '2026-10-31'}));"))
# (3) F09: ONI đặt ở tháng giữa mùa; công bố sau tháng cuối mùa (~ +7 ngày)
pairs.append(("known: C.addDays(r.date, 1), season: r.season}));",
              "known: C.addDays(C.monthEnd(C.mAdd(r.date.slice(0, 7), 1)), 7), season: r.season}));  // r.date = tháng GIỮA mùa (DJF -> tháng 1); số công bố sau tháng cuối mùa (xấp xỉ +7 ngày), không lộ sớm hơn lịch NOAA"))
pairs.append(("ENSO: NOAA CPC – Oceanic Niño Index (ONI, trung bình trượt 3 tháng, đặt ở tháng cuối mùa)</div>",
              "ENSO: NOAA CPC – Oceanic Niño Index (ONI, trung bình trượt 3 tháng, đặt ở tháng giữa mùa)</div>"))
pairs.append(("sub: 'Chỉ số ONI (°C, trung bình trượt 3 tháng, điểm đặt ở tháng cuối mùa)'", "sub: 'Chỉ số ONI (°C, trung bình trượt 3 tháng, điểm đặt ở tháng giữa mùa)'"))
# (4) regText: giảm tốc khi g3 > 0
pairs.append(("const regText = rg => rg === 'up' ? 'cải thiện' : rg === 'down' ? 'suy yếu' : 'chưa có';",
              "const regText = (rg, g3) => rg === 'up' ? 'cải thiện' : rg === 'down' ? (fin(g3) && g3 > 0 ? 'giảm tốc (sản lượng vẫn tăng so cùng kỳ, chỉ chậm lại)' : 'suy yếu') : 'chưa có';"))
pairs.append(("chế độ đã xác nhận: ${regText(o.regime)}`", "chế độ đã xác nhận: ${regText(o.regime, o.row.g3)}`"))

# (5) F-11: nhãn "dẫn dắt" -> kiểm độ trễ động; tiêu đề mục 03
pairs.append(("['s3', '03', 'Chỉ báo dẫn dắt']", "['s3', '03', 'Chỉ báo vận hành và động lực']"))
pairs.append(("02 Động lực chu kỳ (sơ đồ chip) · 03 Chỉ báo dẫn dắt ·", "02 Động lực chu kỳ (sơ đồ chip) · 03 Chỉ báo vận hành và động lực ·"))
pairs.append(("/* ---------- 03. Chỉ báo dẫn dắt ---------- */\nconst SEASON_IDS",
 """/* ---------- 03. Chỉ báo vận hành và động lực ---------- */
// Kiểm độ trễ ngay trên chuỗi đang hiển thị (Pearson, tính lúc chạy, không hardcode): x đi trước y k tháng.
function lagNote(xm, ym, xName, yName) {
  const out = [];
  [0, 3, 6].forEach(k => {
    const xs = [], ys = [];
    ym.forEach((y, p) => { const x = xm.get(C.mAdd(p, -k)); if (fin(x) && fin(y)) { xs.push(x); ys.push(y); } });
    if (xs.length < 24) return;
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; });
    if (sxx > 0 && syy > 0) out.push({k, r: sxy / Math.sqrt(sxx * syy), n: xs.length});
  });
  if (out.length < 2) return '';
  const best = out.reduce((a, b) => Math.abs(b.r) > Math.abs(a.r) ? b : a);
  return `Kiểm độ trễ trên chính hai chuỗi này (tương quan Pearson giữa ${xName} và ${yName}, ${out[0].n} tháng): ${out.map(o => `${o.k ? xName + ' đi trước ' + o.k + ' tháng' : 'cùng tháng'} r = ${nf(o.r, 2)}`).join('; ')}. ${best.k === 0 ? 'Mạnh nhất khi cùng tháng: đi cùng sản lượng thủy điện (đồng thời), chưa thấy dẫn dắt.' : `Mạnh nhất khi ${xName} đi trước ${best.k} tháng.`} Quan sát chồng lấn (3 tháng) nên chỉ mô tả.`;
}
const SEASON_IDS"""))
pairs.append(("how: 'trên +0,5 là El Niño (thường ít mưa, nước về hồ kém ở Việt Nam), dưới −0,5 là La Niña; tác động tới thủy điện thường trễ vài tháng.',\n      series: M => { const m = new Map(ONI.filter(r => r.known <= Dx).map(r => [r.p, r.v]));",
 "how: 'trên +0,5 là El Niño (thường ít mưa, nước về hồ kém ở Việt Nam), dưới −0,5 là La Niña; độ trễ so với sản lượng thủy điện xem kiểm tra ghi dưới chart (tính từ dữ liệu).',\n      note: lagNote(new Map(ONI.filter(r => r.known <= Dx).map(r => [r.p, r.v])), new Map(C.opRows(P, 'hydro', Dx).filter(r => fin(r.g3)).map(r => [r.p, r.g3 * 100])), 'ONI', 'tăng trưởng 3 tháng của thủy điện'),\n      series: M => { const m = new Map(ONI.filter(r => r.known <= Dx).map(r => [r.p, r.v]));"))
pairs.append(("how: 'hai đường cùng trên 0 hoặc cùng dưới 0 là nước về và sản lượng thủy điện đi cùng chiều; nước về chỉ là chuỗi đối chứng, không dùng để phân pha.',\n      series: M => { const inf",
 "how: 'hai đường cùng trên 0 hoặc cùng dưới 0 là nước về và sản lượng thủy điện đi cùng chiều; nước về chỉ là chuỗi đối chứng đồng thời, không dùng để phân pha.',\n      note: lagNote(new Map(P.drivers.inflow.rows.filter(r => r.known <= Dx && fin(r.g3)).map(r => [r.p, r.g3 * 100])), new Map(C.opRows(P, 'hydro', Dx).filter(r => fin(r.g3)).map(r => [r.p, r.g3 * 100])), 'nước về', 'sản lượng thủy điện'),\n      series: M => { const inf"))
# (6) F-07: ghi chú GSO so với EVN dưới chart output (toàn ngành), số lấy động
pairs.append(("      note: vk === 'all' ? esc(v.op.note) : '', season: {id: 'output',",
              "      note: vk === 'all' ? esc(v.op.note) + gsoNote() : '', season: {id: 'output',"))
pairs.append(("function indicatorDefs(vk) {\n",
 """// Chuỗi "điện sản xuất" của tab này là số Cục Thống kê (GSO), khác tổng bản tin ngày EVN: chênh tính từ dữ liệu đã nạp, chỉ tháng đủ ngày của bản tin; chưa chọn nguồn chuẩn.
function gsoNote() {
  const Dx = D(), gso = new Map(C.opRows(P, 'all', Dx).filter(r => fin(r.v) && r.v > 0).map(r => [r.p, r.v]));
  const rows = [...MD.values()].filter(r => fin(r.evnOut) && gso.has(r.p) && r.known <= Dx).slice(-12).map(r => ({p: r.p, g: gso.get(r.p), e: r.evnOut, d: (1 - gso.get(r.p) / r.evnOut) * 100}));
  if (rows.length < 3) return '';
  const ds = rows.map(r => r.d), last = rows[rows.length - 1], lo = Math.min(...ds), hi = Math.max(...ds);
  return ` Chuỗi này là điện sản xuất của Cục Thống kê (GSO), ${lo >= 0 ? 'thấp hơn' : 'khác'} tổng điện sản xuất EVN trong bản tin ngày ${nf(lo, 1)}–${nf(hi, 1)}% (${rows.length} tháng đủ ngày gần nhất; ${mLabel(last.p)}: ${nf(last.g, 2)} so với ${nf(last.e, 2)} tỷ kWh). Hai nguồn khác định nghĩa, chưa chọn nguồn chuẩn.`;
}
function indicatorDefs(vk) {
"""))
# (7) chip deep-link sang Bức tranh ngành
pairs.append(("hydro: [[['ENSO', 'oni'], ['Lượng mưa', null]],", "hydro: [[['ENSO', 'oni'], ['Lượng mưa', null, 'rain']],"))
pairs.append(("['Nguồn cung khí', null], ['Cạnh tranh nguồn khác', 'mix']", "['Nguồn cung khí', null, 'gassup'], ['Cạnh tranh nguồn khác', 'mix']"))
pairs.append(("['Bức xạ (mặt trời)', 'solar'], ['Công suất vận hành', null]", "['Bức xạ (mặt trời)', null, 'solar'], ['Công suất vận hành', null]"))
pairs.append(("  const chip = ([t, to]) => to ? `<button type=\"button\" class=\"cy-chip\" data-to=\"${to}\">${esc(t)}</button>` : `<span",
              "  const chip = ([t, to, ext]) => to ? `<button type=\"button\" class=\"cy-chip\" data-to=\"${to}\">${esc(t)}</button>` : ext ? `<button type=\"button\" class=\"cy-chip\" data-ext=\"${ext}\" title=\"Mở chart tương ứng ở Bức tranh ngành\">${esc(t)}</button>` : `<span"))
pairs.append(("  // Chip không có chart trong phân ngành đang xem",
 """  host.querySelectorAll('[data-ext]').forEach(b => b.addEventListener('click', () => gotoPicture(b.dataset.ext)));
  // Chip không có chart trong phân ngành đang xem"""))
pairs.append(("function s2(host) {\n",
 """// Chip sang Bức tranh ngành (tab mt2): mưa, bức xạ có thẻ gốc (cycle-link mở tab, cuộn, nháy); nguồn cung khí là sub-tab của Nhiệt điện khí.
const PIC = {rain: {block: 'dien-hydro-rainfall', tab: 'mt2'}, solar: {block: 'dien-solar-potential', tab: 'mt2'}};
function gotoPicture(k) {
  const CL = window.CycleLink;
  if (PIC[k] && CL) { CL.reveal(PIC[k], {push: true, from: 'cy'}); return; }
  window.showMajorTab?.('mt2');
  if (k !== 'gassup') return;
  let n = 0; const t = setInterval(() => { const pn = document.getElementById('mt2-pp-gas-sub-supply'); if (pn && CL) { clearInterval(t); CL.focusCard(pn, 'fs-flash'); } else if (++n > 20) clearInterval(t); }, 150);
}
function s2(host) {
"""))
# (8) F-17: đếm chồng công ty liên kết, định lượng từ POWER_FIN
pairs.append(("function s7(host) {\n",
 """// Công ty liên kết cùng nằm trong mẫu: lợi nhuận liên kết đã nằm trong LNST công ty mẹ, cộng cả hai là đếm hai lần. Ước tính = tỷ lệ sở hữu × LNST mẹ 4 quý gần nhất của công ty con (tỷ lệ hiện tại, xấp xỉ).
function overlapNote(v) {
  const PF = window.POWER_FIN, n = PF?.periods?.length; if (!n || !PF.data || !PF.associates) return '';
  const ttm = t => { const a = PF.data[t]?.npat_parent; if (!a) return null; const w = a.slice(n - 4); return w.length === 4 && w.every(fin) ? w.reduce((s, x) => s + x, 0) : null; };
  const set = new Set(v.fin_tickers || []), rows = PF.associates.filter(a => set.has(a.parent) && set.has(a.child) && fin(ttm(a.child)) && ttm(a.child) > 0);
  const tot = [...set].map(ttm).filter(fin).reduce((s, x) => s + x, 0);
  if (!rows.length || !(tot > 0)) return '';
  const ov = rows.reduce((s, a) => s + ttm(a.child) * a.ownership / 100, 0);
  return `Công ty liên kết cùng mẫu bị đếm hai lần (lợi nhuận liên kết đã nằm trong LNST công ty mẹ): ${rows.map(a => `${a.parent} giữ ${a.child} ${nf(a.ownership, 1)}%`).join('; ')}. Ước tính khoảng ${nf(ov, 0)} tỷ đồng trên ${nf(tot, 0)} tỷ LNST cổ đông mẹ 4 quý gần nhất của mẫu (≈${nf(ov / tot * 100, 1)}%), xấp xỉ vì dùng tỷ lệ sở hữu hiện tại.`;
}
function s7(host) {
"""))
pairs.append(("      <li>Chống đếm trùng: POW ⊃ NT2, PGV ⊃ BTP (cộng gộp bỏ công ty con; rổ giá vẫn gồm cả hai).</li>\n",
              "      <li>Chống đếm trùng: POW ⊃ NT2, PGV ⊃ BTP (cộng gộp bỏ công ty con; rổ giá vẫn gồm cả hai).</li>\n      ${overlapNote(v) ? `<li>${esc(overlapNote(v))}</li>` : ''}\n"))
# (9) T13: ghi mốc vào lệnh/phí/benchmark ở bảng kết quả nhìn lại
pairs.append(("(từ phiên cuối ≤ ngày chọn)</p><table class=\"cy-q-t\">",
              "(từ phiên cuối ≤ ngày chọn; giá điều chỉnh, chưa trừ phí; VN-Index là chỉ số giá)</p><table class=\"cy-q-t\">"))
# (10) T12: cờ chỉ báo cũ
pairs.append(("  grid.append(c);\n  const draw = () => {\n    if (def.season",
 """  grid.append(c);
  try {  // T12: số cuối của chỉ báo cũ hơn 4 tháng so với tháng đang xem thì ghi rõ kỳ cuối
    const M = windowMonths(), ser = def.series(M); let last = -1; ser.forEach(s => s.values.forEach((x, i) => { if (fin(x) && i > last) last = i; }));
    const e = D().slice(0, 7), gap = last >= 0 ? (+e.slice(0, 4) * 12 + +e.slice(5, 7)) - (+M[last].slice(0, 4) * 12 + +M[last].slice(5, 7)) : 0;
    if (gap > 4) c.querySelector('.chart-sub:not(.cy-howto)')?.insertAdjacentHTML('beforeend', ` <span class="cy-stale">Số cuối ${esc(mLabel(M[last]))}, cũ ${gap} tháng</span>`);
  } catch (err) { /* chỉ là cờ phụ */ }
  const draw = () => {
    if (def.season"""))
edit(P, [x for x in pairs if x])
print('done', len([x for x in pairs if x]))
