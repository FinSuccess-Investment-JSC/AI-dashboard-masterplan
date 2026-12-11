/* Dược & y tế · Bức tranh ngành › Sản xuất dược (key mfg), làm lại 03/12/2026.
   Luồng: Nguyên liệu → Sản xuất → Lợi nhuận. Chỉ dựng chart có số xác minh; số đọc từ window.PHARMA_PRODUCTION
   (data/pharma-production.js ← scripts/build_pharma_production.py), phần tính ở app/pharma-production-math.js.
   Chart không gọi API; mỗi chart có data-block-id duoc-p-*, dòng "Nguồn:" hiện sẵn và kỳ dữ liệu mới nhất của chính chuỗi.
   Chỉ mô tả dữ liệu, không nhận định. Chưa dựng (không có số xác minh): chỉ số giá nhập khẩu nguyên liệu, sản lượng,
   tiêu thụ, tồn kho ngành, thuốc đăng ký mới. */
(() => {
'use strict';
const P = window.PHARMA_PRODUCTION, M = window.PharmaProductionMath;
if (!P || !M || document.body.dataset.sector !== 'pharma') return;
// Chỗ chứa do script tạo (script dựng bố cục cũ dọn các nút trống trong tab); pharma-frame.js dời nó vào sub-tab Sản xuất dược.
const host = document.getElementById('pharma-production') || (() => { const n = document.createElement('div'); n.id = 'pharma-production'; (document.querySelector('.majorpane[data-tab="mt2"]') || document.body).append(n); return n; })();
const fin = M.fin;
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const mLabel = d => 'T' + Number(d.slice(5, 7)) + '/' + d.slice(0, 4);
const qLabel = p => /Q\d$/.test(p) ? 'Q' + p.slice(-1) + '/' + p.slice(0, 4) : p;
const SER = id => P.series[id].records;
const SRC_CUSTOMS = '<a href="https://www.customs.gov.vn/" target="_blank" rel="noopener">Hải quan</a> (số liệu tháng đã công bố; tháng chưa có lấy từ WiData)';
const SRC_CUSTOMS_WI = '<a href="https://www.customs.gov.vn/" target="_blank" rel="noopener">Hải quan</a> (tổng nhóm: bản công bố; theo nước: WiData bảng 64)';
const SRC_NSO = '<a href="https://www.nso.gov.vn/" target="_blank" rel="noopener">Cục Thống kê (NSO)</a> (biểu tháng đã công bố; tháng chưa có lấy từ WiData)';
const SRC_FIN = '<a href="https://api-finfo.vndirect.com.vn/v4/financial_statements" target="_blank" rel="noopener">BCTC hợp nhất theo quý (VNDirect finfo)</a>';
const NAVY = '#2938A8', TEAL = '#59C5C8', GOLD = '#c29100', PLUM = '#861C52', GREY = '#6b7686', RED = '#d1583f';
const CO = {DHG: '#59C5C8', IMP: '#c29100', DBD: '#2938A8', TRA: '#27af95', DMC: '#861C52', DVN: '#6b7686'};
const renders = [];

/* ---------- Khung card, nút chọn, chân chart ---------- */
function card(id, title, sub, cadence) {
  const c = el('div', 'card pr-card'); c.dataset.blockId = id; c.dataset.updateKind = 'periodic'; c.dataset.cadence = cadence; c.dataset.refreshStatus = 'snapshot';
  c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pr-ctl"></div><div class="pr-host" id="${id}-host"></div>`;
  return {el: c, host: c.querySelector('.pr-host'), ctl: c.querySelector('.pr-ctl'), sub: c.querySelector('.chart-sub'), id};
}
function seg(c, name, opts, get, set) {
  const w = el('div', 'pr-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  opts.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(get() === k));
    b.addEventListener('click', () => { if (b.disabled) return; set(k); sync(); }); w.append(b); });
  const sync = () => w.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === get())));
  c.ctl.append(w); w.sync = sync; return w;
}
function foot(c, srcHtml, period, note) {
  c.el.querySelectorAll(':scope > .pw-src, :scope > .pw-src-note').forEach(n => n.remove());
  c.el.append(el('div', 'pw-src', `Nguồn: ${srcHtml}`));
  c.el.append(el('div', 'pw-src-note', `${period ? 'Dữ liệu ' + esc(period) : ''}${note ? (period ? ' · ' : '') + esc(note) : ''}`));
}
function mount(c, key, labels, series, o = {}) {
  let a = 0; while (a < labels.length && series.every(s => !fin(s.values[a]))) a++;
  let b = labels.length - 1; while (b > a && series.every(s => !fin(s.values[b]))) b--;
  const model = {key, categories: labels.slice(a, b + 1), series: series.map(s => ({...s, values: s.values.slice(a, b + 1).map(v => fin(v) ? Math.round(v * 1000) / 1000 : null)})),
    unit: o.unit || '', digits: o.digits ?? 0, stackable: !!o.stackable, native: o.native, zeroBase: o.zeroBase !== false, aria: o.aria || key};
  if (!window.ChartTypes) { c.host.textContent = ''; return null; }
  ChartTypes.mount(c.host, model, () => { c.host.innerHTML = ChartTypes.render(model, model.native || 'bar'); });
  return model.categories.length ? model.categories.at(-1) : null;
}
const lastLabel = (labels, series) => { for (let i = labels.length - 1; i >= 0; i--) if (series.some(s => fin(s.values[i]))) return labels[i]; return null; };
const MODES = [['m', 'Tháng'], ['ytd', 'Lũy kế từ đầu năm'], ['ttm', '12 tháng gần nhất']];
const modeSeries = (recs, mode) => mode === 'ytd' ? M.ytd(recs) : mode === 'ttm' ? M.ttm12(recs) : recs.map(r => [r[0], r[1]]);
const modeNote = mode => mode === 'ytd' ? 'lũy kế từ tháng 1, chỉ tháng đủ số' : mode === 'ttm' ? 'tổng 12 tháng liền, chỉ tháng đủ số' : '';
// Chuỗi tháng liên tục để vẽ (tháng thiếu số để trống).
function fill(recs) { const m = new Map(recs.map(r => [r[0].slice(0, 7), r[1]])); const span = M.monthSpan(recs.map(r => [r[0], r[1]])); return span.map(k => [k + '-01', m.has(k) ? m.get(k) : null]); }

