/* Bán lẻ › Bức tranh ngành › 06 Chính sách (02/12/2026): làm lại theo flow tab Chính sách của Điện (Dien/app/power-policy.js).
   Nhóm (nút, theo chỗ chính sách đánh vào chuỗi giá trị) → cột mục lục trái → module: số + câu hỏi · 1 dòng insight · chart
   (.viz-block, dòng "Nguồn:" góc phải) · chip hướng tác động theo phân khúc / kênh tài chính / mã · "Giải thích & căn cứ" gập.
   Dữ liệu: window.RETAIL_POLICY_DB (data/retail-policy.js ← scripts/build_retail_policy.py ← data/retail/policy/*.json);
   phần trình bày ở DB.presentation (data/retail/policy/modules.json). Số trong chart đọc từ parameters, milestones, indicators
   của cùng database; điểm bán nhà thuốc đọc window.RETAIL_BIZMAP. Thêm văn bản: sửa JSON rồi chạy build.
   Gắn vào #rf-pm-root do retail-frame.js dựng. Nhóm/module đang mở lưu ở ?policy=&m= như Điện. Link cũ #pm-v-* → module tương ứng.
   Bẫy: table-fold.js / site-navigation.js tự gập bảng, chèn dòng thời gian vào bảng/ul → guard() đặt data-no-fold/data-fs-bars/data-fs-tl.
   Id chart tăng toàn cục (rpc-N). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'retail' || document.body.dataset.pkg) return;
const DB = window.RETAIL_POLICY_DB, PR = DB && DB.presentation;
if (!PR) return;

/* ---------- helpers ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const dmy = d => !d ? '' : d.length === 4 ? d : d.length === 7 ? `${d.slice(5, 7)}/${d.slice(0, 4)}` : `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const ts = d => Date.parse(d.length === 4 ? d + '-01-01' : d.length === 7 ? d + '-01' : d);
const TODAY = new Date().toISOString().slice(0, 10);
const by = (a, k) => Object.fromEntries((a || []).map(x => [x[k], x]));
const DOC = by(DB.documents, 'document_id'), POL = by(DB.policies, 'policy_id'), PAR = by(DB.parameters, 'parameter_id'), MIL = by(DB.milestones, 'milestone_id');
const IND = by(DB.indicators, 'indicator_id'), MODS = by(PR.modules, 'id');
const paramsOf = (pid, f = {}) => (DB.parameters || []).filter(x => x.policy_id === pid && Object.entries(f).every(([k, v]) => x[k] === v));
const T = (x, y, s, cls, extra = '') => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}"${cls ? ` class="${cls}"` : ''}${extra}>${esc(s)}</text>`;
const C = k => `style="fill:var(--rp-${k})"`, S = k => `style="stroke:var(--rp-${k})"`;
const niceMax = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
const docNo = d => esc(d.document_number).replace(/\//, '/​'); // ký tự rộng 0: chart-source.js không nhầm "01/2025" là ngày tháng rồi cắt
const docLink = id => { const d = DOC[id]; return d ? (d.source_url ? `<a href="${esc(d.source_url)}" target="_blank" rel="noopener">${docNo(d)}</a>` : docNo(d)) : ''; };
const srcHtml = list => (list || []).map(s => s.doc ? docLink(s.doc) : s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)).filter(Boolean).join(' · ');
const tipAttr = s => s ? ` data-tip="${esc(s)}"` : '';
const ARROW = {up: '▲', down: '▼', flat: '►'}, DIRW = {up: 'Có lợi', down: 'Bất lợi', flat: 'Trung tính'};
const TKW = {direct: 'Trực tiếp', indirect: 'Gián tiếp', potential: 'Tiềm năng'};
let seq = 0;
const draws = [];
// Chart SVG vẽ theo bề rộng thật (khung ẩn có bề rộng 0 → vẽ khi hiện, qua ResizeObserver).
const box = draw => { const id = 'rpc-' + (++seq); draws.push([id, draw]); return `<div class="rp-chart" id="${id}"></div>`; };
const range = s => s.upper == null ? 'trên ' + nf(s.lower) : `${nf(s.lower)} – ${nf(s.upper)}`;

/* ---------- dữ liệu tính từ database ---------- */
function pitRows(v) {
  const ded = paramsOf('pit-deduction'), self = ded.find(x => /bản thân/.test(x.parameter_name)), dep = ded.find(x => /phụ thuộc/.test(x.parameter_name));
  const br = paramsOf('pit-law', {parameter_name: 'Thuế suất bậc'}), sch = k => br.filter(x => x.subject_category === k).sort((a, b) => a.lower - b.lower);
  const oldS = sch('Biểu cũ'), newS = sch('Biểu mới'), n = v.deps || 0;
  const tax = (ti, s) => s.reduce((a, b) => a + Math.max(0, Math.min(ti, b.upper == null ? Infinity : b.upper) - b.lower) * b.new_value / 100, 0);
  return {self, dep, oldS, newS, rows: (v.incomes || []).map(I => ({I,
    old: tax(Math.max(0, I - self.previous_value - n * (dep?.previous_value || 0)), oldS),
    now: tax(Math.max(0, I - self.new_value - n * (dep?.new_value || 0)), newS)}))};
}
function bizmapGroup(g) {
  const B = window.RETAIL_BIZMAP; if (!B || !B.chains) return null;
  const rows = Object.values(B.chains).filter(c => c.group === g && fin(c.stores)).sort((a, b) => b.stores - a.stores);
  return rows.length ? {rows, date: B.source_updated || (B.captured_at || '').slice(0, 10)} : null;
}

