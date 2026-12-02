/* Cá tra › Bức tranh ngành › 04 Chính sách (02/12/2026): xem app/pang-kit.js.
   Dữ liệu: window.PANG_POLICY (scripts/build_pangasius_policy.py từ data/pangasius/policy/*.json: Federal Register/ITA,
   USITC HTS, CBP, USTR, NOAA, báo chí trong nước — mỗi dòng có URL + trích dẫn nguyên văn).
   Mỗi sub-tab bên trong đăng ký bằng PangKit.section('policy:<khóa>') và thay câu hỏi cũ của sub-tab đó.
   Mọi nhận định tính từ dữ liệu của chính chart; mốc "hôm nay" lấy theo ngày người xem mở trang. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang' || !window.PangKit) return;
const D = window.PANG_POLICY; if (!D) return;
const K = window.PangKit, {C, nf} = K;
const fin = Number.isFinite;
const DAY = 864e5;
const T = d => Date.parse((d.length === 7 ? d + '-01' : d) + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const dmy = d => d.length === 7 ? 'T' + Number(d.slice(5, 7)) + '/' + d.slice(0, 4) : d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const addDays = (d, n) => iso(T(d) + n * DAY);
const months = (a, b) => (T(b) - T(a)) / DAY / 30.4375;
const pc = v => nf(v, v % 1 ? 1 : 0);
const TODAY = iso(Date.now());
const tall = c => c.querySelector('.pang-cv').classList.add('tall');
const height = (c, px) => { c.querySelector('.pang-cv').style.height = px + 'px'; };
const jan1 = t => Date.UTC(new Date(t).getUTCFullYear(), 0, 1);
/* Trục thời gian tuyến tính (ms). every: 'year' (vạch 1/1) hoặc số tháng giữa hai vạch (nhãn Tm/yy). */
function timeAxis(t0, t1, every) {
  const ticks = [];
  if (!every || every === 'year') {
    for (let y = new Date(t0).getUTCFullYear(); y <= new Date(t1).getUTCFullYear(); y++) { const v = Date.UTC(y, 0, 1); if (v >= t0 && v <= t1) ticks.push(v); }
  } else {
    const s = new Date(t0);
    for (let t = Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + (s.getUTCDate() > 1 ? 1 : 0), 1); t <= t1;) { ticks.push(t); const d = new Date(t); t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + every, 1); }
  }
  const step = Math.max(1, Math.ceil(ticks.length / 10));
  const lab = v => { const d = new Date(v); return !every || every === 'year' ? d.getUTCFullYear() : 'T' + (d.getUTCMonth() + 1) + '/' + String(d.getUTCFullYear()).slice(2); };
  return {type: 'linear', min: t0, max: t1, grid: {color: 'rgba(29,38,120,.07)'},
    afterBuildTicks: ax => { ax.ticks = ticks.filter((_, i) => i % step === 0).map(value => ({value})); },
    ticks: {font: K.font, maxRotation: 0, callback: lab}};
}
const KIND = {final: 'kết luận cuối', amended: 'kết luận cuối (sửa sai sót)', court: 'sửa theo phán quyết tòa', preliminary: 'sơ bộ'};
const items = {};
const reg = (k, arr) => { if (arr.length) (items[k] = items[k] || []).push(...arr); };