/* ---------- Chart tháng có nút Tháng / Lũy kế / 12 tháng và Kim ngạch / So cùng kỳ ---------- */
function monthlyCard(cfg) {
  const c = card(cfg.id, cfg.title, cfg.sub, 'monthly'); let mode = 'm', view = 'v';
  seg(c, 'Kỳ', MODES, () => mode, k => { mode = k; draw(); }); seg(c, 'Cách xem', [['v', 'Kim ngạch'], ['y', 'So cùng kỳ (%)']], () => view, k => { view = k; draw(); }).classList.add('pr-view');
  function draw() {
    const s = modeSeries(fill(cfg.records), mode), labels = s.map(r => mLabel(r[0])), vals = s.map(r => r[1]), yo = M.yoy(s).map(r => r[1]);
    const ser = view === 'v' ? [{name: cfg.name, color: cfg.color, kind: 'bar', values: vals}] : [{name: cfg.name + ' · so cùng kỳ', color: cfg.color, kind: 'bar', values: yo}];
    const p = mount(c, `${cfg.id}-${mode}-${view}`, labels, ser, {unit: view === 'v' ? 'triệu USD' : '%', digits: view === 'v' ? 1 : 1, native: 'bar'});
    foot(c, cfg.src, p, [modeNote(mode), cfg.note].filter(Boolean).join(' · '));
  }
  renders.push(draw); return c;
}

/* ---------- 2.1 Nguyên liệu: cơ cấu theo nước ---------- */
function originCard() {
  const c = card('duoc-p-origin', 'Cơ cấu nhập khẩu nguyên phụ liệu dược theo nước', 'Trung Quốc, Ấn Độ, nước khác', 'monthly');
  let mode = 'm', metric = 'share', form = 'time';
  const R = P.origin.records, NAMES = [['Trung Quốc', NAVY], ['Ấn Độ', TEAL], ['Nước khác', GREY]];
  seg(c, 'Kỳ', MODES, () => mode, k => { mode = k; draw(); });
  seg(c, 'Chỉ tiêu', [['share', 'Tỷ trọng (%)'], ['val', 'Kim ngạch'], ['yoy', 'So cùng kỳ (%)']], () => metric, k => { metric = k; draw(); });
  seg(c, 'Cách xem', [['time', 'Theo thời gian'], ['last', 'Kỳ gần nhất']], () => form, k => { form = k; draw(); }).classList.add('pr-view');
  function draw() {
    const ms = M.monthSpan(R.map(r => [r[0], 0])), at = new Map(R.map(r => [r[0].slice(0, 7), r]));
    const per = NAMES.map((_, j) => modeSeries(ms.map(k => [k + '-01', at.has(k) ? at.get(k)[j + 1] : null]), mode));
    const labels = per[0].map(r => mLabel(r[0])), tot = labels.map((_, i) => per.every(s => fin(s[i][1])) ? per.reduce((a, s) => a + s[i][1], 0) : null);
    const val = j => per[j].map((r, i) => fin(tot[i]) ? r[1] : null), share = j => per[j].map((r, i) => fin(tot[i]) && tot[i] > 0 ? r[1] / tot[i] * 100 : null), yo = j => M.yoy(per[j].map((r, i) => [r[0], fin(tot[i]) ? r[1] : null])).map(r => r[1]);
    const f = metric === 'share' ? share : metric === 'val' ? val : yo, unit = metric === 'val' ? 'triệu USD' : '%';
    let p;
    if (form === 'time') p = mount(c, `duoc-p-origin-${mode}-${metric}`, labels, NAMES.map(([n, col], j) => ({name: n, color: col, kind: metric === 'yoy' ? 'line' : 'bar', values: f(j)})),
      {unit, digits: 1, native: metric === 'yoy' ? 'line' : 'stack', stackable: metric !== 'yoy', zeroBase: metric !== 'yoy' ? true : false});
    else {
      let i = labels.length - 1; while (i >= 0 && !NAMES.every((_, j) => fin(f(j)[i]))) i--;
      p = i >= 0 ? labels[i] : null;
      if (i >= 0 && window.ChartTypes) { c.host.innerHTML = ''; const items = NAMES.map(([n, col], j) => ({label: n, value: f(j)[i], color: col}));
        if (!ChartTypes.hbar(c.host, {items, digits: 1, unit})) c.host.textContent = ''; }
      else c.host.textContent = '';
    }
    foot(c, SRC_CUSTOMS_WI, p, ['nước khác = tổng nhóm trừ Trung Quốc và Ấn Độ', modeNote(mode)].filter(Boolean).join(' · '));
  }
  renders.push(draw); return c;
}

