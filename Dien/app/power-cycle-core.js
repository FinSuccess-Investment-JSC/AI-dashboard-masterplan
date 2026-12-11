/* Điện · Chu kỳ ngành (09/12/2026): phần tính toán hiển thị dùng chung cho tab lớn #mt15 (power-cycle.js) và thẻ tóm tắt
   ở Bức tranh ngành › 01 Toàn hệ thống (power-picture.js). Chỉ đọc kết quả có sẵn trong window.POWER_CYCLE
   (scripts/build_power_cycle.py + scripts/cycle_engine.py): lọc theo ngày đã biết, đổi gốc, câu chữ theo quy tắc, CSV.
   Không tính lại pha, tín hiệu hay xác nhận lợi nhuận. Chạy được trong Node (tests/power-cycle.test.cjs). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PowerCycleCore = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}).replace(/^-/, '−') : '—';
  const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
  const pct = (r, d = 1) => fin(r) ? sg(r * 100, d) + '%' : '—';          // tỷ lệ 0,123 → +12,3%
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
  // Chỉ số phần tử cuối cùng có ngày ≤ d trong mảng [[ngày, giá trị], …] đã sắp xếp.
  const onOrBefore = (arr, d) => { let lo = 0, hi = arr.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m][0] <= d) { k = m; lo = m + 1; } else hi = m - 1; } return k; };
  const median = xs => { const a = xs.filter(fin).sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };

  const dots = t => String(t).replace(/đ\.p\.\./g, 'đ.p.');
  const PHASE = {recovery: 'Phục hồi', expansion: 'Mở rộng', slowdown: 'Giảm tốc', contraction: 'Suy giảm', unclear: 'Chưa rõ pha'};
  const PHASE_WHY = {expansion: 'tăng trưởng dương và nhanh lên', slowdown: 'tăng trưởng dương nhưng chậm lại', contraction: 'tăng trưởng âm và sâu hơn', recovery: 'tăng trưởng âm nhưng thu hẹp', unclear: 'tăng trưởng và thay đổi đều dưới ngưỡng ±1%'};
  const REGIME = {up: 'cải thiện (Phục hồi/Mở rộng)', down: 'suy yếu (Giảm tốc/Suy giảm)'};
  const rgOf = ph => ph === 'recovery' || ph === 'expansion' ? 'up' : ph === 'slowdown' || ph === 'contraction' ? 'down' : null;
  const SCOPE = {all: 'Toàn hệ thống điện Việt Nam', hydro: 'Theo nguồn phát · thủy điện', gas: 'Theo nguồn phát · nhiệt điện khí', coal: 'Theo nguồn phát · nhiệt điện than', re: 'Theo nguồn phát · gió và mặt trời'};
  // Nhãn giá rổ (v2 12/2026): tách xu hướng giá tuyệt đối và hiệu suất so VN-Index. Giá giảm mà giảm ít hơn VN-Index là trung tính,
  // không ghi "vượt" màu xanh. Hiệu suất sau điều chỉnh beta chưa có (engine nghiên cứu sẽ ghép sau).
  function pxVerdict(r) {
    if (!r || !fin(r.ret)) return null;
    const up = r.ret >= 0, x = r.excess_pp;
    if (!fin(x)) return {text: up ? 'Giá tăng' : 'Giá giảm', tone: 'neu'};
    if (up && x >= 0) return {text: 'Giá tăng · vượt VN-Index', tone: 'pos'};
    if (up) return {text: 'Giá tăng · tăng ít hơn VN-Index', tone: 'neu'};
    if (x >= 0) return {text: 'Giá giảm · giảm ít hơn VN-Index', tone: 'neu'};
    return {text: 'Giá giảm · kém VN-Index', tone: 'neg'};
  }

  // Ngày "mới nhất" mặc định của bộ chọn thời điểm: phiên giá cuối hoặc ngày dựng dữ liệu, lấy ngày sau.
  const latest = P => [P.asof?.price, (P.built_at || '').slice(0, 10)].filter(Boolean).sort().pop();
  const isLatest = (P, D) => !D || D >= latest(P);
  // Kỳ vận hành đã biết tại ngày D (ngày biết = ngày bản tin/công bố, theo quy ước trong dữ liệu).
  const opRows = (P, vk, D) => (P.views[vk]?.op?.rows || []).filter(r => isLatest(P, D) || (r.known && r.known <= D));
  // Quý BCTC đã biết tại D: quý thiếu ngày công bố (nạp lại hàng loạt) chỉ hiện ở chế độ "mới nhất".
  const finRows = (P, vk, D) => (P.views[vk]?.fin || []).filter(r => r.known ? (isLatest(P, D) || r.known <= D) : isLatest(P, D));
  const events = (P, vk) => P.views[vk]?.events || [];

  // Lợi suất rổ và VN-Index trong n tháng kết thúc ở phiên cuối ≤ D.
  function rel(P, vk, D, months) {
    const B = P.views[vk]?.basket || [], V = P.vn_index || [];
    const i1 = onOrBefore(B, D || latest(P)); if (i1 < 0) return null;
    const end = B[i1][0], i0 = onOrBefore(B, addMonthsDate(end, -months)); if (i0 < 0 || i0 === i1) return null;
    return span(B, V, i0, i1);
  }
  function span(B, V, i0, i1) {
    const end = B[i1][0], j0 = onOrBefore(V, B[i0][0]), j1 = onOrBefore(V, end);
    const r = B[i1][1] / B[i0][1] - 1, rb = j0 >= 0 && j1 >= 0 ? V[j1][1] / V[j0][1] - 1 : null;
    return {start: B[i0][0], end, ret: r, bench: rb, excess_pp: fin(rb) ? (r - rb) * 100 : null};
  }
  // Nhìn lại sau ngày D (UX 12/2026): lợi suất rổ / VN-Index từ phiên cuối ≤ D tới phiên cuối ≤ D + n tháng.
  // Chưa có giá tới D + n tháng thì trả {pending, need} (chưa đủ thời gian), không tính dở dang.
  function fwd(P, vk, D, months) {
    const B = P.views[vk]?.basket || [], V = P.vn_index || [];
    const i0 = onOrBefore(B, D); if (i0 < 0 || !B.length) return null;
    const need = addMonthsDate(D, months);
    if (B[B.length - 1][0] < need) return {pending: true, need, start: B[i0][0], months};
    const i1 = onOrBefore(B, need); if (i1 <= i0) return null;
    return {...span(B, V, i0, i1), months};
  }
  // Một nguồn chữ cho lợi suất rổ / VN-Index (thẻ, câu kết luận, thẻ tóm tắt, tooltip): chênh tính trên số chưa làm tròn.
  // Nếu (rổ làm tròn 1 chữ số − VN-Index làm tròn 1 chữ số) ≠ chênh làm tròn 1 chữ số thì cả ba số hiện 2 chữ số để cộng trừ khớp.
  function relView(r) {
    if (!r || !fin(r.ret)) return null;
    const a = r.ret * 100, b = fin(r.bench) ? r.bench * 100 : null, x = r.excess_pp;
    const r1 = v => Math.sign(v) * Math.round(Math.abs(v) * 10);
    const d = fin(b) && fin(x) && r1(a) - r1(b) !== r1(x) ? 2 : 1;
    return {d, start: r.start, end: r.end, up: fin(x) ? x >= 0 : null,
      ret: sg(a, d) + '%', bench: fin(b) ? sg(b, d) + '%' : '—',
      excess: fin(x) ? sg(x, d) + ' đ.p.' : '—', excessFull: fin(x) ? sg(x, d) + ' điểm phần trăm' : '—',
      excessAbs: fin(x) ? nf(Math.abs(x), d) : '—'};
  }

  // Lợi nhuận một quý thành chữ: nền ≤ 0 hoặc đổi dấu thì ghi chênh lệch tỷ đồng, không ghi %.
  function npatText(row) {
    if (!row) return 'chưa có quý nào đã công bố';
    const n = fin(row.npat) ? nf(row.npat, 0) + ' tỷ đồng' : '—';
    if (row.metric_kind === 'npat' && (row.sign_flip || !(row.npat_base > 0))) {
      const to = row.npat > 0 ? 'chuyển từ lỗ sang lãi' : 'chuyển từ lãi sang lỗ';
      return `LNST cổ đông mẹ ${n}, ${row.npat_chg >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(row.npat_chg), 1)} tỷ đồng so cùng kỳ (${row.sign_flip ? to : 'nền cùng kỳ ≤ 0'}, không tính %)`;
    }
    if (row.metric_kind === 'npat' && Math.abs(row.npat_yoy) > 5) return `LNST cổ đông mẹ ${n}, ${row.npat_chg >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(row.npat_chg), 1)} tỷ đồng so cùng kỳ (nền cùng kỳ ${nf(row.npat_base, 1)} tỷ đồng quá nhỏ để so %)`;
    if (row.metric_kind === 'npat') return `LNST cổ đông mẹ ${n}, ${pct(row.npat_yoy)} so cùng kỳ`;
    if (row.metric_kind === 'gross') return `LNST cổ đông mẹ ${n}; nền LNST cùng kỳ ≤ 0 nên dùng lợi nhuận gộp: ${pct(row.gross_yoy)} so cùng kỳ`;
    return `LNST cổ đông mẹ ${n}; chưa đủ số cùng kỳ để so (tăng trưởng có từ 2020Q1)`;
  }

  // Tóm tắt dùng chung (tab Chu kỳ ngành và thẻ ở Bức tranh ngành).
  function summary(P, vk = 'all', D = null) {
    const V = P.views[vk]; if (!V) return null;
    const Dx = D || latest(P);
    const ops = opRows(P, vk, Dx), op = [...ops].reverse().find(r => fin(r.g3)) || ops[ops.length - 1] || null;
    let run = 0; if (op) { const rg = rgOf(op.phase); for (let i = ops.indexOf(op); i >= 0 && rg && rgOf(ops[i].phase) === rg; i--) run++; }
    const evs = events(P, vk).filter(e => e.signal_known && e.signal_known <= Dx), lastEv = evs[evs.length - 1] || null;
    const fr = finRows(P, vk, Dx), fq = [...fr].reverse().find(r => r.metric_kind) || fr[fr.length - 1] || null;
    const r3 = rel(P, vk, Dx, 3), r6 = rel(P, vk, Dx, 6);
    // Ngày dự kiến của số tiếp theo: trung vị độ trễ công bố của các kỳ trước (không phải lịch chính thức).
    const opLag = median(ops.slice(-12).filter(r => r.known).map(r => days(monthEnd(r.p), r.known)));
    const nextP = op ? mAdd(ops[ops.length - 1].p, 1) : null;
    const lags = fr.filter(r => r.known).slice(-8).map(r => days(qEnd(r.q), r.known));
    const lastQ = fr.length ? fr[fr.length - 1].q : null, nextQ = lastQ ? qAdd(lastQ, 1) : null;
    const pendingB = lastEv && lastEv.B && lastEv.B.pending && !(lastEv.B.date && lastEv.B.date <= Dx) ? lastEv.B : null;
    return {
      view: vk, label: V.label, D: Dx, opSrc: String(V.op?.source || '').split(' – ')[0], latest: isLatest(P, D), scope: SCOPE[vk], tickers: V.tickers, finTickers: V.fin_tickers,
      noPhase: !!V.no_phase, phaseNote: V.op?.phase_note || '',
      op: op && {row: op, last: ops[ops.length - 1], label: V.op.label, unit: V.op.unit, phase: op.phase, phaseLabel: V.no_phase ? 'Chưa gán pha' : PHASE[op.phase] || 'Chưa rõ pha',
        regime: op.regime, regimeLabel: op.regime === 'down' && fin(op.g3) && op.g3 > 0 ? `giảm tốc (Giảm tốc/Suy giảm; sản lượng 3 tháng vẫn ${op.g3 >= 0 ? '+' : ''}${(op.g3 * 100).toFixed(1).replace('.', ',')}% so cùng kỳ, chỉ tăng chậm lại)` : REGIME[op.regime] || 'chưa xác nhận', rg: rgOf(op.phase), run, pending: !!(rgOf(op.phase) && rgOf(op.phase) !== op.regime)},
      lastEvent: lastEv, lastEventIndex: lastEv ? events(P, vk).indexOf(lastEv) : -1, pendingB,
      fin: fq && {row: fq, phaseLabel: PHASE[fq.phase] || '—', regime: fq.regime, coverage: (fq.sample || []).length + '/' + fq.n_total, text: npatText(fq)},
      px: {r3, r6, date: r3?.end || r6?.end || null},
      next: {op: nextP && {p: nextP, date: fin(opLag) ? addDays(monthEnd(nextP), opLag) : null},
        fin: nextQ && lags.length ? {q: nextQ, from: addDays(qEnd(nextQ), Math.min(...lags)), to: addDays(qEnd(nextQ), Math.max(...lags)), n: lags.length} : nextQ ? {q: nextQ} : null},
      dates: {op: ops.length ? ops[ops.length - 1].p : null, fin: lastQ, finKnown: fr.length ? fr[fr.length - 1].known : null, price: r3?.end || null}
    };
  }

  // 2–3 câu kết luận theo quy tắc + một câu "số tiếp theo".
  function sentences(S) {
    if (!S) return [];
    const out = [], o = S.op;
    if (o) {
      const r = o.row, isAll = S.view === 'all';
      const lvl = fin(r.v) ? (isAll ? `đạt ${nf(r.v, 1)} tỷ kWh` : `bình quân ${nf(r.v, 1)} triệu kWh/ngày`) : 'chưa có số tháng';
      const dTxt = fin(r.d) ? `, ${r.d >= 0 ? 'nhanh hơn' : 'chậm hơn'} tháng trước ${nf(Math.abs(r.d) * 100, 1)} đ.p.` : '';
      let s = `Vận hành (${S.scope}): ${o.label.charAt(0).toLowerCase() + o.label.slice(1)} ${mLabel(r.p)} ${lvl}; tăng trưởng 3 tháng so cùng kỳ ${pct(r.g3)}${dTxt} → ${S.noPhase ? 'chưa gán pha (chuỗi bản tin ngày còn ngắn)' : 'pha ' + o.phaseLabel}.`;
      if (!S.noPhase) s += o.regime ? ` Chế độ đã xác nhận: ${o.regimeLabel}${S.lastEvent ? `, từ tín hiệu ngày ${dmy(S.lastEvent.signal_known)}` : ''}.` : ' Chưa có chế độ được xác nhận.';
      if (o.pending) s += ` Pha tháng này ngược chế độ (${o.run} tháng), cần đủ 2 tháng liên tiếp mới thành tín hiệu mới.`;
      out.push(s);
    }
    if (S.fin) {
      const f = S.fin.row;
      const same = S.op && S.op.regime && f.regime ? (f.regime === S.op.regime ? 'cùng chiều chế độ vận hành' : 'ngược chiều chế độ vận hành') : '';
      out.push(`Lợi nhuận (nhóm DN niêm yết trong mẫu, ${S.finTickers.length} mã): ${qLabel(f.q)}${f.known ? ` đủ ≥70% số mã ngày ${dmy(f.known)}` : ''}, cùng mẫu ${S.fin.coverage} mã; ${S.fin.text} → ${f.phase === 'unclear' ? 'chưa rõ chế độ lợi nhuận' : 'chế độ lợi nhuận ' + S.fin.phaseLabel}${same ? ', ' + same : ''}.`);
    }
    const {r3, r6} = S.px;
    if (r3 || r6) {
      const part = (r, n) => { const v = relView(r); return v ? `${n} tháng (${dmy(r.start)}–${dmy(r.end)}) rổ ${v.ret} so VN-Index ${v.bench}, chênh ${v.excess}` : `${n} tháng: chưa đủ dữ liệu`; };
      out.push(`Giá (rổ ${S.tickers.length} mã tỷ trọng đều): ${part(r3, 3)}; ${part(r6, 6)}.`);
    }
    out.push(nextText(S));
    return out.filter(Boolean).map(dots);
  }
  function nextText(S) {
    const bits = nextBits(S);
    return bits.length ? 'Số tiếp theo để xác nhận hoặc phủ định: ' + bits.join('; ') + '.' : '';
  }
  function nextBits(S) {
    const bits = [], o = S.op;
    if (S.next.op && o && !S.noPhase) {
      const g = pct(o.row.g3), want = o.rg === 'up' || (!o.rg && o.regime === 'down') ? 'cao hơn' : 'thấp hơn';
      const when = S.next.op.date ? ` (dự kiến khoảng ${dmy(S.next.op.date)})` : '';
      if (o.pending) bits.push(`số vận hành ${mLabel(S.next.op.p)}${when}: tăng trưởng 3 tháng ${want} ${g} sẽ đủ 2 tháng để đổi chế độ sang ${o.rg === 'up' ? 'cải thiện' : 'suy yếu'}; ngược lại chế độ ${o.regime === 'up' ? 'cải thiện' : 'suy yếu'} giữ nguyên`);
      else if (o.rg) bits.push(`số vận hành ${mLabel(S.next.op.p)}${when}: tăng trưởng 3 tháng ${o.rg === 'up' ? 'cao hơn' : 'thấp hơn'} ${g} giữ pha hiện tại; hai tháng liên tiếp ngược chiều mới đổi chế độ`);
      else bits.push(`số vận hành ${mLabel(S.next.op.p)}${when}: cần tăng trưởng hoặc thay đổi vượt ±1% để có pha rõ`);
    }
    if (S.next.fin) {
      const w = S.next.fin.from ? ` (đủ ≥70% số mã thường trong ${dmy(S.next.fin.from)}–${dmy(S.next.fin.to)}, theo ${S.next.fin.n} quý trước)` : '';
      bits.push(`BCTC ${qLabel(S.next.fin.q)}${w}${S.pendingB ? ` – tín hiệu ngày ${dmy(S.lastEvent.signal_known)} đang chờ quý này để xác nhận lợi nhuận (B)` : ' cho biết lợi nhuận có đi cùng chiều vận hành'}`);
    }
    return bits.map(dots);
  }

  // Đoạn mở đầu (UX 12/2026): 2–3 câu bằng lời thường, lần đầu viết đầy đủ "so với cùng kỳ năm trước",
  // "lợi nhuận thuộc cổ đông công ty mẹ", "điểm phần trăm". Tách: sản lượng (toàn hệ thống/nguồn) ≠ lợi nhuận nhóm DN ≠ giá rổ.
  const PHASE_PLAIN = {
    expansion: (x) => `cao hơn cùng kỳ năm trước ${x} và tốc độ tăng đang nhanh lên`,
    slowdown: (x) => `vẫn cao hơn cùng kỳ năm trước ${x} nhưng tốc độ tăng đang chậm lại`,
    recovery: (x) => `vẫn thấp hơn cùng kỳ năm trước ${x} nhưng mức giảm đang thu hẹp`,
    contraction: (x) => `thấp hơn cùng kỳ năm trước ${x} và đang xấu đi`,
    unclear: (x, g) => `${g >= 0 ? 'cao' : 'thấp'} hơn cùng kỳ năm trước ${x}, dao động dưới ±1% nên chưa rõ pha`};
  function finPlain(row) {
    if (!row) return 'chưa có quý nào đã công bố';
    const chg = v => `${v >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(v), 1)} tỷ đồng`;
    if (row.metric_kind === 'npat' && (row.sign_flip || !(row.npat_base > 0))) return `${chg(row.npat_chg)} so với cùng kỳ năm trước (${row.sign_flip ? (row.npat > 0 ? 'chuyển từ lỗ sang lãi' : 'chuyển từ lãi sang lỗ') : 'nền cùng kỳ ≤ 0'}, không so %)`;
    if (row.metric_kind === 'npat' && Math.abs(row.npat_yoy) > 5) return `${chg(row.npat_chg)} so với cùng kỳ năm trước (nền cùng kỳ quá nhỏ để so %)`;
    if (row.metric_kind === 'npat') return `${row.npat_yoy >= 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(row.npat_yoy) * 100, 1)}% so với cùng kỳ năm trước`;
    if (row.metric_kind === 'gross') return `chưa so được vì nền cùng kỳ ≤ 0; lợi nhuận gộp ${pct(row.gross_yoy)} so với cùng kỳ năm trước`;
    return 'chưa đủ số cùng kỳ để so';
  }
  function lead(S) {
    if (!S) return [];
    const out = [], o = S.op;
    if (o && fin(o.row.g3)) {
      const r = o.row, x = nf(Math.abs(r.g3) * 100, 1) + '%';
      out.push(`${o.label}${S.view === 'all' ? '' : ' toàn hệ thống'}${S.opSrc ? ` (${S.opSrc})` : ''} trong 3 tháng tới ${mLabel(r.p)} ${S.noPhase ? `${r.g3 >= 0 ? 'cao' : 'thấp'} hơn cùng kỳ năm trước ${x} (chưa gán pha)` : (PHASE_PLAIN[r.phase] || PHASE_PLAIN.unclear)(x, r.g3)}${!S.noPhase && r.phase !== 'unclear' ? ` → pha ${o.phaseLabel}` : ''}.`);
    } else if (o) out.push(`${o.label}: chưa đủ số để tính tăng trưởng 3 tháng.`);
    if (S.fin) {
      const f = S.fin.row;
      out.push(`Lợi nhuận thuộc cổ đông công ty mẹ (LNST cổ đông mẹ) của nhóm ${S.finTickers.length} doanh nghiệp niêm yết trong mẫu ở ${qLabel(f.q)} ${finPlain(f)}.`);
    }
    const v3 = relView(S.px.r3), v6 = relView(S.px.r6);
    if (v3 || v6) {
      const a = v3 || v6, n = v3 ? 3 : 6;
      let t = `Trong ${n} tháng, rổ ${S.tickers.length} cổ phiếu ${a.ret}, VN-Index ${a.bench}: chênh ${a.up ? '+' : '−'}${a.excessAbs} điểm phần trăm (đ.p.) so VN-Index`;
      if (v3 && v6) t += `; tính 6 tháng chênh ${v6.up ? '+' : '−'}${v6.excessAbs} đ.p.`;
      out.push(t + '.');
    }
    return out.map(dots);
  }

  // Một câu giải thích kết quả của sự kiện (mô tả số, không suy ra nguyên nhân ngoài dữ liệu).
  function explain(ev) {
    if (!ev) return '';
    const p6 = ev.A?.post6, pre = ev.A?.pre3;
    const preTxt = pre && fin(pre.ret) && Math.abs(pre.ret) >= 0.08 ? ` Trong 3 tháng trước A rổ đã ${pre.ret > 0 ? 'tăng' : 'giảm'} ${nf(Math.abs(pre.ret) * 100, 1)}% (${ppt(pre.excess_pp)} so VN-Index), giá có thể đã đi trước số liệu.` : '';
    if (!p6) return `Chưa đủ 6 tháng kể từ tín hiệu A ngày ${dmy(ev.A?.date)}; kết quả 6 tháng còn trống.` + preTxt;
    const r = p6.ret, b = p6.bench, x = p6.excess_pp, R = nf(Math.abs(r) * 100, 1) + '%', X = nf(Math.abs(x), 1) + ' đ.p.';
    let s;
    if (ev.type === 'upturn') {
      if (r >= 0 && x >= 0) s = `Tín hiệu đúng chiều: rổ tăng ${R} trong 6 tháng sau A và vượt VN-Index ${X}.`;
      else if (r >= 0) s = `Tín hiệu đúng chiều (rổ tăng ${R}) nhưng rổ kém VN-Index ${X} do thị trường chung tăng mạnh hơn (VN-Index ${pct(b)}).`;
      else if (x >= 0) s = `Rổ giảm ${R} trong 6 tháng sau A nhưng giảm ít hơn VN-Index (${pct(b)}), tức vẫn vượt ${X}.`;
      else s = `Tín hiệu không đi cùng giá: rổ giảm ${R} trong 6 tháng sau A, kém VN-Index ${X}.`;
    } else {
      if (r < 0) s = `Tín hiệu đi xuống đúng chiều giá: giảm tỷ trọng tránh được mức giảm ${R} của rổ trong 6 tháng (VN-Index ${pct(b)}).`;
      else if (x >= 0) s = `Tín hiệu đi xuống nhưng rổ vẫn tăng ${R} và vượt VN-Index ${X}: giảm tỷ trọng sẽ bỏ lỡ mức tăng này.`;
      else s = `Rổ vẫn tăng ${R} sau tín hiệu đi xuống nhưng kém VN-Index ${X}: giữ rổ có lãi tuyệt đối, thua thị trường chung.`;
    }
    return dots(s + preTxt);
  }

  // Thống kê mẫu nhỏ: số sự kiện, trung vị và khoảng (không phải xác suất).
  function stats(evs) {
    const st = xs => { const a = xs.filter(fin); return a.length ? {n: a.length, median: median(a), min: Math.min(...a), max: Math.max(...a)} : {n: 0}; };
    const up = evs.filter(e => e.type === 'upturn'), dn = evs.filter(e => e.type === 'downturn');
    return {n: evs.length, up: up.length, down: dn.length,
      upExcess6: st(up.map(e => e.A?.post6?.excess_pp)), downExcess6: st(dn.map(e => e.A?.post6?.excess_pp)),
      earlyMinusWait: st(up.map(e => e.early_vs_wait?.diff_pp)), holdRet6: st(dn.map(e => e.hold_vs_reduce ? e.hold_vs_reduce.hold * 100 : null))};
  }

  // CSV của bộ lọc hiện tại: vận hành, tài chính, giá theo phiên, sự kiện (số thô, dấu chấm thập phân).
  function csv(P, vk) {
    const V = P.views[vk]; if (!V) return '';
    const q = v => v == null ? '' : typeof v === 'number' ? String(v) : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    const line = a => a.map(q).join(',');
    const L = [`# Chu kỳ ngành Điện – ${V.label} – dữ liệu dựng ${P.built_at || ''}`, `# Rổ giá: ${V.tickers.join(' ')}; mẫu tài chính: ${V.fin_tickers.join(' ')}`, ''];
    L.push(`# Vận hành: ${V.op.label} (${V.op.unit}) – ${V.op.source}`);
    const oc = ['p', 'v', 'sum3', 'g3', 'g1', 'd', 'phase', 'regime', 'signal', 'known', 'flag', 'cov3'];
    L.push(line(oc)); V.op.rows.forEach(r => L.push(line(oc.map(k => r[k]))));
    L.push('', '# Tài chính cộng gộp (tỷ đồng; tăng trưởng là tỷ lệ, cùng mẫu hai kỳ)');
    const fc = ['q', 'n', 'n_total', 'known', 'revenue', 'gross', 'npat', 'gm', 'rev_yoy', 'gross_yoy', 'npat_yoy', 'npat_chg', 'npat_base', 'sign_flip', 'npat_yoy_ex_top', 'top', 'metric', 'metric_kind', 'phase', 'regime', 'covered'];
    L.push(line([...fc, 'sample'])); V.fin.forEach(r => L.push(line([...fc.map(k => r[k]), (r.sample || []).join(' ')])));
    L.push('', '# Giá theo phiên: rổ tỷ trọng đều (giá điều chỉnh) và VN-Index');
    L.push(line(['date', 'basket', 'vnindex']));
    const vn = new Map((P.vn_index || []).map(x => [x[0], x[1]]));
    V.basket.forEach(([d, v]) => L.push(line([d, v, vn.get(d)])));
    L.push('', '# Sự kiện chuyển chế độ (A = tín hiệu vận hành, B = xác nhận lợi nhuận); lợi suất là tỷ lệ, vượt thị trường là điểm phần trăm');
    const ec = ['type', 'first_period', 'signal_period', 'A_date', 'B_status', 'B_q', 'B_date', 'B_lag_days', 'pre3_ret', 'pre3_excess_pp', 'post1_ret', 'post1_excess_pp', 'post3_ret', 'post3_excess_pp', 'post6_ret', 'post6_excess_pp', 'post6_mdd', 'early', 'wait', 'wait_entry', 'early_minus_wait_pp', 'hold', 'hold_bench'];
    L.push(line(ec));
    V.events.forEach(e => { const A = e.A || {}, B = e.B || {}, w = e.early_vs_wait || {}, h = e.hold_vs_reduce || {};
      L.push(line([e.type, e.first_period, e.signal_period, A.date, B.status, B.q, B.date, B.lag_days, A.pre3?.ret, A.pre3?.excess_pp, A.post1?.ret, A.post1?.excess_pp, A.post3?.ret, A.post3?.excess_pp, A.post6?.ret, A.post6?.excess_pp, A.post6?.mdd, w.early, w.wait, w.wait_entry, w.diff_pp, h.hold, h.bench])); });
    return L.join('\n') + '\n';
  }

  return {fin, nf, sg, pct, ppt, dmy, mLabel, qLabel, mAdd, qAdd, qEndMonth, qEnd, monthEnd, addDays, days, addMonthsDate, onOrBefore, median,
    PHASE, PHASE_WHY, REGIME, SCOPE, rgOf, pxVerdict, latest, isLatest, opRows, finRows, events, rel, fwd, relView, npatText, summary, sentences, nextText, nextBits, lead, finPlain, explain, stats, csv};
});