/* =================== CBPG cá tra theo doanh nghiệp (A-552-801) =================== */
const AD = D.ad;
if (AD?.pts?.length) {
  const PORS = AD.por.map(p => p.n);
  const ORDER = ['ANV', 'VHC', 'IDI', 'HVG', 'BIENDONG', 'NTSF', 'CASEAMEX', 'VNWIDE'].filter(c => AD.pts.some(p => p.c === c));
  const COL = {ANV: C.navy, VHC: C.teal, IDI: C.gold, HVG: C.plum, BIENDONG: C.red, NTSF: '#5b8def', CASEAMEX: '#e08a2e', VNWIDE: C.grey};
  const LISTED = new Set(['ANV', 'VHC', 'IDI', 'HVG', 'VNWIDE']);
  const at = {}; AD.pts.forEach(p => { at[p.c + '|' + p.por] = p; });
  const name = c => AD.comp[c] || c;
  const rev = Object.fromEntries((AD.rev || []).map(r => [r.c, r]));
  const prel = AD.pts.filter(p => p.kind === 'preliminary');
  const prelimPor = prel.length ? Math.max(...prel.map(p => p.por)) : null;
  const finalPor = Math.max(...AD.pts.filter(p => p.kind !== 'preliminary').map(p => p.por));

  /* 1) Lịch sử mức theo POR */
  const c1 = K.card('pg-401', 'Mức CBPG cá tra theo doanh nghiệp qua các kỳ rà soát (USD/kg)',
    'kết luận cuối từng kỳ POR (đã gồm sửa theo phán quyết tòa) · điểm rỗng: kết quả sơ bộ · không có điểm: doanh nghiệp không được rà soát kỳ đó');
  tall(c1);
  const labels = AD.por.map(p => ['POR' + p.n, p.period.slice(2, 4) + '/' + p.period.slice(7, 9)]);
  const render1 = mode => {
    const ds = ORDER.filter(c => mode === 'all' || LISTED.has(c)).map(c => {
      const meta = PORS.map(n => at[c + '|' + n] || null);
      const col = COL[c];
      return {type: 'line', label: name(c), data: meta.map(m => m ? m.v : null), _meta: meta, borderColor: col, backgroundColor: col,
        borderWidth: c === 'VNWIDE' ? 1.6 : 2, borderDash: c === 'VNWIDE' ? [5, 4] : [], spanGaps: false, pointRadius: 4, pointHoverRadius: 6,
        pointBackgroundColor: x => meta[x.dataIndex]?.kind === 'preliminary' ? '#fff' : col, pointBorderWidth: 2};
    });
    K.draw(c1, {type: 'line', data: {labels, datasets: ds}, options: {
      interaction: {mode: 'nearest', intersect: true},
      plugins: {tooltip: {callbacks: {
        title: x => x.length ? 'POR' + PORS[x[0].dataIndex] + ' (' + AD.por[x[0].dataIndex].period.replace('-', '–') + ')' : '',
        label: x => {
          const m = x.dataset._meta[x.dataIndex]; if (!m) return '';
          const first = m.hist[0];
          let s = `${x.dataset.label}: ${nf(m.v, 2)} USD/kg · ${KIND[m.kind] || m.kind} · FR ${m.doc} (${dmy(m.date)})`;
          if (first && first[2] !== m.doc && first[0] !== m.v) s += ` · ban đầu ${nf(first[0], 2)} (FR ${first[2]})`;
          return s;
        }}}},
      scales: {x: K.xAxis(), y: K.axis('USD/kg', {beginAtZero: true})}}});
  };
  K.seg(c1, [['all', 'Tất cả'], ['listed', 'Doanh nghiệp niêm yết']], 'all', render1); render1('all');
  K.src(c1, 'Federal Register (Bộ Thương mại Mỹ – ITA), kết quả rà soát hành chính lệnh CBPG A-552-801');
  {
    const F = AD.pts.filter(p => p.por === finalPor && p.c !== 'VNWIDE' && p.kind !== 'preliminary').sort((a, b) => b.v - a.v);
    let t = F.length ? `Kết luận cuối POR${finalPor} (${dmy(F[0].date)}): ` + F.map(p => `${name(p.c)} ${nf(p.v, 2)}`).join('; ') + ' USD/kg' : '';
    const P = prelimPor ? prel.filter(p => p.por === prelimPor && p.c !== 'VNWIDE').sort((a, b) => b.v - a.v) : [];
    if (P.length) t += `; sơ bộ POR${prelimPor} (${dmy(P[0].date)}): ` + P.map(p => `${name(p.c)} ${nf(p.v, 2)}`).join('; ') + ' USD/kg';
    if (t) t += '.';
    if (rev.VHC) t += ` Vĩnh Hoàn được rút khỏi lệnh từ ${dmy(rev.VHC.date)} (áp dụng cho hàng nhập từ ${dmy(rev.VHC.eff)}).`;
    K.insight(c1, t.trim());
  }

  /* 2) Mức cuối gần nhất so với sơ bộ kỳ mới nhất */
  let has402 = false;
  const lastFinal = c => AD.pts.filter(p => p.c === c && p.kind !== 'preliminary').sort((a, b) => b.por - a.por)[0];
  const pre = c => prelimPor ? prel.find(p => p.c === c && p.por === prelimPor) : null;
  const rows = ORDER.filter(c => !rev[c]).map(c => ({c, f: lastFinal(c), p: pre(c)})).filter(r => r.f || r.p)
    .sort((a, b) => (b.p?.v ?? b.f?.v ?? 0) - (a.p?.v ?? a.f?.v ?? 0));
  if (rows.some(r => r.p)) {
    has402 = true;
    const c2 = K.card('pg-402', `Mức CBPG kết luận cuối gần nhất và sơ bộ POR${prelimPor} (USD/kg)`,
      'kết luận cuối gần nhất của từng doanh nghiệp (kỳ POR ghi trong chú thích) · Vĩnh Hoàn đã rút khỏi lệnh nên không còn trong chart');
    tall(c2);
    K.draw(c2, {type: 'bar', data: {labels: rows.map(r => name(r.c)), datasets: [
      {label: 'Kết luận cuối gần nhất', data: rows.map(r => r.f ? r.f.v : null), _m: rows.map(r => r.f), backgroundColor: C.light, borderRadius: 2},
      {label: `Sơ bộ POR${prelimPor}`, data: rows.map(r => r.p ? r.p.v : null), _m: rows.map(r => r.p), backgroundColor: C.navy, borderRadius: 2}]},
      options: {indexAxis: 'y', plugins: {tooltip: {callbacks: {label: x => {
        const m = x.dataset._m[x.dataIndex]; if (!m) return '';
        return `${x.dataset.label}: ${nf(m.v, 2)} USD/kg · POR${m.por} · FR ${m.doc} (${dmy(m.date)})`;
      }}}}, scales: {x: K.axis('USD/kg', {beginAtZero: true}), y: K.xAxis({ticks: {font: K.font, autoSkip: false}})}}});
    K.src(c2, 'Federal Register (Bộ Thương mại Mỹ – ITA), lệnh CBPG A-552-801');
    const ch = rows.filter(r => r.f && r.p && r.c !== 'VNWIDE').map(r => Object.assign({d: r.p.v - r.f.v}, r));
    const up = ch.filter(r => r.d > 0).sort((a, b) => b.d - a.d);
    if (ch.length) {
      let t = `Sơ bộ POR${prelimPor} cao hơn mức cuối gần nhất ở ${up.length}/${ch.length} doanh nghiệp`;
      if (up.length) t += `; tăng mạnh nhất ${name(up[0].c)} +${nf(up[0].d, 2)} USD/kg (${nf(up[0].f.v, 2)} → ${nf(up[0].p.v, 2)})`;
      K.insight(c2, t + '. Mức sơ bộ chưa phải mức áp chính thức cho tới khi có kết luận cuối.');
    }
  }
  const revTxt = rev.VHC ? ` · Vĩnh Hoàn rút khỏi lệnh ${dmy(rev.VHC.date)}` : '';
  reg('policy:ad', [
    {grp: 'Mức CBPG theo doanh nghiệp'},
    {q: 'Mỗi doanh nghiệp cá tra chịu mức CBPG bao nhiêu qua các kỳ?', id: 'pg-q-ad-hist',
      meta: `USD/kg · POR${PORS[0]} → POR${PORS.at(-1)} · lệnh A-552-801, áp riêng từng doanh nghiệp${revTxt}`, take: ['pg-401']},
    ...(has402 ? [{q: `Kết quả sơ bộ POR${prelimPor} thay đổi mức thuế thế nào?`, id: 'pg-q-ad-now',
      meta: `USD/kg · kết luận cuối gần nhất so với sơ bộ POR${prelimPor}`, take: ['pg-402']}] : [])]);
}

