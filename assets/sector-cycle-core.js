/* Chu kỳ ngành dùng chung (10/12/2026): phần tính toán hiển thị THUẦN cho assets/sector-cycle.js (khái quát hóa Dien/app/power-cycle-core.js).
   Chỉ đọc kết quả có sẵn trong window.SECTOR_CYCLE[key] (scripts/sector_cycle_build.py): lọc theo ngày đã biết, đổi gốc, câu chữ theo quy tắc, CSV.
   Không tính lại pha / tín hiệu. Mọi giá trị hiển thị lấy từ dữ liệu; thiếu = null, không điền 0 hay nội suy.
   Chạy được trong Node (tests/sector-cycle.test.cjs). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SectorCycleCore = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}).replace(/^-/, '−') : '—';
  const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
  const pct = (r, d = 1) => fin(r) ? sg(r * 100, d) + '%' : '—';          // tỷ lệ 0,123 → +12,3%
  const pctPlain = (r, d = 1) => fin(r) ? nf(r * 100, d) + '%' : '—';     // không dấu +
  const ppt = (v, d = 1) => fin(v) ? sg(v, d) + ' đ.p.' : '—';            // điểm phần trăm
  const dmy = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—';
  const mLabel = p => p ? 'T' + (+p.slice(5, 7)) + '/' + p.slice(0, 4) : '—';
  const qLabel = q => q ? 'Q' + q[5] + '/' + q.slice(0, 4) : '—';
  const pad = n => String(n).padStart(2, '0');
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const mAdd = (p, n) => { const k = +p.slice(0, 4) * 12 + (+p.slice(5, 7) - 1) + n; return Math.floor(k / 12) + '-' + pad(k % 12 + 1); };
  const qAdd = (q, n) => { const k = +q.slice(0, 4) * 4 + (+q[5] - 1) + n; return Math.floor(k / 4) + 'Q' + (k % 4 + 1); };
  const qEndMonth = q => q.slice(0, 4) + '-' + pad(+q[5] * 3);
  const monthEnd = p => iso(Date.UTC(+p.slice(0, 4), +p.slice(5, 7), 0));
  const qEnd = q => monthEnd(qEndMonth(q));
  const addDays = (d, n) => iso(Date.parse(d + 'T00:00:00Z') + n * 864e5);
  const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const addMonthsDate = (d, n) => {
    const k = +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1) + n, y = Math.floor(k / 12), m = k % 12 + 1;
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return y + '-' + pad(m) + '-' + pad(Math.min(+d.slice(8, 10), last));
  };
  const onOrBefore = (arr, d) => { let lo = 0, hi = arr.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m][0] <= d) { k = m; lo = m + 1; } else hi = m - 1; } return k; };
  const median = xs => { const a = xs.filter(fin).sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
  const quantile = (xs, q) => { const a = xs.filter(fin).sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
  const lc = t => String(t || '').charAt(0).toLowerCase() + String(t || '').slice(1);
  const uc = t => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1);

  /* ---------- pha ---------- */
  const PHASE = {recovery: 'Phục hồi', expansion: 'Mở rộng', slowdown: 'Giảm tốc', contraction: 'Suy giảm', unclear: 'Chưa rõ pha'};
  const PHASE_WHY = {expansion: 'tăng trưởng dương và nhanh lên', slowdown: 'tăng trưởng dương nhưng chậm lại', contraction: 'tăng trưởng âm và sâu hơn', recovery: 'tăng trưởng âm nhưng thu hẹp', unclear: 'tăng trưởng và thay đổi đều dưới ngưỡng'};
  const REGIME = {up: 'cải thiện (Phục hồi/Mở rộng)', down: 'suy yếu (Giảm tốc/Suy giảm)'};
  const rgOf = ph => ph === 'recovery' || ph === 'expansion' ? 'up' : ph === 'slowdown' || ph === 'contraction' ? 'down' : null;
  // Chế độ động lượng (ngành tăng trưởng cấu trúc, không ép 4 pha): hàng op có `momentum` (accel|stable|decel) và `momentum_label` từ builder.
  const MOM = {accel: 'Tăng tốc', stable: 'Ổn định', decel: 'Chậm lại'};
  const momKey = r => r && r.momentum && MOM[r.momentum] ? r.momentum : (r && fin(r.g3) ? 'stable' : 'none');
  const momLabel = (P, r) => !r || !fin(r.g3) ? 'Chưa đủ dữ liệu' : r.momentum_label || P?.meta?.momentum_labels?.[r.momentum] || MOM[r.momentum] || '—';
  const isMomentum = P => P && P.mode === 'momentum';

  function pxVerdict(r) {
    if (!r || !fin(r.ret)) return null;
    const up = r.ret >= 0, x = r.excess_pp;
    if (!fin(x)) return {text: up ? 'Giá tăng' : 'Giá giảm', tone: 'neu'};
    if (up && x >= 0) return {text: 'Giá tăng · vượt VN-Index', tone: 'pos'};
    if (up) return {text: 'Giá tăng · tăng ít hơn VN-Index', tone: 'neu'};
    if (x >= 0) return {text: 'Giá giảm · giảm ít hơn VN-Index', tone: 'neu'};
    return {text: 'Giá giảm · kém VN-Index', tone: 'neg'};
  }

  /* ---------- tại thời điểm D ---------- */
  const latest = P => [P.asof?.price, (P.built_at || '').slice(0, 10)].filter(x => typeof x === 'string' && x.length >= 10).sort().pop() || '';
  const isLatest = (P, D) => !D || D >= latest(P);
  const viewOrder = P => (P.view_order || Object.keys(P.views || {})).filter(k => P.views[k]);
  const hasContent = (P, v) => !!(P.views?.[v]?.op?.rows?.length);
  const opRows = (P, vk, D) => (P.views[vk]?.op?.rows || []).filter(r => isLatest(P, D) || (r.known && r.known <= D));
  const finRows = (P, vk, D) => (P.views[vk]?.fin || []).filter(r => r.known ? (isLatest(P, D) || r.known <= D) : isLatest(P, D));

  function span(B, V, i0, i1) {
    const end = B[i1][0], j0 = onOrBefore(V, B[i0][0]), j1 = onOrBefore(V, end);
    const r = B[i1][1] / B[i0][1] - 1, rb = j0 >= 0 && j1 >= 0 ? V[j1][1] / V[j0][1] - 1 : null;
    return {start: B[i0][0], end, ret: r, bench: rb, excess_pp: fin(rb) ? (r - rb) * 100 : null};
  }
  function rel(P, vk, D, months) {
    const B = P.views[vk]?.basket || [], V = P.vn_index || [];
    const i1 = onOrBefore(B, D || latest(P)); if (i1 < 0) return null;
    const end = B[i1][0], i0 = onOrBefore(B, addMonthsDate(end, -months)); if (i0 < 0 || i0 === i1) return null;
    return span(B, V, i0, i1);
  }
  function fwd(P, vk, D, months) {
    const B = P.views[vk]?.basket || [], V = P.vn_index || [];
    const i0 = onOrBefore(B, D); if (i0 < 0 || !B.length) return null;
    const need = addMonthsDate(D, months);
    if (B[B.length - 1][0] < need) return {pending: true, need, start: B[i0][0], months};
    const i1 = onOrBefore(B, need); if (i1 <= i0) return null;
    return {...span(B, V, i0, i1), months};
  }
  function relView(r) {
    if (!r || !fin(r.ret)) return null;
    const a = r.ret * 100, b = fin(r.bench) ? r.bench * 100 : null, x = r.excess_pp;
    const r1 = v => Math.sign(v) * Math.round(Math.abs(v) * 10);
    const d = fin(b) && fin(x) && r1(a) - r1(b) !== r1(x) ? 2 : 1;
    return {d, start: r.start, end: r.end, up: fin(x) ? x >= 0 : null,
      ret: sg(a, d) + '%', bench: fin(b) ? sg(b, d) + '%' : '—',
      excess: fin(x) ? sg(x, d) + ' đ.p.' : '—', excessAbs: fin(x) ? nf(Math.abs(x), d) : '—'};
  }

  function npatText(row) {
    if (!row) return 'chưa có quý nào đã công bố';
    const n = fin(row.npat) ? nf(row.npat, 0) + ' tỷ đồng' : '—';
    if (row.metric_kind === 'npat' && (row.sign_flip || !(row.npat_base > 0))) {
      const to = row.npat > 0 ? 'chuyển từ lỗ sang lãi' : 'chuyển từ lãi sang lỗ';
      return `LNST cổ đông mẹ ${n}, ${row.npat_chg >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(row.npat_chg), 1)} tỷ đồng so cùng kỳ (${row.sign_flip ? to : 'nền cùng kỳ ≤ 0'}, không tính %)`;
    }
    if (row.metric_kind === 'npat' && Math.abs(row.npat_yoy) > 5) return `LNST cổ đông mẹ ${n}, ${row.npat_chg >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(row.npat_chg), 1)} tỷ đồng so cùng kỳ (nền cùng kỳ quá nhỏ để so %)`;
    if (row.metric_kind === 'npat') return `LNST cổ đông mẹ ${n}, ${pct(row.npat_yoy)} so cùng kỳ`;
    if (row.metric_kind === 'gross') return `LNST cổ đông mẹ ${n}; nền LNST cùng kỳ ≤ 0 nên dùng lợi nhuận gộp: ${pct(row.gross_yoy)} so cùng kỳ`;
    return `LNST cổ đông mẹ ${n}; chưa đủ số cùng kỳ để so`;
  }
  function finShort(r) {
    if (!r) return '—';
    if (r.metric_kind === 'npat' && (r.sign_flip || !(r.npat_base > 0) || Math.abs(r.npat_yoy) > 5)) return `${sg(r.npat_chg, 1)} tỷ đồng so cùng kỳ${r.sign_flip ? ' (chuyển ' + (r.npat > 0 ? 'lỗ sang lãi' : 'lãi sang lỗ') + ')' : ''}`;
    if (r.metric_kind === 'npat') return `${pct(r.npat_yoy)} so cùng kỳ`;
    if (r.metric_kind === 'gross') return `LN gộp ${pct(r.gross_yoy)} (nền LNST ≤ 0)`;
    return 'chưa có số cùng kỳ';
  }
  // Tăng trưởng LNST % chỉ vẽ khi nền dương, không đổi dấu và |tăng trưởng| ≤ 500%.
  const npatPct = r => r && fin(r.npat_yoy) && r.npat_base > 0 && !r.sign_flip && Math.abs(r.npat_yoy) <= 5 ? r.npat_yoy * 100 : null;

  function summary(P, vk, D = null) {
    const V = P.views[vk]; if (!V) return null;
    const Dx = D || latest(P);
    const ops = opRows(P, vk, Dx), op = [...ops].reverse().find(r => fin(r.g3)) || ops[ops.length - 1] || null;
    const noPhase = !!V.no_phase || isMomentum(P);
    let run = 0; if (op) { const rg = rgOf(op.phase); for (let i = ops.indexOf(op); i >= 0 && rg && rgOf(ops[i].phase) === rg; i--) run++; }
    const fr = finRows(P, vk, Dx), fq = [...fr].reverse().find(r => r.metric_kind) || fr[fr.length - 1] || null;
    const r3 = rel(P, vk, Dx, 3), r6 = rel(P, vk, Dx, 6);
    const lastQ = fr.length ? fr[fr.length - 1].q : null;
    return {
      view: vk, label: V.label, D: Dx, latest: isLatest(P, D), scope: V.op?.scope || '', tickers: V.tickers || [], finTickers: V.fin_tickers || [],
      opSrc: String(V.op?.source || '').split(' – ')[0], noPhase, phaseNote: V.op?.phase_note || '', momentum: isMomentum(P),
      op: op && {row: op, last: ops[ops.length - 1], label: V.op.label, unit: V.op.unit, phase: op.phase, phaseLabel: noPhase ? (isMomentum(P) ? momLabel(P, op) : 'Chưa gán pha') : PHASE[op.phase] || 'Chưa rõ pha',
        regime: op.regime, rg: rgOf(op.phase), run},
      fin: fq && {row: fq, phaseLabel: PHASE[fq.phase] || '—', regime: fq.regime, coverage: (fq.sample || []).length + '/' + fq.n_total, text: npatText(fq)},
      px: {r3, r6, date: r3?.end || r6?.end || null},
      dates: {op: ops.length ? ops[ops.length - 1].p : null, fin: lastQ, price: r3?.end || null}
    };
  }

  /* ---------- chỉ báo dẫn dắt ---------- */
  const ROLE = {leading: 'Dẫn dắt', coincident: 'Đồng thời', lagging: 'Trễ'};
  const STATUS = {actual: 'Số thực tế', partial: 'Số một phần', proxy: 'Chuỗi thay thế (proxy)'};
  const FREQ = {M: 'Tháng', Q: 'Quý', D: 'Ngày'};
  // Khóa kỳ theo tần suất: M → 'YYYY-MM', Q → 'YYYYQn', D → 'YYYY-MM-DD'. Chuẩn hóa p về dạng đó nếu dữ liệu ghi 'YYYY-Qn'.
  const normQ = p => /^\d{4}-?Q\d$/i.test(p) ? p.slice(0, 4) + 'Q' + p.slice(-1) : p;
  const kEnd = (ind, p) => ind.freq === 'Q' ? qEnd(normQ(p)) : ind.freq === 'M' ? monthEnd(p.slice(0, 7)) : p;
  // Chuỗi đã biết tại D, sắp theo thời gian; chuỗi ngày gộp bình quân tháng (ngày biết = ngày muộn nhất trong tháng).
  // Hàng không có `known` chỉ dùng ở chế độ "mới nhất" (không biết ngày công bố nên không dùng cho quá khứ).
  function indSeries(P, ind, D) {
    const latestMode = isLatest(P, D), Dx = D || latest(P);
    const rows = (ind.rows || []).filter(r => r && typeof r.p === 'string' && (latestMode || (r.known && r.known <= Dx)));
    if (ind.freq === 'D') {
      const g = new Map();
      rows.forEach(r => { if (!fin(r.v)) return; const k = r.p.slice(0, 7), x = g.get(k) || {s: 0, n: 0, known: ''}; x.s += r.v; x.n++; if ((r.known || '') > x.known) x.known = r.known || ''; g.set(k, x); });
      return {freq: 'M', pts: [...g].sort((a, b) => a[0].localeCompare(b[0])).map(([p, x]) => ({p, v: x.s / x.n, known: x.known || null}))};
    }
    return {freq: ind.freq === 'Q' ? 'Q' : 'M', pts: rows.map(r => ({p: ind.freq === 'Q' ? normQ(r.p) : r.p.slice(0, 7), v: fin(r.v) ? r.v : null, known: r.known || null})).sort((a, b) => a.p.localeCompare(b.p))};
  }
  const sAdd = (freq, p, n) => freq === 'Q' ? qAdd(p, n) : mAdd(p, n);
  const perYear = freq => freq === 'Q' ? 4 : 12;
  // Tăng trưởng so cùng kỳ (tính trên chuỗi mức, nền > 0); chuỗi đã là tốc độ thay đổi thì không tính lại.
  function yoyOf(S) {
    const m = new Map(S.pts.map(x => [x.p, x.v]));
    return {freq: S.freq, pts: S.pts.map(x => { const b = m.get(sAdd(S.freq, x.p, -perYear(S.freq))); return {p: x.p, known: x.known, v: fin(x.v) && fin(b) && b > 0 ? x.v / b - 1 : null}; })};
  }
  const isRate = ind => ['yoy', 'yoy3m', 'mom'].includes(ind.transform);
  // Vùng cao/thấp lịch sử: P20, trung vị, P80 của các điểm đã biết (không dùng điểm chưa công bố).
  function zones(vals) { const a = vals.filter(fin); if (a.length < 24) return null; return {lo: quantile(a, 0.2), mid: quantile(a, 0.5), hi: quantile(a, 0.8), n: a.length}; }
  // Phân vị của điểm cuối trong lịch sử (0..1).
  function pctRank(vals) { const a = vals.filter(fin); if (a.length < 24) return null; const x = a[a.length - 1]; return a.filter(y => y <= x).length / a.length; }
  // Điểm ngoặt: đỉnh/đáy cục bộ trong cửa sổ ±k kỳ và lệch ≥ minAmp·(độ lệch chuẩn) so điểm lân cận; điểm cuối chuỗi chưa đủ k kỳ sau thì chưa tính (chưa xác nhận).
  function turning(vals, k = 6, minAmp = 0.5) {
    const a = vals.map(v => fin(v) ? v : null), n = a.length, out = [];
    const xs = a.filter(fin); if (xs.length < 2 * k + 2) return out;
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length, sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length) || 1;
    for (let i = k; i < n - k; i++) {
      if (!fin(a[i])) continue;
      const w = a.slice(i - k, i + k + 1); if (w.some(x => x == null)) continue;
      const mx = Math.max(...w), mn = Math.min(...w);
      if (a[i] === mx && mx - Math.min(w[0], w[w.length - 1]) >= minAmp * sd) out.push({i, kind: 'peak'});
      else if (a[i] === mn && Math.max(w[0], w[w.length - 1]) - mn >= minAmp * sd) out.push({i, kind: 'trough'});
    }
    return out;
  }
  // Chuỗi theo năm cho "so cùng kỳ các năm" (mùa vụ): Map p → v, chỉ tháng.
  function seasonOf(S) {
    if (S.freq !== 'M') return null;
    const m = new Map(S.pts.filter(x => fin(x.v)).map(x => [x.p, x.v])), ps = [...m.keys()].sort();
    if (!ps.length) return null;
    const cy = +ps[ps.length - 1].slice(0, 4), years = [...new Set(ps.map(p => +p.slice(0, 4)))].filter(y => y < cy);
    const MM = Array.from({length: 12}, (_, i) => pad(i + 1));
    const hist = MM.map(mm => years.map(y => m.get(y + '-' + mm)).filter(fin));
    return {m, cy, years, MM, hist, enough: hist.filter(a => a.length >= 3).length >= 6,
      cur: y => MM.map(mm => m.has(y + '-' + mm) ? m.get(y + '-' + mm) : null)};
  }
  // Nhãn trạng thái một chỉ báo từ phân vị: không đưa dự báo, chỉ mô tả vị trí so lịch sử.
  function zoneLabel(rank) {
    if (!fin(rank)) return null;
    return rank >= 0.8 ? {t: 'Vùng cao lịch sử', tone: 'hi'} : rank <= 0.2 ? {t: 'Vùng thấp lịch sử', tone: 'lo'} : {t: 'Vùng giữa lịch sử', tone: 'mid'};
  }
  // Pha theo tháng (nền chart): Map 'YYYY-MM' → phase, chỉ tháng đã biết tại D.
  function phaseMap(P, vk, D) { const m = new Map(); opRows(P, vk, D).forEach(r => { if (r.phase && r.phase !== 'unclear') m.set(r.p, r.phase); }); return m; }
  // Chỉ báo thuộc view vk (views trống = mọi view).
  const indsFor = (P, vk) => (P.indicators || []).filter(i => !i.views || !i.views.length || i.views.includes(vk));

  /* ---------- kiểm định chỉ báo → lợi nhuận ---------- */
  const VERDICT = {supported: 'Được ủng hộ', weak: 'Yếu', insufficient: 'Chưa đủ bằng chứng'};
  const TARGET = {revenue_yoy: 'Doanh thu so cùng kỳ', npat_yoy: 'LNST so cùng kỳ', gm_chg: 'Thay đổi biên gộp'};
  const targetLabel = t => TARGET[t] || t || '—';
  const validationItems = (P, vk) => (Array.isArray(P.validation?.items) ? P.validation.items : []).filter(v => !vk || !v.view || v.view === vk || v.view === 'all').map(v => ({...v, verdict: VERDICT[v.verdict] ? v.verdict : 'insufficient'}));
  // Chuỗi tăng trưởng hiển thị của một chỉ báo, tính trên chuỗi đã biết tại D. `unit` = '%' (tỷ lệ) hoặc đơn vị gốc (diff3m).
  function growthOf(ind, S) {
    const f = S.freq, m = new Map(S.pts.map(x => [x.p, x.v]));
    if (ind.transform === 'yoy3m' && f === 'M') return {unit: '%', note: 'tổng 3 tháng so cùng kỳ', pts: S.pts.map(x => { const sum = k => { let s = 0; for (let i = 0; i < 3; i++) { const v = m.get(mAdd(k, -i)); if (!fin(v)) return null; s += v; } return s; }; const a = sum(x.p), b = sum(mAdd(x.p, -12)); return {p: x.p, known: x.known, v: fin(a) && fin(b) && b > 0 ? a / b - 1 : null}; })};
    if (ind.transform === 'diff3m' && f === 'M') return {unit: ind.unit, note: 'trung bình 3 tháng chênh so cùng kỳ', pts: S.pts.map(x => { const avg = k => { let s = 0; for (let i = 0; i < 3; i++) { const v = m.get(mAdd(k, -i)); if (!fin(v)) return null; s += v; } return s / 3; }; const a = avg(x.p), b = avg(mAdd(x.p, -12)); return {p: x.p, known: x.known, v: fin(a) && fin(b) ? a - b : null}; })};
    if (ind.transform === 'mom') return {unit: '%', note: 'so tháng trước', pts: S.pts.map(x => { const b = m.get(sAdd(f, x.p, -1)); return {p: x.p, known: x.known, v: fin(x.v) && fin(b) && b > 0 ? x.v / b - 1 : null}; })};
    return {unit: '%', note: 'so cùng kỳ năm trước', ...yoyOf(S)};
  }

  /* ---------- nghiên cứu cổ phiếu ---------- */
  const RV = (R, vk) => R?.views?.[vk] || null;
  // Quy ước R.views[vk].phase_backtest (E2): verdict 'insufficient' | 'ok'…; số chỉ hiện khi verdict ≠ insufficient.
  const btInsufficient = bt => !bt || bt.verdict === 'insufficient' || bt.verdict === 'none';

  /* ---------- CSV ---------- */
  function csv(P, vk) {
    const V = P.views[vk]; if (!V) return '';
    const q = v => v == null ? '' : typeof v === 'number' ? String(v) : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    const line = a => a.map(q).join(',');
    const L = [`# Chu kỳ ngành ${P.label || P.key || ''} – ${V.label} – dữ liệu dựng ${P.built_at || ''}`, `# Rổ giá: ${(V.tickers || []).join(' ')}; mẫu tài chính: ${(V.fin_tickers || []).join(' ')}`, ''];
    L.push(`# Vận hành: ${V.op.label} (${V.op.unit}) – ${V.op.source}`);
    const oc = ['p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known', 'flag', 'cov3'];
    L.push(line(oc)); V.op.rows.forEach(r => L.push(line(oc.map(k => r[k]))));
    L.push('', '# Tài chính cộng gộp (tỷ đồng; tăng trưởng là tỷ lệ, cùng mẫu hai kỳ)');
    const fc = ['q', 'n', 'n_total', 'known', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'gross_yoy', 'npat_yoy', 'npat_chg', 'npat_base', 'sign_flip', 'metric_kind', 'phase', 'regime'];
    L.push(line(fc)); (V.fin || []).forEach(r => L.push(line(fc.map(k => r[k]))));
    (P.indicators || []).filter(i => !i.views || !i.views.length || i.views.includes(vk)).forEach(i => {
      L.push('', `# Chỉ báo: ${i.label} (${i.unit}) – ${i.source}; tần suất ${i.freq}; vai trò ${i.role}; trạng thái ${i.status}`);
      L.push(line(['p', 'v', 'known'])); (i.rows || []).forEach(r => L.push(line([r.p, r.v, r.known])));
    });
    L.push('', '# Giá theo phiên: rổ tỷ trọng đều (giá điều chỉnh) và VN-Index');
    L.push(line(['date', 'basket', 'vnindex']));
    const vn = new Map((P.vn_index || []).map(x => [x[0], x[1]]));
    (V.basket || []).forEach(([d, v]) => L.push(line([d, v, vn.get(d)])));
    return L.join('\n') + '\n';
  }

  return {fin, nf, sg, pct, pctPlain, ppt, dmy, mLabel, qLabel, mAdd, qAdd, qEndMonth, qEnd, monthEnd, addDays, days, addMonthsDate, onOrBefore, median, quantile, lc, uc,
    PHASE, PHASE_WHY, REGIME, MOM, momKey, momLabel, isMomentum, rgOf, pxVerdict, latest, isLatest, viewOrder, hasContent, opRows, finRows, rel, fwd, relView, span,
    npatText, finShort, npatPct, summary,
    ROLE, STATUS, FREQ, normQ, kEnd, indSeries, yoyOf, isRate, zones, pctRank, turning, seasonOf, zoneLabel, phaseMap, indsFor, sAdd,
    VERDICT, targetLabel, validationItems, growthOf, RV, btInsufficient, csv};
});