/* ---------- chart từng module ---------- */
function mountCT(host, model, kind) {
  // Đi qua ChartTypes (nút đổi kiểu chart, chú giải bấm ẩn/hiện) như chart ngành khác.
  if (!window.ChartTypes) return;
  model.width = host.clientWidth || 640;
  ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, kind); });
}
const VIZ = {
  pit(m) {
    const {rows} = pitRows(m.viz);
    return {after: host => mountCT(host, {categories: rows.map(r => nf(r.I) + ' triệu'), series: [
      {name: 'Quy định trước 2026 (giảm trừ 11 triệu, 7 bậc)', color: '#8D96D6', values: rows.map(r => +r.old.toFixed(2))},
      {name: 'Quy định từ 7/2026 (giảm trừ 15,5 triệu, 5 bậc)', color: '#1D2678', values: rows.map(r => +r.now.toFixed(2))}],
      unit: 'triệu đồng', digits: 2, labels: true, key: 'rp-11-pit', aria: 'Thuế TNCN phải nộp mỗi tháng theo thu nhập'}, 'bar')};
  },
  vat(m) {
    const v = m.viz, per = paramsOf(v.policy, {parameter_name: 'Đợt áp dụng'}).sort((a, b) => a.effective_from < b.effective_from ? -1 : 1);
    const lastEnd = per.at(-1)?.effective_to;
    return {html: box(w => {
      const W = Math.max(300, w), H = 230, L = 36, R = w < 560 ? 12 : 150, Tp = 22, B = 26, iw = W - L - R, ih = H - Tp - B;
      const x0 = ts(v.from), x1 = ts(v.to), X = t => L + (t - x0) / (x1 - x0) * iw, Y = r => Tp + ih - (r - 6) / 5 * ih;
      let g = '';
      [6, 8, 10].forEach(r => { g += `<line x1="${L}" x2="${L + iw}" y1="${Y(r)}" y2="${Y(r)}" class="rp-grid"/>` + T(L - 6, Y(r) + 4, r + '%', 'rp-ax', ' text-anchor="end"'); });
      for (let y = +v.from.slice(0, 4) + 1; y <= +v.to.slice(0, 4); y++) { const x = X(Date.UTC(y, 0, 1)); g += `<line x1="${x}" x2="${x}" y1="${Tp}" y2="${Tp + ih}" class="rp-grid"/>` + T(x + 3, H - 8, String(y), 'rp-ax' + (String(y) === TODAY.slice(0, 4) ? ' cur' : '')); }
      // đoạn 8%: khối tô + số hiệu văn bản; khoảng còn lại 10%
      const segs = []; let cur = x0;
      per.forEach(p => { const a = ts(p.effective_from), b = ts(p.effective_to) + 864e5; if (a > cur) segs.push([cur, a, 10, null]); segs.push([a, b, 8, p]); cur = b; });
      const end = ts(lastEnd) + 864e5;
      let d = '';
      segs.forEach(([a, b, r], i) => { d += (i ? `V${Y(r)}` : `M${X(a)},${Y(r)}`) + `H${X(b)}`; });
      segs.filter(s => s[3]).forEach(([a, b, , p]) => {
        const xa = X(a), xb = X(b), doc = DOC[p.legal_document_id]?.document_number || '';
        g += `<rect x="${xa}" y="${Y(8)}" width="${Math.max(1, xb - xa)}" height="${Tp + ih - Y(8)}" ${C('c3')} opacity=".6"${tipAttr(`${doc}: ${dmy(p.effective_from)} – ${dmy(p.effective_to)} · thuế suất 8%`)}/>`;
        if (xb - xa > 50) g += T((xa + xb) / 2, Y(8) + 16, doc.replace(/\/(NĐ-CP|QH15)$/, ''), 'rp-vl', ` text-anchor="middle" ${C('c1')}`);
      });
      g += `<path d="${d}" fill="none" ${S('c1')} stroke-width="2.5"/>`;
      g += `<path d="M${X(end)},${Y(8)}V${Y(10)}H${X(x1)}" fill="none" ${S('c5')} stroke-width="2.5" stroke-dasharray="6 4"/>`;
      g += R > 100 ? T(X(x1) + 6, Y(10) + 4, '10% nếu không gia hạn', 'rp-vl', ` ${C('c5')}`) + T(X(x1) + 6, Y(10) + 19, 'giá gồm thuế +1,85%', 'rp-lb')
        : T(X(end) - 4, Y(10) - 7, '2027: 10% · giá +1,85%', 'rp-vl', ` text-anchor="end" ${C('c5')}`);
      const td = ts(TODAY); if (td > x0 && td < x1) g += `<line x1="${X(td)}" x2="${X(td)}" y1="${Tp - 10}" y2="${Tp + ih}" class="rp-today"/>` + T(X(td) - 4, Tp - 12, 'Hôm nay', 'rp-ax', ' text-anchor="end"');
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Thuế suất VAT theo thời gian">${g}</svg>
        <div class="rp-legend"><span><i class="ln"></i>thuế suất áp dụng</span><span><i style="background:var(--rp-c3)"></i>đợt giảm còn 8% (mỗi đoạn một văn bản)</span><span><i class="dash" style="border-color:var(--rp-c5)"></i>từ 2027 nếu không gia hạn</span></div>`;
    })};
  },
  excise(m) {
    const v = m.viz, ps = paramsOf(v.policy, {parameter_name: 'Thuế suất'}).filter(x => fin(x.new_value) && x.product_category);
    const raw = (v.order || []).map(c => ({name: c, steps: ps.filter(x => x.product_category === c).map(x => ({year: +x.effective_from.slice(0, 4), value: x.new_value, future: x.effective_from > TODAY,
      tip: `${c}: ${nf(x.new_value)}% từ ${dmy(x.effective_from)} · ${DOC[x.legal_document_id]?.document_number || ''}`}))})).filter(r => r.steps.length);
    const sig = r => r.steps.map(s => s.year + ':' + s.value).join('|'), merged = [];
    raw.forEach(r => { const x = merged.find(q => sig(q) === sig(r)); if (x) x.name += ', ' + r.name.toLowerCase(); else merged.push({...r}); });
    const rows = merged.map((r, i) => ({...r, c: ['c1', 'c4', 'c5', 'c2'][i % 4]}));
    return {html: box(w => {
      const years = [...new Set(rows.flatMap(r => r.steps.map(s => s.year)))].sort();
      const W = Math.max(300, w), H = 260, L = 34, R = w < 560 ? 44 : 220, Tp = 16, B = 26, iw = W - L - R, ih = H - Tp - B, bw = iw / years.length;
      const hi = niceMax(Math.max(...rows.flatMap(r => r.steps.map(s => s.value)))), X = i => L + i * bw, Y = v2 => Tp + ih - v2 / hi * ih;
      let g = '';
      const cy = years.indexOf(+TODAY.slice(0, 4)); if (cy >= 0) g += `<rect x="${X(cy)}" y="${Tp}" width="${bw}" height="${ih}" class="rp-cur"/>`;
      for (let i = 0; i <= 4; i++) { const val = hi / 4 * i; g += `<line x1="${L}" x2="${L + iw}" y1="${Y(val)}" y2="${Y(val)}" class="rp-grid"/>` + T(L - 6, Y(val) + 4, nf(val), 'rp-ax', ' text-anchor="end"'); }
      years.forEach((y, i) => { g += T(X(i) + bw / 2, H - 8, String(y), 'rp-ax' + (i === cy ? ' cur' : ''), ' text-anchor="middle"'); });
      const labs = [];
      rows.forEach(r => {
        const st = years.map(y => r.steps.find(s => s.year === y));
        st.forEach((s, i) => { if (!s) return; const x = X(i), y = Y(s.value), pv = st[i - 1];
          if (pv && pv.value !== s.value) g += `<line x1="${x}" x2="${x}" y1="${Y(pv.value)}" y2="${y}" ${S(r.c)} stroke-width="2"${s.future ? ' stroke-dasharray="4 3"' : ''}/>`;
          g += `<line x1="${x}" x2="${x + bw}" y1="${y}" y2="${y}" ${S(r.c)} stroke-width="${s.future ? 2 : 3.5}"${s.future ? ' stroke-dasharray="6 4"' : ''}/>`;
          if (bw > 44 && (!pv || pv.value !== s.value)) g += T(x + bw / 2, y - 6, nf(s.value) + '%', 'rp-vl', ` text-anchor="middle" ${C(r.c)}`);
          g += `<rect x="${x}" y="${y - 8}" width="${bw}" height="16" fill="transparent"${tipAttr(s.tip)}/>`; });
        const last = st.filter(Boolean).at(-1); if (last) labs.push([Y(last.value) + 4, R > 100 ? `${r.name} ${nf(last.value)}%` : `${nf(last.value)}%`, r.c]);
      });
      labs.sort((a, b) => a[0] - b[0]).forEach((l, i, a) => { if (i && l[0] - a[i - 1][0] < 14) l[0] = a[i - 1][0] + 14; g += T(L + iw + 6, l[0], l[1], 'rp-vl', ` ${C(l[2])}`); });
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Lộ trình thuế suất TTĐB">${g}</svg>
        <div class="rp-legend">${rows.map(r => `<span><i style="background:var(--rp-${r.c})"></i>${esc(r.name)}</span>`).join('')}<span><i class="dash"></i>đã ban hành, áp dụng các năm sau</span></div>`;
    })};
  },
  bands(m) {
    const v = m.viz, n = v.bands.length, thr = PAR['hkd-threshold'];
    const cell = ([t, lv, pid]) => { const p = PAR[pid]; return `<div class="c v${lv}"${tipAttr(p ? `${p.parameter_name} · ${p.subject_category}: ${p.new_value}${DOC[p.legal_document_id] ? ' · ' + DOC[p.legal_document_id].document_number : ''}` : '')}>${esc(t)}</div>`; };
    return {html: `<div class="rp-bands" style="--n:${n}"><div class="corner"></div>${v.bands.map((b, i) => `<div class="h${i ? ' th' : ''}">${esc(b)}</div>`).join('')}
      ${v.lanes.map(l => `<div class="l">${esc(l.label)}</div>${l.cells.map(cell).join('')}`).join('')}
      <div class="corner"></div><div class="rp-axis"><span style="left:${100 / n}%">ngưỡng ${thr ? nf(thr.new_value / 1000) + ' tỷ' : ''} (trước: ${thr ? nf(thr.previous_value) + ' triệu' : ''})</span></div></div>
      <div class="rp-key"><span><i style="background:#EEF1F7;border:1px solid #d5dbea"></i>không có nghĩa vụ</span><span><i style="background:var(--rp-c2)"></i>có nghĩa vụ</span><span><i style="background:var(--rp-c1)"></i>nghĩa vụ nặng nhất</span><span>doanh thu năm, đồng · rê chuột vào ô để xem văn bản</span></div>`};
  },
  ecomtax(m) {
    const ind = IND[m.viz.indicator]; if (!ind) return {};
    const vals = (ind.values || []).map(x => ({y: x[0].slice(0, 4), v: x[1], note: x[2] || '', est: /Ước/i.test(x[2] || '')}));
    return {html: box(w => {
      const W = Math.max(280, w), H = 240, L = 40, R = 10, Tp = 26, B = 26, iw = W - L - R, ih = H - Tp - B, hi = niceMax(Math.max(...vals.map(x => x.v)) * 1.05), bw = iw / vals.length, Y = v2 => Tp + ih - v2 / hi * ih;
      let g = '';
      for (let i = 0; i <= 4; i++) { const val = hi / 4 * i; g += `<line x1="${L}" x2="${L + iw}" y1="${Y(val)}" y2="${Y(val)}" class="rp-grid"/>` + T(L - 6, Y(val) + 4, nf(val), 'rp-ax', ' text-anchor="end"'); }
      const mk = MIL[(ind.markers || [])[0]];
      if (mk) { const i = vals.findIndex(x => x.y === mk.milestone_date.slice(0, 4)); if (i >= 0) { const x = L + bw * i + bw * (+mk.milestone_date.slice(5, 7) - 1) / 12; g += `<line x1="${x}" x2="${x}" y1="${Tp - 16}" y2="${Tp + ih}" class="rp-today"/>` + T(x - 4, Tp - 10, `${dmy(mk.milestone_date)}: sàn khấu trừ thuế`, 'rp-ax', ` text-anchor="end" ${C('c5')}`); } }
      vals.forEach((x, i) => { const cx = L + bw * i + bw / 2, ww = Math.min(64, bw * .6);
        g += `<rect x="${cx - ww / 2}" y="${Y(x.v)}" width="${ww}" height="${Tp + ih - Y(x.v)}" rx="3" ${C(x.est ? 'c2' : 'c1')}${tipAttr(`${x.y}: ${nf(x.v, 1)} nghìn tỷ đồng · ${x.note}`)}/>`
          + T(cx, Y(x.v) - 6, nf(x.v, x.v % 1 ? 1 : 0), 'rp-vl', ` text-anchor="middle" ${C('c1')}`) + T(cx, H - 8, x.y + (x.est ? ' (ước)' : ''), 'rp-ax', ' text-anchor="middle"'); });
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Thu thuế từ thương mại điện tử">${g}</svg>
        <div class="rp-legend"><span><i style="background:var(--rp-c1)"></i>số cơ quan thuế công bố</span><span><i style="background:var(--rp-c2)"></i>số ước tính</span></div>`;
    })};
  },
  timeline(m) {
    const ms = m.viz.milestones.map(id => MIL[id]).filter(Boolean).sort((a, b) => a.milestone_date < b.milestone_date ? -1 : 1);
    const k = ms.findIndex(x => x.milestone_date > TODAY);
    const item = x => `<div class="rp-tl-i${x.milestone_date > TODAY ? ' fut' : ''}"${tipAttr(`${x.milestone_label} · ${DOC[x.legal_document_id]?.document_number || ''}`)}><b>${dmy(x.milestone_date)}</b><span>${esc(x.milestone_label)}</span>${x.parameter_value ? `<em>${esc(x.parameter_value)}</em>` : ''}</div>`;
    const now = '<div class="rp-tl-now" aria-label="Hôm nay"><span>Hôm nay</span></div>';
    return {html: `<div class="rp-tl">${ms.map((x, i) => (i === k ? now : '') + item(x)).join('')}${k < 0 ? now : ''}</div>
      <div class="rp-legend"><span><i style="background:var(--rp-navy);border-radius:50%;width:10px"></i>đã có hiệu lực</span><span><i style="border:2px solid var(--rp-navy);border-radius:50%;width:10px;background:transparent"></i>đã ban hành, chưa đến</span></div>`};
  },
  wage(m) {
    const v = m.viz, ps = paramsOf(v.policy, {parameter_name: v.param});
    const series = v.periods.map(([d, label], i) => ({name: label, color: ['#C9CDEB', '#8D96D6', '#1D2678'][i % 3], values: v.zones.map(z => { const p = ps.find(x => x.effective_from === d && x.subject_category === z); return p ? +(p.new_value / 1e6).toFixed(2) : null; })}));
    return {after: host => mountCT(host, {categories: v.zones, series, unit: 'triệu đồng/tháng', digits: 2, labels: true, key: 'rp-31-wage', aria: 'Lương tối thiểu tháng theo vùng'}, 'bar')};
  },
  capital(m) {
    const rows = m.viz.rows;
    return {html: box(w => {
      const narrow = w < 560, W = Math.max(300, w), lw = narrow ? 0 : Math.min(300, W * .38), rh = narrow ? 46 : 34, Tp = 6, H = Tp + rows.length * rh + 24, R = 84, iw = W - lw - R - 8;
      const X = v2 => lw + 8 + (Math.log10(v2) - 1) / 4 * iw;
      let g = '';
      [10, 100, 1000, 10000, 100000].forEach(t => { g += `<line x1="${X(t)}" x2="${X(t)}" y1="${Tp}" y2="${H - 20}" class="rp-grid"/>` + T(X(t), H - 6, nf(t), 'rp-ax', ' text-anchor="middle"'); });
      rows.forEach((r, i) => { const y = Tp + i * rh, b0 = narrow ? y + 20 : y + 8, p = PAR[r.param];
        g += narrow ? T(lw + 8, y + 13, r.label, 'rp-lb') : T(lw, y + 21, r.label, 'rp-lb', ' text-anchor="end"');
        g += `<rect x="${X(10)}" y="${b0}" width="${X(r.value) - X(10)}" height="16" rx="3" ${C(r.hl ? 'c1' : 'c2')}${tipAttr(p ? `${r.label}: ${p.new_value} · ${DOC[p.legal_document_id]?.document_number || ''} ${p.legal_clause || ''}` : '')}/>`
          + T(X(r.value) + 6, b0 + 12, `${nf(r.value)} tỷ`, 'rp-vl', ` ${C('c1')}`); });
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Vốn điều lệ tối thiểu theo loại giấy phép vàng">${g}</svg>`;
    })};
  },
  pharmacy() {
    const d = bizmapGroup('pharmacy'); if (!d) return {};
    return {html: box(w => {
      const rows = d.rows, W = Math.max(300, w), lw = Math.min(190, W * .4), rh = 30, Tp = 4, H = Tp + rows.length * rh + 8, R = 56, iw = W - lw - R, hi = Math.max(...rows.map(r => r.stores));
      let g = '';
      rows.forEach((r, i) => { const y = Tp + i * rh, nm = r.name + (r.ticker ? ` (${r.ticker})` : ''), x2 = lw + iw * r.stores / hi;
        g += T(lw - 8, y + 19, nm, 'rp-lb', ` text-anchor="end"${r.listed ? ' font-weight="700"' : ''}`) + `<rect x="${lw}" y="${y + 7}" width="${Math.max(2, x2 - lw)}" height="16" rx="3" ${C(r.listed ? 'c1' : 'c6')}${tipAttr(`${nm}: ${nf(r.stores)} điểm bán · ${r.province_count || ''} tỉnh/thành`)}/>` + T(x2 + 6, y + 19, nf(r.stores), 'rp-vl', ` ${C(r.listed ? 'c1' : 'c6')}`); });
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Điểm bán của các chuỗi nhà thuốc">${g}</svg>`;
    }), date: d.date};
  }
};
// Insight có số đọc từ dữ liệu sống (điểm bán Bizmap): {lc} {ak} {ratio}; thiếu dữ liệu → câu dự phòng.
function insightOf(m) {
  if (!/\{\w+\}/.test(m.insight)) return m.insight;
  const d = bizmapGroup('pharmacy'), get = n => d?.rows.find(r => r.name === n)?.stores;
  const lc = get('Long Châu'), ak = get('An Khang'), ph = get('Pharmacity');
  if (!fin(lc) || !fin(ak) || !fin(ph)) return m.insight_fallback || '';
  return m.insight.replace('{lc}', nf(lc)).replace('{ak}', nf(ak)).replace('{ratio}', nf(lc / ph, 1));
}