/* ---------- 2.2 IIP ---------- */
function iipCard() {
  const c = card('duoc-p-iip', 'IIP sản xuất thuốc, hóa dược và dược liệu', '% so cùng kỳ năm trước', 'monthly'); let view = 'yoy';
  seg(c, 'Cách xem', [['yoy', 'So cùng tháng'], ['ytd', 'Lũy kế từ đầu năm']], () => view, k => { view = k; draw(); });
  function draw() {
    const m = fill(SER('iip_yoy')), labels = m.map(r => mLabel(r[0]));
    const ser = view === 'yoy' ? [{name: 'So cùng tháng', color: TEAL, kind: 'bar', values: m.map(r => r[1])}, {name: 'Trung bình 3 tháng', color: NAVY, kind: 'line', values: M.avg3(m).map(r => r[1])}]
      : (() => { const y = fill(SER('iip_ytd')); return [{name: 'Lũy kế từ đầu năm', color: TEAL, kind: 'bar', values: labels.map(l => { const r = y.find(x => mLabel(x[0]) === l); return r ? r[1] : null; })}]; })();
    const p = mount(c, 'duoc-p-iip-' + view, labels, ser, {unit: '%', digits: 1, native: 'bar'});
    // Hai bản số IIP (data/pharma-production vs PHARMA_PUBLIC dùng ở sub-tab Toàn ngành và Chu kỳ): ghi vintage nếu lệch, không tự chọn bản nào
    const alt = (window.PHARMA_PUBLIC?.blocks?.macro?.series?.iip_pharma?.records || []), diffs = m.slice(-12).map(r => { const a = alt.find(x => x.date.slice(0, 7) === r[0].slice(0, 7)); return a && Number.isFinite(a.value) && Number.isFinite(r[1]) && Math.abs(a.value - r[1]) > 0.5 ? mLabel(r[0]) + ': ' + r[1].toLocaleString('vi-VN', {maximumFractionDigits: 1}) + '% ở đây vs ' + a.value.toLocaleString('vi-VN', {maximumFractionDigits: 1}) + '% ở sub-tab Toàn ngành và Chu kỳ' : null; }).filter(Boolean);
    foot(c, SRC_NSO, p, (view === 'yoy' ? 'đường: trung bình 3 tháng liền của tốc độ tăng; Wi không có chỉ số mức tuyệt đối' : 'Wi không có chỉ số mức tuyệt đối') + (diffs.length ? ' · Lệch hai bản số (chưa đối chiếu biểu NSO): ' + diffs.join('; ') : ''));
  }
  renders.push(draw); return c;
}

/* ---------- 2.3 Doanh nghiệp: bộ lọc và chart ---------- */
const FIN = P.financial, E = window.IndustryFin ? IndustryFin.create(FIN) : null;
const TICKS = FIN.companies.map(c => c.ticker);
const S = {sel: TICKS.slice(), view: 'total', one: TICKS[0], mode: 'q'};
const VIEWS = [['total', 'Tổng mẫu'], ['compare', 'So sánh'], ['single', 'Từng doanh nghiệp']], PM = [['q', 'Quý'], ['ttm', 'TTM'], ['y', 'Năm']];
const scope = () => S.view === 'single' ? [S.one] : S.sel;
const lab = mode => E.labels(mode).map(qLabel);
const wcMode = () => S.mode === 'y' ? 'y' : 'ttm';
const KY = mode => mode === 'y' ? 1 : 4;
// fn(tickers) -> mảng theo kỳ; theo chế độ xem: tổng mẫu một đường, so sánh một đường mỗi mã, từng mã một đường.
function perScope(fn, color) {
  if (S.view === 'compare') return S.sel.map(t => ({name: t, color: CO[t], values: fn([t])}));
  if (S.view === 'single') return [{name: S.one, color: CO[S.one], values: fn([S.one])}];
  return [{name: `Tổng mẫu (${S.sel.length} DN)`, color: color || NAVY, values: fn(S.sel)}];
}
const covNote = (cov, n, i) => `mẫu ${fin(cov?.[i]) ? cov[i] : 0}/${n} doanh nghiệp ở kỳ mới nhất`;
function finCard(id, title, sub) { return card(id, title, sub, 'quarterly'); }
const modeName = m => ({q: 'quý', ttm: 'TTM (4 quý gần nhất)', y: 'năm'})[m];

function filterBar() {
  const f = el('section', 'pr-filter');
  f.innerHTML = `<div class="pr-frow"><span class="pr-lb">Doanh nghiệp</span><div class="pr-chips">${TICKS.map(t => `<button type="button" data-tk="${t}"><i style="background:${CO[t]}"></i>${t}</button>`).join('')}</div></div>
    <div class="pr-frow"><span class="pr-lb">Cách xem</span><div class="pr-seg" data-role="view">${VIEWS.map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join('')}</div>
    <span class="pr-lb">Chu kỳ</span><div class="pr-seg" data-role="mode">${PM.map(([k, t]) => `<button type="button" data-m="${k}">${t}</button>`).join('')}</div></div>`;
  const paint = () => { f.querySelectorAll('[data-tk]').forEach(b => b.setAttribute('aria-pressed', String(S.view === 'single' ? b.dataset.tk === S.one : S.sel.includes(b.dataset.tk))));
    f.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.view))); f.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === S.mode))); };
  f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tk) { const t = b.dataset.tk; if (S.view === 'single') S.one = t; else { S.sel = S.sel.includes(t) ? S.sel.filter(x => x !== t) : [...S.sel, t]; if (!S.sel.length) S.sel = [t]; } }
    else if (b.dataset.v) { S.view = b.dataset.v; if (S.view === 'single' && !S.sel.includes(S.one)) S.one = S.sel[0]; }
    else if (b.dataset.m) S.mode = b.dataset.m; else return;
    paint(); redraw(); });
  paint(); return f;
}
const redraw = () => renders.forEach(fn => { try { fn(); } catch (e) { console.error('pharma-production', e); } });