/* =================== Lịch rà soát POR & hoàng hôn =================== */
const POR = D.por || [], RULE = D.rule || {days: 120, max: 180, ref: '19 CFR 351.213(h)'};
if (POR.length) {
  /* Hạn theo 19 CFR 351.213(h): sơ bộ 245 ngày sau ngày cuối tháng kỷ niệm (tháng 8), gia hạn tối đa 365 ngày;
     kết luận cuối 120 ngày sau ngày đăng sơ bộ, gia hạn tối đa 180 ngày. */
  const annivEnd = r => r.e.slice(0, 4) + '-08-31';
  const dl = r => r.pre ? [r.pre[0], addDays(r.pre[0], RULE.days), addDays(r.pre[0], RULE.max), 'kết luận cuối']
    : [r.ini[0], addDays(annivEnd(r), 245), addDays(annivEnd(r), 365), 'sơ bộ'];
  const c3 = K.card('pg-411', `Lịch rà soát hành chính POR${POR[0].n}–POR${POR.at(-1).n} (năm)`,
    'nhạt: kỳ POR · vàng: khởi xướng → sơ bộ · xanh đậm: sơ bộ → kết luận cuối · khung nét đứt: hạn theo luật cho kỳ chưa có kết luận');
  tall(c3);
  const lab = POR.map(r => `POR${r.n} (${r.s.slice(2, 4)}/${r.e.slice(2, 4)})`);
  const seg = f => POR.map(r => { const v = f(r); return v ? [T(v[0]), T(v[1])] : null; });
  const ds = [
    {label: 'Kỳ rà soát (POR)', data: seg(r => [r.s, r.e]), backgroundColor: C.pale},
    {label: 'Khởi xướng → sơ bộ', data: seg(r => r.pre ? [r.ini[0], r.pre[0]] : null), backgroundColor: C.gold},
    {label: 'Sơ bộ → kết luận cuối', data: seg(r => r.pre && r.fin ? [r.pre[0], r.fin[0]] : null), backgroundColor: C.navy},
    {label: 'Hạn theo luật', data: seg(r => r.fin ? null : [dl(r)[0], dl(r)[1]]), backgroundColor: 'rgba(41,56,168,.25)', borderColor: C.blue, borderWidth: 1, borderDash: [3, 3]},
    {label: 'Gia hạn tối đa', data: seg(r => r.fin ? null : [dl(r)[1], dl(r)[2]]), backgroundColor: 'rgba(41,56,168,.10)', borderColor: C.light, borderWidth: 1, borderDash: [3, 3]}];
  ds.forEach(d => Object.assign(d, {grouped: false, borderSkipped: false, barPercentage: .72, categoryPercentage: .9}));
  const t0 = jan1(T(POR[0].s)), t1 = Math.max(...POR.map(r => T(r.fin ? r.fin[0] : dl(r)[2])), Date.now()) + 20 * DAY;
  K.draw(c3, {type: 'bar', data: {labels: lab, datasets: ds}, options: {indexAxis: 'y',
    interaction: {mode: 'nearest', intersect: true},
    plugins: {tooltip: {callbacks: {label: x => {
      const r = POR[x.dataIndex], v = x.raw; if (!v) return '';
      let s = `${x.dataset.label}: ${dmy(iso(v[0]))} → ${dmy(iso(v[1]))}`;
      if (x.datasetIndex === 1) s += ` · FR ${r.ini[1]} → FR ${r.pre[1]}`;
      if (x.datasetIndex === 2) s += ` · FR ${r.pre[1]} → FR ${r.fin[1]}`;
      if (x.datasetIndex >= 3) s += ` · hạn ${dl(r)[3]} theo ${RULE.ref}`;
      return s;
    }}}},
    scales: {x: timeAxis(t0, t1), y: {grid: {display: false}, ticks: {font: K.font, autoSkip: false}}}}});
  K.src(c3, `Federal Register (Bộ Thương mại Mỹ – ITA); hạn theo ${RULE.ref}`);
  const done = POR.filter(r => r.pre && r.fin);
  const recent = done.slice(-9), lastDone = done.at(-1);
  const avg = recent.reduce((s, r) => s + months(r.e, r.fin[0]), 0) / recent.length;
  let t3 = `POR${recent[0].n}–POR${lastDone.n}: kết luận cuối ra trung bình ${nf(avg, 1)} tháng sau khi hết kỳ; POR${lastDone.n} mất ${nf(months(lastDone.e, lastDone.fin[0]), 1)} tháng (kết luận ${dmy(lastDone.fin[0])}).`;
  POR.filter(r => !r.fin).forEach(r => {
    const [, b, m, what] = dl(r);
    t3 += r.pre ? ` POR${r.n} có sơ bộ ${dmy(r.pre[0])}, hạn ${what} ${dmy(b)} (gia hạn tối đa ${dmy(m)}).`
      : ` POR${r.n} khởi xướng ${dmy(r.ini[0])}, hạn ${what} ${dmy(b)} (gia hạn tối đa ${dmy(m)}).`;
  });
  K.insight(c3, t3);

  /* Thời gian xử lý từng kỳ */
  const c4 = K.card('pg-412', 'Thời gian từ hết kỳ POR đến kết luận cuối (tháng)', 'hai đoạn: hết kỳ → sơ bộ, sơ bộ → kết luận cuối');
  K.draw(c4, {type: 'bar', data: {labels: done.map(r => 'POR' + r.n), datasets: [
    {label: 'Hết kỳ → sơ bộ', data: done.map(r => months(r.e, r.pre[0])), backgroundColor: C.gold, borderRadius: 2},
    {label: 'Sơ bộ → kết luận cuối', data: done.map(r => months(r.pre[0], r.fin[0])), backgroundColor: C.navy, borderRadius: 2}]},
    options: {plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${nf(x.parsed.y, 1)} tháng`,
      footer: x => { if (!x.length) return ''; const r = done[x[0].dataIndex]; return `Tổng: ${nf(months(r.e, r.fin[0]), 1)} tháng · kết luận ${dmy(r.fin[0])}`; }}}},
      scales: {x: K.xAxis({stacked: true}), y: K.axis('tháng', {stacked: true, beginAtZero: true})}}});
  K.src(c4, 'Federal Register (Bộ Thương mại Mỹ – ITA)');
  {
    const tot = done.map(r => ({n: r.n, m: months(r.e, r.fin[0]), p: (T(r.fin[0]) - T(r.pre[0])) / DAY}));
    const mx = tot.reduce((a, b) => b.m > a.m ? b : a);
    const over = tot.filter(x => x.p > RULE.days).length;
    K.insight(c4, `Kỳ lâu nhất là POR${mx.n} (${nf(mx.m, 1)} tháng). ${over}/${tot.length} kỳ có kết luận cuối sau hơn ${RULE.days} ngày kể từ sơ bộ (mức luật định khi chưa gia hạn).`);
  }

  /* Rà soát hoàng hôn */
  const S = D.sunset;
  if (S?.rows?.length) {
    const c5 = K.card('pg-413', 'Lệnh CBPG cá tra qua các lần rà soát hoàng hôn (năm)', `lệnh A-552-801 ban hành ${dmy(S.order.date)} · vàng: khởi xướng → kết luận của DOC · xanh: → quyết định duy trì lệnh`);
    const ds5 = [
      {label: 'Khởi xướng → kết luận DOC', data: S.rows.map(r => [T(r.ini[0]), T(r.fin[0])]), backgroundColor: C.gold},
      {label: 'Kết luận DOC → duy trì lệnh', data: S.rows.map(r => [T(r.fin[0]), T(r.cont[0])]), backgroundColor: C.navy}];
    ds5.forEach(d => Object.assign(d, {grouped: false, borderSkipped: false, barPercentage: .6}));
    K.draw(c5, {type: 'bar', data: {labels: S.rows.map(r => `Lần ${r.n}`), datasets: ds5}, options: {indexAxis: 'y',
      interaction: {mode: 'nearest', intersect: true},
      plugins: {tooltip: {callbacks: {label: x => {
        const r = S.rows[x.dataIndex];
        return x.datasetIndex === 0 ? `Khởi xướng ${dmy(r.ini[0])} (FR ${r.ini[1]}) → kết luận ${dmy(r.fin[0])} (FR ${r.fin[1]})` + (fin(r.m) ? ` · biên độ đến ${nf(r.m, 2)}%` : '')
          : `Duy trì lệnh ${dmy(r.cont[0])} (FR ${r.cont[1]})`;
      }}}},
      scales: {x: timeAxis(jan1(T(S.rows[0].ini[0])), Date.UTC(new Date(T(S.rows.at(-1).cont[0])).getUTCFullYear() + 1, 0, 1)),
        y: {grid: {display: false}, ticks: {font: K.font}}}}});
    K.src(c5, 'Federal Register (Bộ Thương mại Mỹ – ITA)');
    const last = S.rows.at(-1), gaps = S.rows.slice(1).map((r, i) => months(S.rows[i].cont[0], r.cont[0]) / 12);
    const mm = [...S.rows].reverse().find(r => fin(r.m));
    K.insight(c5, `Lệnh đã qua ${S.rows.length} lần rà soát hoàng hôn, lần gần nhất duy trì ngày ${dmy(last.cont[0])}; các lần cách nhau bình quân ${nf(gaps.reduce((a, b) => a + b, 0) / gaps.length, 1)} năm.`
      + (mm ? ` Kết luận lần ${mm.n}: bỏ lệnh có thể làm bán phá giá tái diễn với biên độ đến ${nf(mm.m, 2)}%.` : ''));
  }
  const hasSun = !!D.sunset?.rows?.length;
  reg('policy:por', [
    {grp: 'Rà soát hành chính hằng năm'},
    {q: 'Kỳ rà soát nào đang chờ kết luận, hạn khi nào?', id: 'pg-q-por-gantt', meta: `theo ngày đăng Federal Register · hạn theo ${RULE.ref}: sơ bộ 245 ngày sau tháng kỷ niệm (tháng 8), kết luận cuối ${RULE.days} ngày sau sơ bộ`, take: ['pg-411']},
    {q: 'Mỗi kỳ mất bao lâu, lệnh có còn được duy trì?', id: 'pg-q-por-time', meta: 'tháng · kỳ đã có kết luận cuối · rà soát hoàng hôn 5 năm một lần', take: ['pg-412', ...(hasSun ? ['pg-413'] : [])], pair: hasSun}]);
}

/* =================== Thuế Mỹ chung =================== */
const TAR = D.tariff || [];
if (TAR.length) {
  const KEYS = [['ieepa', 'Thuế đối ứng (IEEPA)', C.gold], ['s122', 'Phụ thu Mục 122', C.teal], ['s301', 'Mục 301', C.navy]].filter(([k]) => TAR.some(l => l.k === k));
  const start = TAR.reduce((a, l) => l.s < a ? l.s : a, TAR[0].s);
  const on = (l, d) => l.s <= d && (!l.e || d <= l.e);
  const brk = [...new Set([start, ...TAR.map(l => l.s), ...TAR.filter(l => l.e).map(l => addDays(l.e, 1)), TODAY])].filter(d => d <= TODAY).sort();
  const val = (k, d) => TAR.filter(l => l.k === k && on(l, d)).reduce((s, l) => s + l.pct, 0);
  const lay = (k, d) => TAR.find(l => l.k === k && on(l, d));
  const mfn = TAR.find(l => l.k === 'mfn'), mfnPct = mfn ? mfn.pct : 0;
  const c6 = K.card('pg-421', 'Thuế nhập khẩu Mỹ chung với cá tra phi lê Việt Nam theo lớp (% giá trị)',
    `HTSUS 0304.62 · thuế MFN ${pc(mfnPct)}% · chưa gồm CBPG (USD/kg, theo doanh nghiệp) · ngày theo hiệu lực trong văn bản gốc`);
  tall(c6);
  const ds6 = KEYS.map(([k, l, col], i) => ({type: 'line', label: l, data: brk.map(d => ({x: T(d), y: val(k, d)})), _k: k,
    borderColor: col, backgroundColor: col + 'b3', fill: i ? '-1' : 'origin', stepped: 'after', pointRadius: 0, pointHitRadius: 6, borderWidth: 1.5}));
  K.draw(c6, {type: 'line', data: {datasets: ds6}, options: {
    interaction: {mode: 'index', intersect: false},
    plugins: {tooltip: {callbacks: {
      title: x => x.length ? 'Từ ' + dmy(iso(x[0].parsed.x)) : '',
      label: x => { const L = lay(x.dataset._k, iso(x.parsed.x)); return L ? `${L.l}: ${pc(L.pct)}% · ${L.src}` : `${x.dataset.label}: 0%`; },
      footer: x => { if (!x.length) return ''; const d = iso(x[0].parsed.x); return `Tổng thuế % (gồm MFN ${pc(mfnPct)}%): ${pc(KEYS.reduce((a, [k]) => a + val(k, d), 0) + mfnPct)}%`; }}}},
    scales: {x: timeAxis(T(start), Date.now(), 3), y: K.axis('%', {stacked: true, beginAtZero: true})}}});
  K.src(c6, 'Federal Register (sắc lệnh, tuyên bố của Tổng thống Mỹ; USTR), Biểu thuế HTSUS (USITC), CBP');
  {
    const now = TAR.filter(l => l.k !== 'mfn' && on(l, TODAY));
    let t = now.length ? `Từ ${dmy(now.map(l => l.s).sort().at(-1))} cá tra phi lê Việt Nam vào Mỹ chịu ${now.map(l => `${l.l} ${pc(l.pct)}%`).join(' + ')} (MFN ${pc(mfnPct)}%), cộng riêng CBPG theo doanh nghiệp.`
      : `Hiện không còn lớp thuế chung nào ngoài MFN ${pc(mfnPct)}%.`;
    const lasting = TAR.filter(l => l.k !== 'mfn' && (!l.e || (T(l.e) - T(l.s)) / DAY >= 30)).sort((a, b) => b.pct - a.pct)[0];
    if (lasting) t += ` Lớp cao nhất kéo dài trên 1 tháng: ${lasting.l} ${pc(lasting.pct)}% (${dmy(lasting.s)}–${lasting.e ? dmy(lasting.e) : 'nay'}).`;
    K.insight(c6, t);
  }
  reg('policy:tariff', [
    {grp: 'Thuế Mỹ chung, cộng thêm CBPG'},
    {q: 'Ngoài CBPG, cá tra vào Mỹ chịu thêm những lớp thuế nào?', id: 'pg-q-tariff', meta: '% giá trị · theo ngày hiệu lực · HTSUS 0304.62 không nằm trong danh mục miễn của Mục 122, Mục 301', take: ['pg-421']}]);
}

/* =================== Dòng thời gian dạng chấm (IUU, MMPA, văn bản) =================== */
function dotTimeline(c, rows, pts, opts) {
  // rows: nhãn trục dọc; pts: [{t, y, g, col, l, d, src}]; opts.span: [{y, a, b, label, col, tip}]
  const ds = (opts.span || []).map(s => ({type: 'line', label: s.label, data: [{x: s.a, y: s.y}, {x: s.b, y: s.y}], borderColor: s.col, backgroundColor: s.col,
    borderWidth: 10, pointRadius: 0, pointHitRadius: 8, borderCapStyle: 'butt', _span: s}));
  [...new Set(pts.map(p => p.g))].forEach(g => {
    const pp = pts.filter(p => p.g === g);
    ds.push({type: 'scatter', label: g, data: pp.map(p => ({x: p.t, y: p.y})), _p: pp, backgroundColor: pp[0].col, borderColor: '#fff', borderWidth: 1.5, pointRadius: 7, pointHoverRadius: 9});
  });
  K.draw(c, {type: 'scatter', data: {datasets: ds}, options: {interaction: {mode: 'nearest', intersect: true},
    plugins: {legend: {display: opts.legend !== false}, tooltip: {callbacks: {
      title: () => '',
      label: x => { const p = x.dataset._p?.[x.dataIndex]; if (p) return [p.d + ' · ' + p.l, ...(p.src ? ['Nguồn: ' + p.src] : [])]; const s = x.dataset._span; return s ? `${s.label}: ${s.tip}` : ''; }}}},
    scales: {x: timeAxis(opts.t0, opts.t1, opts.every), y: {type: 'linear', min: -0.6, max: rows.length - 0.4, reverse: true, grid: {display: false},
      afterBuildTicks: ax => { ax.ticks = rows.map((_, i) => ({value: i})); }, ticks: {font: K.font, callback: v => rows[v] ?? ''}}}}});
}

/* =================== IUU =================== */
const IUU = D.iuu;
if (IUU?.ev?.some(e => e.kind === 'inspect')) {
  const ev = IUU.ev, card0 = ev.find(e => e.kind === 'card'), insp = ev.filter(e => e.kind === 'inspect');
  const c7 = K.card('pg-431', 'Thẻ vàng IUU của EC: thời gian chịu thẻ và các đợt thanh tra (năm)', 'áp cho sản phẩm thủy sản khai thác · chấm đỏ: đợt thanh tra · chấm xanh: kế hoạch khắc phục');
  const rows = ['Thẻ vàng', 'Thanh tra của EC', 'Kế hoạch khắc phục'];
  const yOf = {card: 0, inspect: 1, plan: 2};
  const pts = ev.filter(e => e.kind !== 'card').map(e => ({t: T(e.d), y: yOf[e.kind] ?? 2, g: e.kind === 'inspect' ? 'Đợt thanh tra' : 'Kế hoạch khắc phục',
    col: e.kind === 'inspect' ? C.red : C.teal, l: e.l, d: e.end ? `${dmy(e.d)}–${dmy(e.end)}` : dmy(e.d), src: e.src}));
  const yrs = card0 ? (Date.now() - T(card0.d)) / DAY / 365.25 : NaN;
  dotTimeline(c7, rows, pts, {t0: jan1(card0 ? T(card0.d) : Math.min(...pts.map(p => p.t))), t1: Date.UTC(new Date().getUTCFullYear() + 1, 0, 1),
    span: card0 ? [{y: 0, a: T(card0.d), b: Date.now(), label: 'Thời gian chịu thẻ vàng', col: C.gold, tip: `từ ${dmy(card0.d)} đến nay (${nf(yrs, 1)} năm) · ${card0.src}`}] : []});
  K.src(c7, [...new Set(ev.map(e => e.src.replace(/ \(.*\)$/, '')))].join(', '));
  const lastI = insp.at(-1);
  K.insight(c7, (card0 ? `Thẻ vàng đã kéo dài ${nf(yrs, 1)} năm (từ ${dmy(card0.d)}); ` : '') + `EC đã thanh tra ${insp.length} lần, gần nhất ${lastI.end ? dmy(lastI.d) + '–' + dmy(lastI.end) : dmy(lastI.d)}.`);
  const R = IUU.rec;
  if (R?.total) {
    const c8 = K.card('pg-432', `Tiến độ khắc phục ${R.total} khuyến nghị của EC sau thanh tra lần ${insp.length} (số khuyến nghị)`, `đến ${dmy(R.asof)}`);
    height(c8, 150);
    const parts = [['Đã khắc phục, có kiểm chứng', R.done, C.teal], ['Đang hoàn thiện', R.in_progress, C.gold], ['Đang trao đổi, làm rõ với EC', R.clarifying, C.red]];
    K.draw(c8, {type: 'bar', data: {labels: ['Khuyến nghị'], datasets: parts.map(([l, v, col]) => ({label: l, data: [v], backgroundColor: col}))},
      options: {indexAxis: 'y', plugins: {tooltip: {callbacks: {label: x => `${x.dataset.label}: ${x.raw}/${R.total} (${nf(x.raw / R.total * 100, 0)}%)`}}},
        scales: {x: K.axis('', {stacked: true, beginAtZero: true, max: R.total}), y: {stacked: true, grid: {display: false}, ticks: {display: false}}}}});
    K.src(c8, R.source);
    K.insight(c8, `Đến ${dmy(R.asof)}: ${R.done}/${R.total} khuyến nghị (${nf(R.done / R.total * 100, 0)}%) đã khắc phục có kiểm chứng; ${R.in_progress} đang hoàn thiện, ${R.clarifying} đang làm rõ với EC.`);
  }
  reg('policy:iuu', [
    {grp: 'Thẻ vàng IUU (EU)'},
    {q: 'Việc gỡ thẻ vàng IUU đang ở đâu?', id: 'pg-q-iuu', meta: 'theo mốc · thẻ vàng áp cho sản phẩm thủy sản khai thác' + (R?.asof ? ` · khuyến nghị đến ${dmy(R.asof)}` : ''),
      take: ['pg-431', ...(R?.total ? ['pg-432'] : [])]}]);
}

/* =================== MMPA (NOAA) =================== */
const MM = D.mmpa;
if (MM?.fish || MM?.ev?.length) {
  const take = [];
  const F = MM.fish;
  if (F && fin(F.approved) && fin(F.denied)) {
    const c9 = K.card('pg-441', 'Nghề cá Việt Nam theo kết luận MMPA của NOAA (số nghề cá)', `áp dụng từ ${dmy(F.asof)}`);
    height(c9, 200);
    K.draw(c9, {type: 'bar', data: {labels: ['Được chấp thuận', 'Bị từ chối, cấm vào Mỹ'], datasets: [{label: 'Số nghề cá', data: [F.approved, F.denied], backgroundColor: [C.teal, C.red], borderRadius: 3}]},
      options: {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {callbacks: {label: x => `${x.raw} nghề cá`}}},
        scales: {x: K.axis('nghề cá', {beginAtZero: true, ticks: {font: K.font, precision: 0}}), y: {grid: {display: false}, ticks: {font: K.font}}}}});
    K.src(c9, F.source);
    const re = (MM.ev || []).filter(e => e.kind === 'finding' && e.d > F.asof).at(-1);
    K.insight(c9, `Từ ${dmy(F.asof)}, ${F.denied}/${F.approved + F.denied} nghề cá khai thác của Việt Nam bị cấm vào Mỹ; nhóm này xuất sang Mỹ ${nf(F.export_usd_m_2024, 1)} triệu USD năm 2024.`
      + (re ? ` Ngày ${dmy(re.d)}: ${re.l}.` : ''));
    take.push('pg-441');
  }
  if (MM.ev?.length) {
    const c10 = K.card('pg-442', 'Các mốc MMPA với thủy sản Việt Nam (năm)', 'quy định → kết luận tương đương → lệnh cấm');
    const rows = ['Quy định', 'Kết luận của NOAA', 'Lệnh cấm nhập'];
    const yOf = {rule: 0, finding: 1, ban: 2}, col = {rule: C.grey, finding: C.teal, ban: C.red};
    const pts = MM.ev.map(e => ({t: T(e.d), y: yOf[e.kind] ?? 1, g: rows[yOf[e.kind] ?? 1], col: col[e.kind] || C.navy, l: e.l, d: dmy(e.d), src: 'FR ' + e.doc}));
    dotTimeline(c10, rows, pts, {t0: jan1(Math.min(...pts.map(p => p.t))), t1: Date.UTC(new Date().getUTCFullYear() + 1, 0, 1), legend: false});
    K.src(c10, 'Federal Register (NOAA Fisheries)');
    const ban = MM.ev.find(e => e.kind === 'ban'), rule = MM.ev.find(e => e.kind === 'rule');
    if (ban && rule) K.insight(c10, `Từ quy định ${dmy(rule.d)} đến lệnh cấm có hiệu lực ${dmy(ban.d)} mất ${nf(months(rule.d, ban.d) / 12, 1)} năm; sau đó NOAA vẫn xét lại từng nghề cá.`);
    take.push('pg-442');
  }
  if (take.length) reg('policy:mmpa', [
    {grp: 'MMPA (NOAA)'},
    {q: 'MMPA chặn bao nhiêu nghề cá Việt Nam vào Mỹ?', id: 'pg-q-mmpa', meta: 'số nghề cá · áp cho cá, sản phẩm cá đánh bắt bằng nghề khai thác thương mại', take, pair: take.length === 2}]);
}

/* =================== Mới duyệt gần đây (12 tháng) =================== */
const CAT = [['ad', 'CBPG cá tra', C.navy], ['por', 'Rà soát & hoàng hôn', C.gold], ['tariff', 'Thuế Mỹ chung', C.red], ['iuu', 'IUU (EU)', C.teal], ['mmpa', 'MMPA (NOAA)', C.plum]];
const from = addDays(TODAY, -365);
const recent = (D.docs || []).filter(d => d[0] >= from && d[0] <= TODAY);
if (recent.length) {
  const used = CAT.filter(([k]) => recent.some(d => d[1] === k));
  const c11 = K.card('pg-445', 'Văn bản, mốc chính sách 12 tháng gần nhất (theo ngày)', `từ ${dmy(from)} đến ${dmy(TODAY)} · rê chuột vào chấm để xem văn bản`);
  height(c11, Math.max(220, 60 + used.length * 48));
  const pts = recent.map(d => { const i = used.findIndex(([k]) => k === d[1]); return {t: T(d[0]), y: i, g: used[i][1], col: used[i][2], l: d[2], d: dmy(d[0]), src: d[3]}; });
  dotTimeline(c11, used.map(x => x[1]), pts, {t0: T(from), t1: Date.now() + 5 * DAY, every: 2, legend: false});
  K.src(c11, 'Federal Register (ITA, NOAA, USTR, Tổng thống Mỹ), CBP, Biểu thuế HTSUS, Trung tâm WTO, Báo Đấu thầu, VnEconomy, Cổng TTĐT Hà Tĩnh');
  const last = recent.at(-1);
  const top = used.map(([k, l]) => [l, recent.filter(d => d[1] === k).length]).sort((a, b) => b[1] - a[1])[0];
  K.insight(c11, `12 tháng qua có ${recent.length} văn bản, mốc chính sách liên quan cá tra; nhiều nhất là nhóm ${top[0]} (${top[1]}). Mới nhất ${dmy(last[0])}: ${last[2]}.`);
  reg('policy:docs', [{q: '12 tháng qua có văn bản nào mới?', id: 'pg-q-docs', meta: 'theo ngày đăng hoặc ngày hiệu lực · mới nhất ở bên phải', take: ['pg-445']}]);
}

Object.entries(items).forEach(([k, v]) => K.section(k, v));
})();