/* ---------- bảng chi tiết (chỉ trong phần gập) ---------- */
const TBL = {
  pit(m) {
    const {self, dep, oldS, newS, rows} = pitRows(m.viz);
    return `<p class="rp-tcap">Biểu thuế lũy tiến (thu nhập tính thuế, triệu đồng/tháng)</p><div class="rp-tw"><table class="rp-tbl"><thead><tr><th>Bậc</th><th>Biểu cũ (${oldS.length} bậc)</th><th>Thuế suất</th><th>Biểu mới (${newS.length} bậc)</th><th>Thuế suất</th></tr></thead><tbody>${oldS.map((x, i) => { const y = newS[i];
      return `<tr><td>${i + 1}</td><td>${range(x)}</td><td class="num">${nf(x.new_value)}%</td><td>${y ? range(y) : ''}</td><td class="num">${y ? `<b>${nf(y.new_value)}%</b>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="rp-tcap">Giảm trừ gia cảnh: bản thân ${nf(self.previous_value, 1)} → ${nf(self.new_value, 1)} triệu; người phụ thuộc ${nf(dep.previous_value, 1)} → ${nf(dep.new_value, 1)} triệu đồng/tháng</p>
      <div class="rp-tw"><table class="rp-tbl"><thead><tr><th>Thu nhập (triệu đồng/tháng)</th><th>Thuế: quy định cũ</th><th>Thuế: quy định mới</th><th>Giữ lại thêm</th></tr></thead><tbody>${rows.map(r => `<tr><td>${nf(r.I)}</td><td class="num">${nf(r.old, 2)}</td><td class="num"><b>${nf(r.now, 2)}</b></td><td class="num">${nf(r.old - r.now, 2)}</td></tr>`).join('')}</tbody></table></div>`;
  },
  wage(m) {
    const v = m.viz, ps = paramsOf(v.policy).filter(x => fin(x.new_value));
    const row = (name, pn, scale, dg) => v.zones.map(z => `<tr><td>${esc(z)} · ${name}</td>${v.periods.map(([d]) => { const p = ps.find(x => x.effective_from === d && x.subject_category === z && x.parameter_name === pn); return `<td class="num">${p ? nf(p.new_value / scale, dg) : '—'}</td>`; }).join('')}</tr>`).join('');
    const ins = (DB.parameters || []).filter(x => x.policy_id === 'social-ins' && fin(x.new_value) && x.subject_category);
    return `<div class="rp-tw"><table class="rp-tbl"><thead><tr><th></th>${v.periods.map(p => `<th>${esc(p[1])}</th>`).join('')}</tr></thead><tbody>${row('tháng (triệu đồng)', v.param, 1e6, 2)}${row('giờ (đồng)', 'Lương tối thiểu giờ', 1, 0)}</tbody></table></div>
      <p class="rp-tcap">Tỷ lệ đóng bảo hiểm bắt buộc: ${ins.map(x => `${esc(x.subject_category)} ${nf(x.new_value, 1)}%`).join(' · ')}</p>`;
  },
  ecom: () => paramTable(['ecom-tax']),
  resp: () => paramTable(['ecom-law', 'low-value-import', 'consumer'])
};
function paramTable(pids) {
  const rows = pids.flatMap(id => paramsOf(id)).filter(x => typeof x.new_value === 'string' && x.new_value.trim());
  return `<div class="rp-tw"><table class="rp-tbl"><thead><tr><th>Nội dung</th><th>Chủ thể</th><th>Quy định</th><th>Từ</th><th>Văn bản</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(x.parameter_name)}</td><td>${esc(x.subject_category || '—')}</td><td>${typeof x.previous_value === 'string' && x.previous_value && x.previous_value !== '—' ? `${esc(x.previous_value)} → ` : ''}<b>${esc(x.new_value)}</b></td><td>${dmy(x.effective_from)}</td><td>${docLink(x.legal_document_id)}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- module: câu hỏi · insight · chart · chip · phần gập ---------- */
function moduleHtml(m) {
  let viz = {};
  try { viz = (VIZ[m.viz.type] || (() => ({})))(m); } catch (e) { console.error('[retail-policy] viz', m.id, e); }
  m._after = viz.after;
  const src = srcHtml(m.sources).replace('>Bizmap.live<', `>Bizmap.live${viz.date ? ' (' + dmy(viz.date) + ')' : ''}<`);
  const chart = viz.after ? `<div class="rp-chart rp-ct" id="rpc-${++seq}"></div>` : viz.html || '';
  const docs = [...new Set((m.policies || []).flatMap(p => POL[p]?.document_ids || []))].map(docLink).filter(Boolean).join(' · ');
  const foot = `${(m.impacts || []).map(x => `<span class="rp-dc d-${x.dir}"${tipAttr(`${DIRW[x.dir]}: ${x.note || ''}`)}><b aria-hidden="true">${ARROW[x.dir]}</b>${esc(x.seg)}</span>`).join('')}`
    + `<span class="rp-sep"></span>${(m.channels || []).map(c => `<span class="rp-chan">${esc(c)}</span>`).join('')}`
    + ((m.tickers || []).length ? `<span class="rp-sep"></span>${m.tickers.map(t => `<span class="rp-chip t-${t.k}"${tipAttr(TKW[t.k] + (t.n ? ': ' + t.n : ''))}>${esc(t.t)}</span>`).join('')}` : '');
  return `<header class="rp-mh"><span class="rp-code">${esc(m.id)}</span><h3 class="rp-title">${esc(m.title)}</h3>${m.badge ? `<span class="rp-badge">${esc(m.badge)}</span>` : ''}</header>
    <p class="rp-concl">${esc(insightOf(m))}</p>
    <div class="viz-block"><div class="chart-title">${esc(m.chart_title)}</div><div class="chart-sub">${esc(m.chart_sub || '')}</div>${chart}${src ? `<div class="pw-src">Nguồn: ${src}</div>` : ''}</div>
    <div class="rp-foot">${foot}</div>
    <details class="research-fold rp-detail"><summary>Giải thích &amp; căn cứ</summary><div class="research-detail">
      <p class="rp-x">${esc(m.explain || '')}</p>${m.pitfall ? `<p class="rp-pit"><b>Điều dễ nhầm:</b> ${esc(m.pitfall)}</p>` : ''}
      <div class="rp-who">${(m.impacts || []).map(x => `<span class="d-${x.dir}"><b>${ARROW[x.dir]} ${esc(x.seg)}:</b>${esc(x.note || DIRW[x.dir])}</span>`).join('')}</div>
      ${(m.basis || []).length ? `<dl class="rp-kv">${m.basis.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${m.table && TBL[m.table] ? TBL[m.table](m) : ''}
      ${docs ? `<div class="rp-docs">Văn bản gốc: ${docs}</div>` : ''}
    </div></details>`;
}

/* ---------- dựng, nhóm, mục lục, URL ---------- */
const OLD = {'pm-v-vat': '1.2', 'pm-v-excise': '1.3', 'pm-v-pit': '1.1', 'pm-v-base': '1.1', 'pm-v-hkd': '2.1', 'pm-v-ecom': '2.3', 'pm-v-wage': '3.1', 'pm-v-gold': '3.2', 'pm-v-pharma': '3.3'};
const modId = id => 'rp-m-' + id.replace('.', '-');
const fromHash = h => { if (OLD[h]) return OLD[h]; const m = /^rp-m-(\d+)-(\d+)$/.exec(h || ''); return m && MODS[`${m[1]}.${m[2]}`] ? `${m[1]}.${m[2]}` : null; };
function guard(n) { n.querySelectorAll('table').forEach(t => { t.dataset.noFold = ''; t.dataset.fsBars = '1'; t.dataset.fsTl = '1'; }); n.querySelectorAll('ul,ol').forEach(u => { u.dataset.fsTl = '1'; }); }
function mount(root) {
  if (root.dataset.rpMounted) return; root.dataset.rpMounted = '1';
  root.classList.add('rp-root'); root.dataset.noFold = '';
  const G = PR.groups || [];
  root.innerHTML = `<nav class="rp-subnav" role="tablist" aria-label="Nhóm chính sách">${G.map(g => `<button type="button" role="tab" id="rp-tab-${g.id}" data-go="${g.id}" aria-controls="rp-pane-${g.id}">${g.n}. ${esc(g.label)}</button>`).join('')}</nav>
    ${G.map(g => `<div class="rp-tabpane" id="rp-pane-${g.id}" data-pane="${g.id}" role="tabpanel" aria-labelledby="rp-tab-${g.id}">
      <aside class="rp-toc"><p class="rp-toc-q">${esc(g.question || '')}</p><ol>${g.modules.map(id => `<li><a href="#${modId(id)}" data-mod="${id}"><span>${id}</span>${esc(MODS[id]?.short || '')}</a></li>`).join('')}</ol></aside>
      <div class="rp-mods">${g.modules.map(id => MODS[id] ? `<section class="rp-module" id="${modId(id)}" data-mod="${id}" data-block-id="${esc(MODS[id].block)}" data-update-kind="event" data-cadence="event" data-refresh-status="snapshot">${moduleHtml(MODS[id])}</section>` : '').join('')}</div></div>`).join('')}
    <div class="rp-tip" role="tooltip" hidden></div>`;
  guard(root);
  const paint = n => { const w = Math.floor(n.clientWidth); if (!w || n._w === w) return; n._w = w; try { n.innerHTML = n._draw(w); } catch (e) { console.error('[retail-policy] chart', e); } guard(n); };
  const ro = new ResizeObserver(es => es.forEach(e => paint(e.target)));
  root.querySelectorAll('.pw-src').forEach(n => { n.dataset.tidied = n.innerHTML; }); // chart-source.js không được cắt số hiệu văn bản (15/2022, 66/2025)
  draws.splice(0).forEach(([id, f]) => { const n = root.querySelector('#' + id); if (!n) return; n._draw = f; ro.observe(n); paint(n); });
  // Chart ChartTypes: dựng khi khung đã có bề rộng (tab con, nhóm đang hiện).
  const pending = new Set(Object.values(MODS).filter(m => m._after));
  const mountLater = () => pending.forEach(m => { const h = document.getElementById(modId(m.id))?.querySelector('.rp-ct'); if (!h || !h.clientWidth) return; pending.delete(m); try { m._after(h); } catch (e) { console.error('[retail-policy] chart', m.id, e); } });
  new ResizeObserver(() => mountLater()).observe(root);
  // Tooltip cho phần tử có data-tip (chip, ô, cột SVG).
  const tip = root.querySelector('.rp-tip');
  const place = e => { tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = Math.max(8, Math.min(e.clientY + 16, innerHeight - tip.offsetHeight - 8)) + 'px'; };
  root.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (!t || !root.contains(t)) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; place(e); });
  root.addEventListener('mousemove', e => { if (!tip.hidden) place(e); });
  root.addEventListener('mouseleave', () => { tip.hidden = true; });
  root.addEventListener('click', e => { const t = e.target.closest('[data-tip]'); if (t && matchMedia('(hover: none)').matches) { tip.textContent = t.dataset.tip; tip.hidden = false; place(e); } });

  const panes = [...root.querySelectorAll('.rp-tabpane')], btns = [...root.querySelectorAll('.rp-subnav button')];
  const groupOf = id => G.find(g => g.modules.includes(id))?.id;
  const setParam = (g, m) => { try { const u = new URL(location.href); u.searchParams.set('policy', g); if (m) u.searchParams.set('m', m); else u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (_) { /* file:// */ } };
  function show(g, o = {}) {
    if (!panes.some(p => p.dataset.pane === g)) g = G[0].id;
    panes.forEach(p => { p.hidden = p.dataset.pane !== g; });
    btns.forEach(b => { const on = b.dataset.go === g; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    try { sessionStorage.setItem('rp-group', g); } catch (_) { /* private mode */ }
    if (!o.silent) setParam(g, o.mod);
    requestAnimationFrame(() => { mountLater(); window.dispatchEvent(new Event('resize')); });
  }
  btns.forEach((b, i) => {
    b.addEventListener('click', () => show(b.dataset.go));
    b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.click(); n.focus(); });
  });
  root.querySelectorAll('.rp-toc').forEach(toc => toc.addEventListener('click', e => { const a = e.target.closest('a[data-mod]'); if (!a) return; e.preventDefault(); e.stopPropagation(); document.getElementById(modId(a.dataset.mod))?.scrollIntoView({block: 'start', behavior: 'smooth'}); setParam(groupOf(a.dataset.mod), a.dataset.mod); }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.dataset.mod; e.target.closest('.rp-tabpane')?.querySelectorAll('.rp-toc a').forEach(a => a.classList.toggle('active', a.dataset.mod === id)); }), {rootMargin: '-35% 0px -55% 0px'});
    root.querySelectorAll('.rp-module').forEach(n => io.observe(n));
  }
  // Link "#rp-m-…" (hoặc link cũ #pm-v-…) từ chỗ khác trên trang: mở đúng nhóm trước khi retail-frame cuộn tới.
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || root.contains(a)) return; const id = fromHash(a.getAttribute('href').slice(1)); if (!id) return; show(groupOf(id), {silent: true}); a.setAttribute('href', '#' + modId(id)); }, true);
  const q = new URLSearchParams(location.search), qm = MODS[q.get('m')] ? q.get('m') : null, hm = fromHash(location.hash.slice(1));
  let start = q.get('policy');
  if (!panes.some(p => p.dataset.pane === start)) start = (qm && groupOf(qm)) || (hm && groupOf(hm)) || (() => { try { return sessionStorage.getItem('rp-group'); } catch (_) { return null; } })();
  show(start, {silent: true});
  // Vào trang bằng ?m=2.3 hoặc #rp-m-2-3 (#pm-v-ecom cũ): retail-frame đã định tuyến trước khi module có → đưa lại qua hashchange.
  const target = qm || hm;
  if (target) setTimeout(() => {
    if (hm) { history.replaceState(history.state, '', location.pathname + location.search + '#' + modId(hm)); window.dispatchEvent(new HashChangeEvent('hashchange')); }
    else if (!root.closest('.rf-pane')?.hidden) document.getElementById(modId(qm))?.scrollIntoView({block: 'start'});
  }, 400);
}

const go = () => { const root = document.getElementById('rf-pm-root'); if (!root) return false; mount(root); return true; };
if (go()) return;
const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
mo.observe(document.body, {childList: true, subtree: true});
setTimeout(() => mo.disconnect(), 30000);
})();