// 14 Doanh thu thuần
function cRevenue() {
  const c = finCard('duoc-p-revenue', 'Doanh thu thuần', 'tỷ đồng · BCTC hợp nhất'); let v = 'abs';
  seg(c, 'Cách xem', [['abs', 'Giá trị'], ['yoy', 'So cùng kỳ (%)']], () => v, k => { v = k; draw(); }).classList.add('pr-view');
  function draw() { const mode = S.mode, L = lab(mode), n = scope().length;
    const ser = perScope(ts => v === 'abs' ? E.total('revenue', ts, mode).values : E.growth('revenue', ts, mode).values).map(s => ({...s, kind: v === 'abs' && S.view !== 'compare' ? 'bar' : 'line'}));
    const p = mount(c, `duoc-p-revenue-${v}`, L, ser, {unit: v === 'abs' ? 'tỷ đồng' : '%', digits: v === 'abs' ? 0 : 1, native: v === 'abs' && S.view !== 'compare' ? 'bar' : 'line', zeroBase: v === 'abs'});
    foot(c, SRC_FIN, p, `${modeName(mode)} · ${v === 'yoy' ? 'so cùng kỳ trên cùng tập doanh nghiệp · ' : ''}${covNote(E.total('revenue', scope(), mode).cov, n, E.labels(mode).length - 1)}`); }
  renders.push(draw); return c;
}
// 15 Lợi nhuận gộp và biên gộp
function cGross() {
  const c = finCard('duoc-p-gross', 'Lợi nhuận gộp và biên gộp', 'biên gộp = lợi nhuận gộp ÷ doanh thu thuần'); let v = 'margin';
  seg(c, 'Chỉ tiêu', [['margin', 'Biên gộp (%)'], ['gross', 'Lợi nhuận gộp'], ['chg', 'Thay đổi biên so cùng kỳ (điểm %)']], () => v, k => { v = k; draw(); });
  function draw() { const mode = S.mode, L = lab(mode), k = KY(mode), n = scope().length;
    const mg = ts => E.ratio({m: 'gross'}, {m: 'revenue'}, ts, mode, 100).values;
    const fn = ts => v === 'margin' ? mg(ts) : v === 'gross' ? E.total('gross', ts, mode).values : mg(ts).map((x, i) => i >= k && fin(x) && fin(mg(ts)[i - k]) ? x - mg(ts)[i - k] : null);
    const bars = v === 'gross' && S.view !== 'compare';
    const ser = perScope(fn).map(s => ({...s, kind: bars ? 'bar' : 'line'}));
    const p = mount(c, `duoc-p-gross-${v}`, L, ser, {unit: v === 'gross' ? 'tỷ đồng' : v === 'margin' ? '%' : 'điểm %', digits: v === 'gross' ? 0 : 1, native: bars ? 'bar' : 'line', zeroBase: v === 'gross'});
    foot(c, SRC_FIN, p, `${modeName(mode)} · biên tổng hợp = tổng lợi nhuận gộp ÷ tổng doanh thu cùng tập · ${covNote(E.ratio({m: 'gross'}, {m: 'revenue'}, scope(), mode).cov, n, E.labels(mode).length - 1)}`); }
  renders.push(draw); return c;
}
// 16 Cầu nối lợi nhuận gộp
function cBridge() {
  const c = finCard('duoc-p-bridge', 'Cầu nối lợi nhuận gộp: ảnh hưởng doanh thu và ảnh hưởng biên', 'tỷ đồng · lợi nhuận gộp kỳ trước → kỳ nay'); c.el.classList.add('pr-wide', 'cl-wide-src');
  let who = 'all', per = FIN.periods.length - 1, base = 'yoy';
  const sel1 = el('select', 'pr-sel'), sel2 = el('select', 'pr-sel'); sel1.setAttribute('aria-label', 'Doanh nghiệp'); sel2.setAttribute('aria-label', 'Kỳ');
  c.ctl.append(sel1, sel2);
  seg(c, 'So với', [['yoy', 'Cùng kỳ năm trước'], ['qoq', 'Quý liền trước']], () => base, k => { base = k; draw(); });
  sel1.addEventListener('change', () => { who = sel1.value; draw(); }); sel2.addEventListener('change', () => { per = +sel2.value; draw(); });
  c.host.innerHTML = '<div class="pr-brief"></div><div class="ct-canvas" style="position:relative;height:300px"><canvas></canvas></div>';
  const brief = c.host.querySelector('.pr-brief'), cv = c.host.querySelector('canvas');
  const tb = el('details', 'dtable'); tb.innerHTML = '<summary>Xem bảng dữ liệu</summary><div class="tablewrap"><table class="pr-tbl"></table></div>'; c.el.append(tb);
  window.PharmaProductionBridge = {compute: () => compute()};
  function compute() {
    const ts = who === 'all' ? S.sel : [who], j = per - (base === 'yoy' ? 4 : 1); if (j < 0) return null;
    const R = E.per('revenue', ts, 'q'), G = E.per('gross', ts, 'q');
    const ok = ts.filter(t => [R[t][per], G[t][per], R[t][j], G[t][j]].every(fin)); if (!ok.length) return null;
    const sum = (X, i) => ok.reduce((a, t) => a + X[t][i], 0), b = M.bridge(sum(R, j), sum(G, j), sum(R, per), sum(G, per));
    return b && {...b, n: ok.length, of: ts.length, rev0: sum(R, j), rev1: sum(R, per), p0: FIN.periods[j], p1: FIN.periods[per]};
  }
  const labelPlugin = {id: 'prBridgeLabels', afterDatasetsDraw(ch) { const {ctx} = ch, d = ch.config.data.datasets[0].labelsText || []; ctx.save(); ctx.font = '600 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#1F2A5C';
    ch.getDatasetMeta(0).data.forEach((bar, i) => { ctx.fillText(d[i] || '', bar.x, Math.min(bar.y, bar.base) - 6); }); ctx.restore(); }};
  function draw() {
    sel1.innerHTML = `<option value="all">Tổng mẫu (${S.sel.length} DN đang chọn)</option>` + TICKS.map(t => `<option value="${t}">${t}</option>`).join(''); sel1.value = who;
    sel2.innerHTML = FIN.periods.map((p, i) => i >= (base === 'yoy' ? 4 : 1) ? `<option value="${i}">${qLabel(p)}</option>` : '').reverse().join(''); sel2.value = String(per);
    const b = compute(); window.Chart?.getChart(cv)?.destroy();
    if (!b) { brief.textContent = 'Thiếu số doanh thu hoặc lợi nhuận gộp ở một trong hai kỳ.'; tb.querySelector('table').innerHTML = ''; foot(c, SRC_FIN, null, ''); return; }
    brief.innerHTML = `Doanh thu ${nf(b.rev0)} → ${nf(b.rev1)} tỷ đồng · biên gộp ${nf(b.m0, 1)}% → ${nf(b.m1, 1)}% · ${b.n}/${b.of} doanh nghiệp có đủ số hai kỳ`;
    const a = b.start, r = a + b.revEffect, e = b.end, lv = [a, r, e], top = Math.max(...lv), bot = Math.min(...lv), lo = Math.max(0, Math.floor(bot - Math.max((top - bot) * 5, bot * 0.03))), col = x => x >= 0 ? '#2a9fa3' : RED, t = x => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x), 1);
    if (window.Chart) new Chart(cv, {type: 'bar', plugins: [labelPlugin], data: {labels: [`Lợi nhuận gộp ${qLabel(b.p0)}`, 'Ảnh hưởng doanh thu', 'Ảnh hưởng biên gộp', `Lợi nhuận gộp ${qLabel(b.p1)}`],
      datasets: [{data: [[lo, a], [Math.min(a, r), Math.max(a, r)], [Math.min(r, e), Math.max(r, e)], [lo, e]], backgroundColor: [NAVY, col(b.revEffect), col(b.marginEffect), NAVY], borderRadius: 4, maxBarThickness: 90, labelsText: [nf(a, 1), t(b.revEffect), t(b.marginEffect), nf(e, 1)]}]},
      options: {responsive: true, maintainAspectRatio: false, animation: {duration: 250}, layout: {padding: {top: 20}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: ctx => ctx.dataset.labelsText[ctx.dataIndex] + ' tỷ đồng'}}},
        scales: {y: {min: lo, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B'}}, x: {grid: {display: false}, ticks: {color: '#334155', font: {size: 12}}}}}});
    tb.querySelector('table').innerHTML = `<thead><tr><th>Khoản</th><th>Tỷ đồng</th></tr></thead><tbody><tr><td>Lợi nhuận gộp ${qLabel(b.p0)}</td><td>${nf(a, 2)}</td></tr><tr><td>Ảnh hưởng doanh thu = (DT nay − DT trước) × biên trước</td><td>${t(b.revEffect)}</td></tr><tr><td>Ảnh hưởng biên = DT nay × (biên nay − biên trước)</td><td>${t(b.marginEffect)}</td></tr><tr><td>Lợi nhuận gộp ${qLabel(b.p1)}</td><td>${nf(e, 2)}</td></tr></tbody>`;
    foot(c, SRC_FIN, qLabel(b.p1), `so với ${base === 'yoy' ? 'cùng quý năm trước' : 'quý liền trước'} · trục dọc cắt từ ${nf(lo)} · tổng ba khoản khớp lợi nhuận gộp kỳ nay`);
  }
  renders.push(draw); return c;
}
// 17 Chi phí bán hàng, quản lý và biên hoạt động
function cOpex() {
  const c = finCard('duoc-p-opex', 'Chi phí bán hàng, quản lý trên doanh thu và biên hoạt động', '% doanh thu thuần'); let v = 'all';
  const sg = seg(c, 'Chỉ tiêu', [['all', 'Cả ba'], ['selling', 'Bán hàng'], ['admin', 'Quản lý'], ['ebit', 'Biên hoạt động']], () => v, k => { v = k; draw(); });
  const NM = {selling: ['Chi phí bán hàng', GOLD], admin: ['Chi phí quản lý doanh nghiệp', TEAL], ebit: ['Biên hoạt động', NAVY]};
  function draw() { const mode = S.mode, L = lab(mode), n = scope().length, all = v === 'all' && S.view !== 'compare', keys = all ? ['selling', 'admin', 'ebit'] : [v === 'all' ? 'selling' : v];
    sg.querySelector('[data-k=all]').disabled = S.view === 'compare'; if (v === 'all' && S.view === 'compare') sg.sync();
    const ratio = (m, ts) => E.ratio({m}, {m: 'revenue'}, ts, mode, 100).values;
    const ser = all ? keys.map(k => ({name: NM[k][0], color: NM[k][1], kind: 'line', values: ratio(k, scope())})) : perScope(ts => ratio(keys[0], ts)).map(s => ({...s, kind: 'line'}));
    const p = mount(c, `duoc-p-opex-${all ? 'all' : keys[0]}`, L, ser, {unit: '%', digits: 1, native: 'line', zeroBase: false});
    foot(c, SRC_FIN, p, `${modeName(mode)} · biên hoạt động = (lợi nhuận gộp − chi phí bán hàng − chi phí quản lý) ÷ doanh thu · ${covNote(E.ratio({m: 'ebit'}, {m: 'revenue'}, scope(), mode).cov, n, E.labels(mode).length - 1)}`); }
  renders.push(draw); return c;
}
// 18 Vốn lưu động
function cWc() {
  const c = finCard('duoc-p-wc', 'Vốn lưu động: số ngày tồn kho, thu tiền, trả tiền', 'ngày · bình quân đầu và cuối kỳ ÷ giá vốn hoặc doanh thu 4 quý gần nhất × 365'); let v = 'ccc';
  seg(c, 'Chỉ tiêu', [['ccc', 'Chu kỳ tiền mặt (CCC)'], ['dio', 'Tồn kho (DIO)'], ['dso', 'Thu tiền (DSO)'], ['dpo', 'Trả tiền (DPO)']], () => v, k => { v = k; draw(); });
  function draw() { const mode = wcMode(), L = lab(mode), n = scope().length, X = {}; ['inventory', 'receivables', 'payables'].forEach(m => { X[m] = E.per(m, TICKS, mode, true); }); ['cogs', 'revenue'].forEach(m => { X[m] = E.per(m, TICKS, mode); });
    const fn = ts => L.map((_, i) => { const w = M.workingCapital(ts.map(t => ({inv: X.inventory[t][i], rec: X.receivables[t][i], pay: X.payables[t][i], cogs: X.cogs[t][i], rev: X.revenue[t][i]}))); return w ? w[v] : null; });
    const p = mount(c, `duoc-p-wc-${v}`, L, perScope(fn).map(s => ({...s, kind: 'line'})), {unit: 'ngày', digits: 0, native: 'line', zeroBase: false});
    const last = lastLabel(L, perScope(fn)), cnt = (() => { const i = L.lastIndexOf(last); return i < 0 ? 0 : scope().filter(t => [X.inventory[t][i], X.receivables[t][i], X.payables[t][i], X.cogs[t][i], X.revenue[t][i]].every(fin)).length; })();
    foot(c, SRC_FIN, p, `${S.mode === 'y' ? 'năm' : 'TTM'} · CCC = DIO + DSO − DPO · DPO lấy giá vốn thay giá trị mua hàng · phải thu khách hàng · mẫu ${cnt}/${n} doanh nghiệp ở kỳ mới nhất`); }
  renders.push(draw); return c;
}
// 19 ROIC
function roic(ts, mode) {
  const L = E.labels(mode), e = E.per('ebit', ts, mode), tx = E.per('tax', ts, mode), pb = E.per('pbt', ts, mode), ic = E.per('ic', ts, mode, true);
  const nop = t => L.map((_, i) => { if (!fin(e[t][i]) || !fin(tx[t][i]) || !fin(pb[t][i])) return null; const r = pb[t][i] > 0 ? Math.min(.3, Math.max(0, tx[t][i] / pb[t][i])) : 0; return e[t][i] * (1 - r); });
  const N = Object.fromEntries(ts.map(t => [t, nop(t)]));
  return L.map((_, i) => { const k = ts.filter(t => fin(N[t][i]) && fin(ic[t][i])), d = k.reduce((a, t) => a + ic[t][i], 0); return k.length && d > 0 ? k.reduce((a, t) => a + N[t][i], 0) / d * 100 : null; });
}
function cRoic() {
  const c = finCard('duoc-p-roic', 'Hiệu quả sử dụng vốn đầu tư (ROIC)', '% · lợi nhuận hoạt động sau thuế ÷ vốn đầu tư bình quân');
  function draw() { const mode = wcMode(), L = lab(mode), n = scope().length, ser = perScope(ts => roic(ts, mode)).map(s => ({...s, kind: 'line'}));
    const p = mount(c, 'duoc-p-roic', L, ser, {unit: '%', digits: 1, native: 'line', zeroBase: false});
    foot(c, SRC_FIN, p, `${S.mode === 'y' ? 'năm' : 'TTM'} · lợi nhuận hoạt động = lợi nhuận gộp − chi phí bán hàng − chi phí quản lý, trừ thuế theo thuế suất thực tế (0–30%) · vốn đầu tư = vốn chủ sở hữu + nợ vay − tiền − đầu tư ngắn hạn · mẫu ${n} doanh nghiệp`); }
  renders.push(draw); return c;
}
// 20 Dòng tiền
function cCash() {
  const c = finCard('duoc-p-cash', 'Dòng tiền hoạt động và dòng tiền tự do', 'tỷ đồng · tự do = dòng tiền hoạt động − chi mua sắm tài sản cố định'); let v = 'both';
  seg(c, 'Chỉ tiêu', [['both', 'Cả hai'], ['cfo', 'Dòng tiền hoạt động'], ['fcf', 'Dòng tiền tự do']], () => v, k => { v = k; draw(); });
  function draw() { const mode = wcMode(), L = lab(mode), n = scope().length, both = v === 'both' && S.view !== 'compare', f = m => ts => E.total(m, ts, mode).values;
    const ser = both ? [{name: 'Dòng tiền hoạt động', color: NAVY, kind: 'bar', values: f('cfo')(scope())}, {name: 'Dòng tiền tự do', color: TEAL, kind: 'bar', values: f('fcf')(scope())}] : perScope(f(v === 'fcf' ? 'fcf' : 'cfo')).map(s => ({...s, kind: 'line'}));
    const p = mount(c, `duoc-p-cash-${both ? 'both' : v}`, L, ser, {unit: 'tỷ đồng', digits: 0, native: both ? 'bar' : 'line', zeroBase: both});
    foot(c, SRC_FIN, p, `${S.mode === 'y' ? 'năm (báo cáo lưu chuyển tiền tệ năm)' : 'TTM'} · ${covNote(E.total('cfo', scope(), mode).cov, n, E.labels(mode).length - 1)}`); }
  renders.push(draw); return c;
}

/* ---------- Ô số đầu trang ---------- */
function spark(vals, color) {
  const v = vals.filter(fin); if (v.length < 3) return '';
  const lo = Math.min(...v), hi = Math.max(...v), W = 120, H = 28, x = i => i * W / (vals.length - 1), y = a => H - 3 - (a - lo) / ((hi - lo) || 1) * (H - 6);
  return `<svg class="pr-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline style="stroke:${color}" points="${vals.map((a, i) => fin(a) ? `${x(i).toFixed(1)},${y(a).toFixed(1)}` : null).filter(Boolean).join(' ')}"/></svg>`;
}
function tile(o) {
  return `<div class="kpi pp-kpi" title="${esc(o.tip)}"><div class="label l">${esc(o.label)}</div><div class="value v">${o.value}${o.unit ? `<small> ${esc(o.unit)}</small>` : ''}</div><div class="delta">${o.delta}</div>${spark(o.spark, o.color)}<div class="sub s">${esc(o.period)}</div></div>`;
}
function kpis() {
  const g = el('section', 'grid kpis pr-kpis'), tiles = [];
  const tail = (recs, n = 12) => recs.slice(-n).map(r => r[1]);
  {const r = SER('import_api'), l = r.at(-1), y = M.yoy(r).at(-1)[1];
    tiles.push({label: 'Nhập khẩu nguyên phụ liệu dược', value: nf(l[1], 1), unit: 'triệu USD', delta: `${sg(y, 1)}% so cùng tháng`, spark: tail(r), color: GOLD, period: mLabel(l[0]), tip: 'Cục Hải quan qua WiData (bảng 63); kim ngạch tháng'});}
  {const r = SER('iip_yoy'), l = r.at(-1), y = SER('iip_ytd').at(-1);
    tiles.push({label: 'IIP sản xuất thuốc', value: sg(l[1], 1) + '%', unit: '', delta: `lũy kế ${y ? mLabel(y[0]).replace(/^T(\d+).*/, '$1') + ' tháng ' + sg(y[1], 1) + '%' : '—'} so cùng kỳ`, spark: tail(r), color: TEAL, period: mLabel(l[0]) + ' · so cùng tháng', tip: 'Cục Thống kê qua WiData (bảng 38)'});}
  if (E) {
    const i = E.periods.length - 1, rev = E.total('revenue', TICKS, 'q'), gr = E.growth('revenue', TICKS, 'q'), li = (() => { let k = i; while (k > 0 && rev.cov[k] < TICKS.length) k--; return k; })();
    const gi = gr.values[li], pv = li;
    tiles.push({label: 'Doanh thu thuần nhóm sản xuất dược', value: nf(rev.values[li]), unit: 'tỷ đồng', delta: `${sg(gi, 1)}% so cùng quý`, spark: rev.values.slice(Math.max(0, li - 11), li + 1), color: NAVY, period: `${qLabel(E.periods[li])} · ${rev.cov[li]}/${TICKS.length} doanh nghiệp (${TICKS.join(', ')})`, tip: 'BCTC hợp nhất theo quý, VNDirect finfo; tổng doanh thu các doanh nghiệp có số cả hai quý'});
    const mg = E.ratio({m: 'gross'}, {m: 'revenue'}, TICKS, 'q', 100), mi = (() => { let k = i; while (k > 0 && mg.cov[k] < TICKS.length) k--; return k; })(), d = fin(mg.values[mi]) && fin(mg.values[mi - 4]) ? mg.values[mi] - mg.values[mi - 4] : null;
    tiles.push({label: 'Biên gộp gia quyền', value: nf(mg.values[mi], 1) + '%', unit: '', delta: `${sg(d, 1)} điểm % so cùng quý`, spark: mg.values.slice(Math.max(0, mi - 11), mi + 1), color: PLUM, period: `${qLabel(E.periods[mi])} · ${mg.cov[mi]}/${TICKS.length} doanh nghiệp`, tip: 'Tổng lợi nhuận gộp ÷ tổng doanh thu thuần cùng quý (không trung bình cộng biên từng doanh nghiệp); BCTC hợp nhất, VNDirect finfo'});
  }
  g.innerHTML = tiles.map(tile).join(''); g.style.setProperty('--pp-n', tiles.length); return g;
}

/* ---------- Dựng sub-tab ---------- */
function section(id, num, title) {
  const s = el('section', 'pp-panel pp-q pr-sec'); s.id = id; s.innerHTML = `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(title)}</h3></div></header>`; return s;
}
const grid2 = (...cs) => { const g = el('div', 'grid two g2 pr-g2'); cs.forEach(x => g.append(x.el)); return g; };
function build() {
  if (host.dataset.built) return; host.dataset.built = '1'; style();
  const root = el('div', 'pr-root');
  const nav = el('nav', 'pr-nav'); nav.setAttribute('aria-label', 'Luồng sản xuất dược');
  nav.innerHTML = [['pr-s1', 'Nguyên liệu'], ['pr-s2', 'Sản xuất'], ['pr-s3', 'Lợi nhuận']].map(([id, t], j) => `${j ? '<span class="pr-ar" aria-hidden="true">→</span>' : ''}<a href="#${id}" data-go="${id}">${t}</a>`).join('');
  nav.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.go)?.scrollIntoView({behavior: 'smooth', block: 'start'}); });
  root.append(nav, kpis());
  const s1 = section('pr-s1', '2.1', 'Nguyên liệu đầu vào'), s2 = section('pr-s2', '2.2', 'Sản xuất trong nước và thuốc nhập khẩu');
  s1.append(grid2(monthlyCard({id: 'duoc-p-api', title: 'Kim ngạch nhập khẩu nguyên phụ liệu dược', sub: 'triệu USD · theo tháng', records: SER('import_api'), name: 'Nguyên phụ liệu dược', color: GOLD, src: SRC_CUSTOMS, note: 'kim ngạch, không phải đơn giá'}), originCard()));
  s2.append(grid2(iipCard(), monthlyCard({id: 'duoc-p-drugs', title: 'Nhập khẩu dược phẩm thành phẩm', sub: 'triệu USD · theo tháng', records: SER('import_drugs'), name: 'Dược phẩm thành phẩm', color: NAVY, src: SRC_CUSTOMS, note: ''})));
  root.append(s1, s2);
  if (E) {
    const s3 = section('pr-s3', '2.3', 'Kết quả kinh doanh và hiệu quả sử dụng vốn');
    s3.append(filterBar(), grid2(cRevenue(), cGross()), cBridge().el, grid2(cOpex(), cWc()), grid2(cRoic(), cCash()));
    root.append(s3);
  }
  host.append(root); host.hidden = false;
  redraw();
}
function style() {
  if (document.getElementById('pr-style')) return;
  const st = el('style'); st.id = 'pr-style';
  st.textContent = `.pr-nav{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin:0 0 14px}.pr-nav a{padding:6px 14px;border:1px solid var(--line,#d6dbe8);border-radius:10px;background:var(--card,#fff);color:#1F2A5C;font:600 13px Inter,sans-serif;text-decoration:none}.pr-nav a:hover{border-color:#2938A8}.pr-ar{color:#9AA1BC}
.pr-root .pr-sec{margin-top:18px;scroll-margin-top:calc(var(--of-top,120px) + 12px)}.pr-kpis{display:grid;gap:12px;margin:0 0 6px;grid-template-columns:repeat(var(--pp-n,4),minmax(0,1fr))!important}.pr-spark{display:block;width:100%;height:28px;margin:4px 0}.pr-spark polyline{fill:none;stroke-width:1.6}
.pr-filter{display:grid;gap:8px;margin:6px 0 12px;padding:10px 12px;border:1px solid var(--line,#e3e7f0);border-radius:12px;background:var(--card,#fff)}.pr-frow{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}.pr-lb{font:600 11.5px Inter,sans-serif;color:var(--muted,#7a8399);text-transform:uppercase;letter-spacing:.04em}
.pr-chips{display:flex;flex-wrap:wrap;gap:6px}.pr-chips button,.pr-seg button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:7px;padding:4px 9px;font:600 12px Inter,sans-serif;cursor:pointer}
.pr-chips button i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px}.pr-chips button[aria-pressed=false]{opacity:.5}.pr-chips button[aria-pressed=true]{border-color:#2938A8;box-shadow:inset 0 0 0 1px #2938A8}
.pr-seg{display:inline-flex;flex-wrap:wrap;gap:4px;padding:3px;border:1px solid var(--line,#d6dbe8);border-radius:9px;background:var(--card,#fff)}.pr-seg button{border-color:transparent}.pr-seg button[aria-pressed=true]{background:#2938A8;color:#fff}.pr-seg button:disabled{opacity:.4;cursor:not-allowed}
.pr-ctl{display:flex;flex-wrap:wrap;gap:8px 12px;margin:6px 0;align-items:center}.pr-view{margin-left:auto}.pr-sel{font:600 12px Inter,sans-serif;padding:4px 6px;border:1px solid var(--line,#d6dbe8);border-radius:7px;background:var(--card,#fff);color:inherit}
.pr-brief{margin:2px 0 6px;font-size:13px;color:var(--ink2,#3b4256)}.pr-wide{margin-top:14px}.pr-g2{margin-top:14px}.pr-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.pr-tbl th,.pr-tbl td{padding:5px 8px;border-bottom:1px solid var(--line,#eef0f6);text-align:left}
@media (max-width:1100px){.pr-kpis{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media (max-width:640px){.pr-view{margin-left:0}}`;
  document.head.append(st);
}
// Dựng khi chỗ chứa hiện (đo đúng chiều rộng chart): pharma-frame.js dời #pharma-production vào sub-tab, sub-tab ẩn cho tới khi chọn.
const visible = () => host.isConnected && host.offsetParent !== null;
const tryBuild = () => { if (!host.dataset.built && visible()) build(); };
if (window.IntersectionObserver) new IntersectionObserver(() => tryBuild()).observe(host);
window.addEventListener('hashchange', () => setTimeout(tryBuild, 0)); window.addEventListener('pharma:frame', () => setTimeout(tryBuild, 50));
document.addEventListener('click', e => { if (e.target.closest('.pp-tab,[data-tab],.tabbtn')) setTimeout(tryBuild, 0); });
setTimeout(tryBuild, 2200);
window.PharmaProduction = {build, state: S, engine: E};
})();
