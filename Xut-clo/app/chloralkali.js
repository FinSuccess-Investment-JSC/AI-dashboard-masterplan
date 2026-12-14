/* Dashboard ngành Xút – Clo (Xut-clo/, route chloralkali), dựng 26/11/2026 theo khung trang Điện (component chép qua gói Phân bón).
   - Tổng quan ngành: Bản tin dữ liệu; 00 Chuỗi giá trị (đầu vào → điện phân → sản phẩm gốc clo → ngành dùng); 01 Doanh nghiệp niêm yết.
   - Bức tranh ngành theo sản phẩm (01/12/2026): 01 P4 – Phospho · 02 Xút (NaOH) · 03 Clo & sản phẩm gốc clo, mỗi tab Đầu vào → Sản xuất → Đầu ra.
   - Tài chính ngành: app/chloralkali-finance.js (BCTC hợp nhất CSV, HVT, DGC). Chủ đề nóng: app/chloralkali-news.js.
   Dữ liệu: window.XC_DATA (scripts/build_chloralkali.py). Chỉ mô tả dữ liệu; số chưa xác minh để trống.
   28/11/2026 khung chuẩn Điện (DASHBOARD_WORKFLOW.md §42): Tổng quan 00 Bản đồ ngành · Chuỗi giá trị (xc-01);
   Bức tranh: 02–05 có thanh luồng và tiêu đề khâu, mỗi câu hỏi có .pp-main → .pp-sup1 → .pp-more (mainify); xc-90 chỉ còn một thẻ (03, câu cuối), 01 có thẻ dẫn;
   Tài chính ngành #mt14 (link cũ #mt3): 01 Tài chính ngành · 02 Doanh nghiệp niêm yết (xc-04 dời từ Tổng quan + app/listed-compare.js) · 03 Định giá (app/peer-valuation.js). */
(() => {
'use strict';
const D = window.XC_DATA;
if (!D) return;
const F = D.fin;
const E = F && window.IndustryFin ? IndustryFin.create(F) : null;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fin = v => typeof v === 'number' && Number.isFinite(v);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '–';
const mL = ym => `T${+ym.slice(5, 7)}/${ym.slice(0, 4)}`;
const qL = p => `Q${p.slice(5)}/${p.slice(0, 4)}`;
const dL = d => d.slice(0, 10).split('-').reverse().join('/');
const C = {navy: '#1D2678', blue: '#2938A8', teal: '#2a9fa3', gold: '#c98a00', plum: '#861C52', grey: '#3d4653', sky: '#8997D6', slate: '#5a6682', bronze: '#b8801f'};
const SRC = {vnd: '<a href="https://api-finfo.vndirect.com.vn/v4/financial_statements" target="_blank" rel="noopener">BCTC hợp nhất theo quý (VNDirect finfo)</a>'};

/* ---------- thẻ chart (cùng cấu trúc thẻ của Điện) ---------- */
function card(id, title, o = {}) {
  const c = el('div', 'card pp-card fs-share-host' + (o.cls ? ' ' + o.cls : ''));
  c.dataset.blockId = id; c.dataset.updateKind = o.kind || 'public'; c.dataset.cadence = o.cadence || 'monthly'; c.dataset.refreshStatus = 'loaded';
  c.innerHTML = `<div class="chart-title">${esc(title)}${o.info ? '<button class="chart-info-button fb-info-btn" type="button" aria-expanded="false" aria-label="Cách đọc, cách tính">ⓘ</button>' : ''}</div>`
    + (o.sub ? `<div class="chart-sub">${o.sub}</div>` : '') + (o.info ? `<div class="fb-info" hidden>${o.info}</div>` : '')
    + `<div class="pp-host" id="${id}-host"></div><div class="pw-src">Nguồn: ${o.source || ''}</div>` + (o.note ? `<div class="pw-src-note">${esc(o.note)}</div>` : '');
  const b = c.querySelector('.fb-info-btn');
  if (b) b.addEventListener('click', () => { const i = c.querySelector('.fb-info'); i.hidden = !i.hidden; b.setAttribute('aria-expanded', String(!i.hidden)); });
  return {el: c, host: c.querySelector('.pp-host')};
}
function chart(host, key, categories, series, o = {}) {
  const model = {key, categories, series: series.map(s => ({...s, values: s.values.map(v => fin(v) ? Math.round(v * 100) / 100 : null)})), unit: o.unit || '', digits: o.digits ?? 0,
    stackable: !!o.stackable, native: o.native || 'line', zeroBase: o.zeroBase !== false, aria: o.aria || key};
  if (o.native === 'line' || !o.native) model.series.forEach(s => { s.kind = s.kind || 'line'; });
  if (!window.ChartTypes) return;
  ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
}
const panel = (num, q, sub) => el('section', 'pp-panel pp-q', `<header class="pp-ph"><span class="pp-num">${num}</span><div><h3>${esc(q)}</h3>${sub ? `<p>${sub}</p>` : ''}</div></header>`);
const two = (...cards) => { const g = el('div', 'grid two g2'); cards.forEach(c => g.append(c.el || c)); return g; };
// Ô KPI có đường nhỏ (giống hàng KPI đầu sub-tab của Điện).
function kpi(label, value, unit, delta, sub, spark, color) {
  const k = el('div', 'kpi pp-kpi', `<div class="label l">${esc(label)}</div><div class="value v">${value}${unit ? `<small> ${esc(unit)}</small>` : ''}</div><div class="delta pp-neutral">${delta || ''}</div><div class="sub s">${sub || ''}</div><div class="fb-spark"></div>`);
  if (spark && window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(k.querySelector('.fb-spark'), spark, color || C.blue));
  return k;
}
const kpiRow = items => { const g = el('section', 'grid kpis pp-kpis'); items.forEach(i => g.append(i)); return g; };

/* =========================== dữ liệu nhập khẩu =========================== */
const T = D.trade || {}, FP = D.fpts || {}, PL = D.plants || {}, IN = D.inputs || {};
const CODE = {solid: '281511', liquid: '281512'}, FORM = {solid: 'Xút rắn (HS 281511)', liquid: 'Xút dung dịch (HS 281512)'};
const PC = {'Trung Quốc': '#2938A8', 'Đài Loan': '#8997D6', 'Nhật Bản': '#c98a00', 'Hàn Quốc': '#2a9fa3', 'Thái Lan': '#861C52', 'Ấn Độ': '#dd7f4e', 'Khác': '#9aa1b2'};
const rec = (kind, p, form) => (T[kind] || {})[`${p}|${CODE[form]}`] || null;
const years = kind => [...new Set(Object.keys(T[kind] || {}).map(k => k.split('|')[0]))].filter(p => rec(kind, p, 'solid')?.t != null || rec(kind, p, 'liquid')?.t != null).sort();
const ymL = p => `T${+p.slice(4)}/${p.slice(0, 4)}`;
// Đơn giá bình quân tính lại từ tổng trị giá ÷ tổng lượng (không bình quân các đơn giá).
const price = rs => { const ok = rs.filter(r => r && r.t && r.usd != null); const t = ok.reduce((s, r) => s + r.t, 0), u = ok.reduce((s, r) => s + r.usd, 0); return ok.length === rs.length && t ? u / t : null; };
const SRC_TR = '<a href="https://comtradeplus.un.org/" target="_blank" rel="noopener">UN Comtrade</a> (Việt Nam báo cáo nhập khẩu); tự tính đơn giá = trị giá ÷ lượng';
const SRC_MR = '<a href="https://comtradeplus.un.org/" target="_blank" rel="noopener">UN Comtrade</a> (số liệu đối tác: nước xuất khẩu báo cáo xuất sang Việt Nam)';
const SRC_FPTS = 'FPTS, báo cáo định giá DGC công bố 10/05/2024';
const srcList = arr => (arr || []).filter(s => s && (s.title || s.url)).map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>${s.published ? ' · ' + esc(String(s.published)) : ''}` : esc(s.title) + (s.published ? ' · ' + esc(String(s.published)) : '')).join('; ');

/* =========================== TỔNG QUAN =========================== */
function brief() {
  const host = $('#dataBrief'); if (!host) return;
  const ya = years('vn_annual'), y = ya.at(-1), my = years('mirror_annual').at(-1);
  const s = rec('vn_annual', y, 'solid'), l = rec('vn_annual', y, 'liquid'), ms = rec('mirror_annual', my, 'solid'), ml = rec('mirror_annual', my, 'liquid');
  const s0 = rec('vn_annual', String(y - 1), 'solid'), l0 = rec('vn_annual', String(y - 1), 'liquid');
  const pct = (a, b) => a && b ? (a / b - 1) * 100 : null;
  const tar = (IN.tariffs || []).at(-1);
  const nsE = (PL.nghison_timeline || []).filter(e => e.date_published && e.planned_date).sort((a, b) => String(a.date_published).localeCompare(String(b.date_published))).at(-1);
  const lead = `Việt Nam báo cáo nhập ${nf(s.t / 1000, 1)} nghìn tấn xút rắn và ${nf(l.t / 1000, 1)} nghìn tấn xút dung dịch năm ${y}; đơn giá nhập khẩu bình quân ${nf(s.price)} và ${nf(l.price)} USD/tấn. `
    + `Số liệu đối tác năm ${my}: ${nf(ms.t / 1000, 1)} và ${nf(ml.t / 1000, 1)} nghìn tấn. Dự án xút – clo Nghi Sơn của DGC (50 nghìn tấn NaOH/năm)${nsE ? `: mốc vận hành theo công bố gần nhất ${nsE.planned_date} (${dL(String(nsE.date_published))})` : ''}.` + (D.p4?.monthly?.length ? ` Giá phốt pho vàng (P4) giao ngay Trung Quốc ${dL(D.p4.monthly.at(-1).date)}: ${nf(D.p4.monthly.at(-1).value)} CNY/tấn.` : '');
  const tiles = [
    [`Nhập xút rắn ${y}`, nf(s.t / 1000, 1), 'nghìn tấn', `${sg(pct(s.t, s0?.t))}% so năm trước`, years('vn_annual').map(p => rec('vn_annual', p, 'solid')?.t), C.blue, 'UN Comtrade'],
    [`Nhập xút dung dịch ${y}`, nf(l.t / 1000, 1), 'nghìn tấn', `${sg(pct(l.t, l0?.t))}% so năm trước`, years('vn_annual').map(p => rec('vn_annual', p, 'liquid')?.t), C.teal, 'UN Comtrade'],
    [`Đơn giá nhập khẩu xút rắn ${y}`, nf(s.price), 'USD/tấn', `${sg(pct(s.price, s0?.price))}% so năm trước`, years('vn_annual').map(p => rec('vn_annual', p, 'solid')?.price), C.gold, 'UN Comtrade; tự tính'],
    ['Giá điện bình quân', tar ? nf(tar.avg_price, 0) : 'N/A', 'đ/kWh', tar ? `từ ${dL(tar.effective)} · ${esc(tar.decision)}` : '', (IN.tariffs || []).map(t => t.avg_price), C.grey, 'Bộ Công Thương']];
  host.innerHTML = `<div class="db-l"><div class="db-k"><span class="db-dot"></span>Bản tin dữ liệu</div><div class="db-tk">Hóa chất</div><p class="db-lead">${esc(lead)}</p></div><div class="db-r"></div>`;
  tiles.forEach(([t2, v, un, s2, sp, col, src]) => {
    const c = el('div', 'db-c card', `<div class="db-ch">${esc(t2)}</div><div class="db-v">${v}<span class="db-u">${esc(un)}</span></div><div class="db-s">${s2}</div><div class="db-spark"></div><div class="pw-src">Nguồn: ${esc(src)}</div>`);
    host.querySelector('.db-r').append(c);
    if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(c.querySelector('.db-spark'), sp.filter(fin), col));
  });
}
function overview() {
  const pane = $('#xc-ov-map'); if (!pane) return;
  // 01/12/2026: chuỗi giá trị lên đầu (0.1, sơ đồ chuyển hóa ChemFlow — app/chloralkali-chain.js); bản đồ nhà máy thành 0.2; thẻ phụ Chuỗi giá trị bỏ.
  const s1 = el('section', 'ov-sec', `<header class="ov-sh"><span class="ov-num">0.1</span><div><h3>Chuỗi giá trị ngành Hóa chất: P4, xút, clo</h3></div></header>`); pane.append(s1);
  if (window.XcChain) XcChain.build(s1);
}
// Doanh nghiệp niêm yết (xc-04): 28/11/2026 dời từ Tổng quan › 01 sang Tài chính ngành › 02, câu 2.1.
function listed() {
  const pane = $('#xc-fin-listed'); if (!pane || !E) return;
  const i = F.periods.length - 1, TT = m => E.total(m, E.tickers, 'ttm').per;
  const rev = TT('revenue'), np = TT('npat_parent'), gr = TT('gross'), nd = E.total('net_debt', E.tickers, 'q').per;
  const box = el('div', 'card fb-co-wrap'); box.dataset.blockId = 'xc-04'; box.dataset.updateKind = 'public'; box.dataset.cadence = 'quarterly';
  box.innerHTML = `<div class="chart-title">Doanh nghiệp niêm yết</div><div class="chart-sub">4 quý gần nhất đến ${qL(F.periods[i])} · tỷ đồng · BCTC hợp nhất toàn doanh nghiệp, không phải riêng mảng xút · đường nhỏ: doanh thu 12 quý</div><div class="fb-co-grid"></div><div class="pw-src">Nguồn: ${SRC.vnd}; tự tính</div>`;
  const grid = box.querySelector('.fb-co-grid'), gl = Object.fromEntries(F.groups.map(g => [g.id, g]));
  F.companies.map(c => ({...c, r: rev[c.ticker][i], p: np[c.ticker][i], m: fin(gr[c.ticker][i]) && rev[c.ticker][i] ? gr[c.ticker][i] / rev[c.ticker][i] * 100 : null, d: nd[c.ticker][i]}))
    .forEach(c => {
      const g = gl[c.group], t = el('div', 'fb-co', `<div class="fb-co-h"><b>${c.ticker}</b><span class="fb-co-g" style="--c:${g.color}">${esc(g.label)}</span></div><p>${esc(c.note || '')}</p>
        <dl><div><dt>Doanh thu</dt><dd>${nf(c.r)}</dd></div><div><dt>LNST cổ đông mẹ</dt><dd>${nf(c.p)}</dd></div><div><dt>Biên gộp</dt><dd>${nf(c.m, 1)}%</dd></div><div><dt>Nợ vay ròng</dt><dd>${nf(c.d)}</dd></div></dl><div class="fb-spark"></div>`);
      grid.append(t); if (window.ChartTypes) requestAnimationFrame(() => ChartTypes.spark(t.querySelector('.fb-spark'), F.data[c.ticker].revenue.slice(-12), g.color));
    });
  const q = panel('·', 'Doanh nghiệp nào lớn nhất, lãi nhất, vay nhiều nhất?'); q.append(box); pane.append(q);
}

/* =========================== BỨC TRANH NGÀNH =========================== */
const seg = (name, opts, on) => `<div class="fb-gm-seg" data-k="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${esc(t)}</button>`).join('')}</div>`;
/* 01/12/2026 (người dùng: "phải chia ra cái nào là Xút, cái nào là Clo và P4, trình bày theo flow đầu vào – giữa – đầu ra"):
   Bức tranh ngành = 01 P4 – Phospho · 02 Xút (NaOH) · 03 Clo & sản phẩm gốc clo; mỗi tab Đầu vào → Sản xuất → Đầu ra.
   Các khối chart cũ thành hàm dựng theo pane (Q.*); chart dùng ở hai tab (giá điện) vẽ lại tại chỗ, bản thứ hai không mang data-block-id.
   Link cũ ?sub=import|capacity|cost → xut, nghison → clo. */
const twin = c => { c.el.removeAttribute('data-block-id'); c.el.querySelector('.pp-host').id = ''; return c; };
const Q = {
  imports(p) {
    const ya = years('vn_annual'), mo = T.vn_months_available || [], yMr = years('mirror_annual');
    const k = (kind, form, yr) => rec(kind, yr, form);
    // 1.1 lượng theo thị trường cung ứng + đơn giá nhập khẩu bình quân
    const q1 = panel('·', 'Việt Nam nhập bao nhiêu xút, từ nước nào, giá bao nhiêu?');
    // 02/12/2026: Việt Nam chưa báo cáo UN Comtrade từ 2024 (getDA và truy vấn 2024–2025 trả rỗng) → thêm nút xem số liệu đối tác theo năm
    // (nước xuất khẩu báo cáo xuất sang Việt Nam, FOB) để thấy 2024–nay; giữ là chuỗi riêng, không nối với số Việt Nam báo cáo.
    const ctl = el('div', 'fb-gm-ctl', seg('src', [['vn', `Việt Nam báo cáo (đến ${ya.at(-1) || ''})`], ['mr', `Số liệu đối tác (đến ${yMr.at(-1) || ''})`]], 'vn') + seg('form', [['solid', 'Xút rắn'], ['liquid', 'Xút dung dịch']], 'solid') + seg('freq', [['A', 'Năm'], ['M', `Tháng (T1/2018–${ymL(mo.at(-1) || '')})`]], 'A') + seg('view', [['abs', 'Lượng'], ['yoy', 'So cùng kỳ'], ['share', 'Thị phần']], 'abs'));
    const a = card('xc-11', 'Lượng nhập khẩu theo thị trường cung ứng', {sub: 'tấn sản phẩm', source: SRC_TR, info: 'Việt Nam là bên báo cáo, luồng nhập khẩu. Cơ cấu đối tác: cộng các nước, không cộng dòng World hay dòng khu vực; "Đài Loan" là mã "Other Asia, nes" của Comtrade. Khối lượng là khối lượng tịnh của sản phẩm (Comtrade đánh dấu là số ước tính), chưa quy về NaOH 100%. Việt Nam chưa gửi số liệu năm 2024 trở đi cho UN Comtrade; nút "Số liệu đối tác" cho các năm gần đây theo số các nước xuất khẩu báo cáo (giá FOB, theo kỳ xuất), là chuỗi riêng, không so trực tiếp với số Việt Nam báo cáo; nước không báo cáo năm nào (vd Đài Loan một số năm) thì không có trong năm đó.'});
    const b = card('xc-12', 'Đơn giá nhập khẩu bình quân', {sub: 'USD/tấn sản phẩm · trị giá ÷ khối lượng tịnh, tính lại từ tổng', source: SRC_TR, info: 'Đơn giá nhập khẩu bình quân = tổng trị giá USD ÷ tổng khối lượng tịnh (tấn). Không phải giá giao ngay hay giá bán của doanh nghiệp. Xút rắn và dung dịch là hai chuỗi riêng vì nồng độ khác nhau.'});
    q1.append(ctl, a.el, b.el); p.append(q1);
    const S = {src: 'vn', form: 'solid', freq: 'A', view: 'abs'};
    const draw = () => {
      const mr = S.src === 'mr';
      if (mr) S.freq = 'A';
      const fg = ctl.querySelector('[data-k="freq"]'); fg.hidden = mr; fg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === S.freq)));
      const kind = mr ? 'mirror_annual' : S.freq === 'A' ? 'vn_annual' : 'vn_monthly', ps = mr ? yMr : S.freq === 'A' ? ya : mo, L = ps.map(x => S.freq === 'A' ? x : ymL(x));
      const R = ps.map(x => k(kind, S.form, x)), names = D.partners_top;
      const back = x => S.freq === 'A' ? String(+x - 1) : String(+x.slice(0, 4) - 1) + x.slice(4);
      let series;
      if (S.view === 'abs') series = names.map(n => ({name: n, color: PC[n], kind: 'bar', values: R.map(r => r?.partners?.[n]?.t ?? null)}));
      else if (S.view === 'share') series = names.map(n => ({name: n, color: PC[n], kind: 'bar', values: R.map(r => { const t = r && Object.values(r.partners || {}).reduce((s, v) => s + (v.t || 0), 0); return t ? (r.partners?.[n]?.t || 0) / t * 100 : null; })}));
      else series = [{name: 'Tổng nhập khẩu', color: C.blue, kind: 'bar', values: ps.map((x, i) => { const r0 = k(kind, S.form, back(x)); return R[i]?.t && r0?.t ? (R[i].t / r0.t - 1) * 100 : null; })}];
      a.el.querySelector('.chart-sub').textContent = (S.view === 'abs' ? 'tấn sản phẩm' : S.view === 'share' ? '% tổng lượng các đối tác' : '% so cùng kỳ năm trước') + ' · ' + FORM[S.form] + (mr ? ' · số liệu đối tác: nước xuất khẩu báo cáo xuất sang Việt Nam' : '');
      chart(a.host, `xc-11-${S.src}-${S.form}-${S.freq}-${S.view}`, L, series, {unit: S.view === 'abs' ? 'tấn' : '%', digits: S.view === 'abs' ? 0 : 1, native: S.view === 'yoy' ? 'bar' : 'stack', stackable: S.view !== 'yoy', zeroBase: true});
      b.el.querySelector('.chart-sub').textContent = `USD/tấn sản phẩm · ${FORM[S.form]} · trị giá ÷ khối lượng tịnh` + (mr ? ' · số liệu đối tác (giá FOB tại nước xuất khẩu)' : ' · Việt Nam báo cáo (giá CIF)');
      chart(b.host, `xc-12-${S.src}-${S.form}-${S.freq}`, L, [{name: 'Đơn giá nhập khẩu bình quân', color: C.gold, values: R.map(r => r?.price ?? null)}], {unit: 'USD/tấn', zeroBase: false});
    };
    ctl.addEventListener('click', e => { const bt = e.target.closest('button'); if (!bt) return; const g = bt.parentElement; S[g.dataset.k] = bt.dataset.v; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === bt))); draw(); });
    draw();
    // 1.2 Việt Nam báo cáo và số liệu đối tác
    const q2 = panel('·', 'Nhập khẩu các năm gần đây tăng hay giảm theo số liệu đối tác?');
    const c = card('xc-13', 'Lượng nhập khẩu: Việt Nam báo cáo và số liệu đối tác', {sub: 'nghìn tấn sản phẩm · theo năm', source: SRC_MR, info: 'Số liệu đối tác = các nước xuất khẩu báo cáo lượng xuất sang Việt Nam (giá FOB, theo kỳ xuất), giữ là chuỗi riêng. Đài Loan không báo cáo cho UN Comtrade nên không có trong số liệu đối tác (theo Việt Nam báo cáo, Đài Loan cung ~15 nghìn tấn xút rắn năm 2022).'});
    q2.append(c.el); p.append(q2);
    const YY = [...new Set([...ya, ...years('mirror_annual')])].sort();
    chart(c.host, 'xc-13', YY, [['solid', 'Rắn', C.blue, C.navy], ['liquid', 'Dung dịch', C.teal, '#7fc4c6']].flatMap(([f, n, c1, c2]) => [
      {name: `${n} · Việt Nam báo cáo`, color: c1, kind: 'bar', values: YY.map(x => k('vn_annual', f, x)?.t / 1000 || null)},
      {name: `${n} · số liệu đối tác`, color: c2, kind: 'line', values: YY.map(x => k('mirror_annual', f, x)?.t / 1000 || null)}]), {unit: 'nghìn tấn', digits: 1, native: 'bar'});
  },
  capacity(p) {
    const plants = PL.plants || [], snap = FP.capacity_snapshot || {rows: []}, klass = plantClass;
    // 2.1 công suất theo nhà máy
    const q1 = panel('·', 'Nhà máy nào có xút để bán?');
    const CL = {merchant: ['Bán ra thị trường', '#2938A8'], captive: ['Chủ yếu dùng nội bộ', '#9aa1b2'], project: ['Dự án (chưa vận hành)', '#c98a00'], unknown: ['Chưa rõ', '#d6dbe8']};
    const ctl = el('div', 'fb-gm-ctl', seg('snap', [['upd', 'Cập nhật 11/2026'], ['fpts', 'Ảnh chụp FPTS 2024']], 'upd'));
    const c = el('div', 'card'); c.dataset.blockId = 'xc-21'; c.dataset.updateKind = 'document'; c.dataset.cadence = 'event';
    q1.append(ctl, c); p.append(q1);
    const drawCap = mode => {
      let rows;
      if (mode === 'fpts') rows = snap.rows.map(r => ({name: r.plant, v: r.value, cls: r.class, note: 'FPTS 10/05/2024', src: SRC_FPTS}));
      else rows = plants.map(x => ({name: (x.ticker ? x.ticker.split(' ')[0] + ' · ' : '') + (x.short || x.plant || x.company).replace(/^Nhà máy /, '').split(' (')[0], v: fin(x.capacity_naoh_tpy) ? x.capacity_naoh_tpy / 1000 : null,
        cls: klass(x),
        note: `${x.capacity_basis || ''}${x.as_of ? ' · xác minh ' + x.as_of : ''}`, src: srcList(x.sources)}));
      rows.sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
      const mx = Math.max(...rows.map(r => r.v || 0));
      c.innerHTML = `<div class="chart-title">Công suất thiết kế xút theo nhà máy</div><div class="chart-sub">nghìn tấn NaOH/năm · ${mode === 'fpts' ? 'ảnh chụp FPTS 10/05/2024 (FPTS ghi tổng ~200 nghìn tấn quy 100%; năm nhà máy hiện hữu trên chart cộng ' + nf(snap.chart_sums?.existing) + ', ba cơ sở thương mại cộng ' + nf(snap.chart_sums?.merchant) + ', phần chữ ghi ~' + nf(snap.text_totals?.merchant) + ')' : 'cập nhật theo tài liệu doanh nghiệp, ngày xác minh từng cơ sở'}</div>
        <div class="xc-hbars">${rows.map(r => `<div class="xc-hb" title="${esc(r.note)}"><span class="xc-hb-n">${esc(r.name)}</span><span class="xc-hb-t">${r.v != null ? `<i style="width:${r.v / mx * 100}%;background:${CL[r.cls][1]}"></i><b>${nf(r.v, r.v < 10 ? 1 : 0)}</b>` : '<em>chưa có số công suất</em>'}</span><small>${esc(r.note)}</small></div>`).join('')}</div>
        <div class="fb-gm-legend">${Object.values(CL).map(([t, col]) => `<span><i class="xc-sw" style="background:${col}"></i>${t}</span>`).join('')}</div>
        <div class="pw-src">Nguồn: ${mode === 'fpts' ? SRC_FPTS + ' (tr. 21)' : 'tài liệu doanh nghiệp, FPTS (nguồn từng cơ sở khi rê chuột)'}</div>`;
    };
    ctl.addEventListener('click', e => { const bt = e.target.closest('button'); if (!bt) return; ctl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === bt))); drawCap(bt.dataset.v); });
    drawCap('upd');
  },
  // 2.2 HVT: sản lượng xút, phần bán ra thị trường
  hvtNaoh(p) {
    const hv = hvtNaoh();
    if (hv.length) {
      const q2 = panel('·', 'Công suất đã thành bao nhiêu sản lượng, bao nhiêu bán ra?');
      const sold = Object.fromEntries((PL.production || []).filter(x => x.company === 'HVT' && x.product === 'Xút thương phẩm').map(x => [x.year_or_period, x.value]));
      const d = card('xc-22', 'HVT: sản lượng xút sản xuất và phần thương phẩm', {sub: 'tấn, quy 100% (HVT ghi "Xút 100%")', kind: 'document', cadence: 'annual', source: srcList([...new Map(hv.flatMap(x => x.sources).map(s => [s.url, s])).values()].slice(0, 3)), info: 'Phần thương phẩm (bán ra thị trường) chỉ có trong BCTN 2019–2021. Không tính tỷ lệ sử dụng công suất vì chưa có công suất cùng cơ sở nồng độ theo từng năm.'});
      q2.append(d.el); p.append(q2);
      chart(d.host, 'xc-22', hv.map(x => x.year_or_period), [{name: 'Sản xuất (tổng)', color: C.blue, kind: 'bar', values: hv.map(x => x.value)}, {name: 'Thương phẩm (bán ra)', color: C.gold, kind: 'bar', values: hv.map(x => sold[x.year_or_period] ?? null)}], {unit: 'tấn', native: 'bar'});
    }
  },
  nghison(p) {
    // 01/12/2026: bỏ thẻ mốc dự án theo ngày công bố (xc-31) theo yêu cầu người dùng; giữ XDCB dở dang và giải ngân.
    const xd = nsXdcb();
    // 3.2 XDCB dở dang và giải ngân
    if (xd.length) {
      const q2 = panel('·', 'Dự án Nghi Sơn: vốn đã vào đến đâu?');
      // 02/12/2026: nguồn hiện 3 nguồn của các kỳ mới nhất (trước đây 3 nguồn cũ nhất nên không thấy BCTC quý mới).
      const d = card('xc-32', 'Nghi Sơn: XDCB dở dang và giải ngân lũy kế', {sub: 'tỷ đồng', kind: 'document', cadence: 'quarterly', source: srcList([...new Map([...xd].sort((x, y) => y.as_of.localeCompare(x.as_of)).flatMap(x => x.sources || []).map(s => [s.url, s])).values()].slice(0, 3))});
      q2.append(d.el); p.append(q2);
      const dates = [...new Set(xd.map(x => x.as_of))].sort();
      chart(d.host, 'xc-32', dates.map(dL), [{name: 'XDCB dở dang (số dư)', color: C.gold, kind: 'bar', values: dates.map(t => xd.find(x => x.as_of === t && /dở dang/i.test(x.metric) && !/giải ngân/i.test(x.metric))?.value ?? null)},
        {name: 'Giải ngân lũy kế', color: C.blue, kind: 'bar', values: dates.map(t => xd.find(x => x.as_of === t && /giải ngân/i.test(x.metric))?.value ?? null)}], {unit: 'tỷ đồng', native: 'bar'});
    }
  },
  // 02/12/2026 (spec người dùng): 3.2 Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn — chỉ phương án cập nhật gần nhất (Yuanta 10/11/2026, PA 15/10/2026),
  // bỏ nút chuyển FPTS 2024 (giữ trong plants.json › nghison_products.fpts_2024); NaOH 50.000 t ở tab Xút (chart công suất nhà máy), gốc phospho 10.000 t ở tab P4.
  nsProducts(p) {
    const pr = PL.nghison_products || {}, L0 = pr.latest || [];
    const NAME = [[/^PAC/, 'PAC (32% Al₂O₃)'], [/^Ca\(OCl\)2/, 'Calcium hypochlorite'], [/^Axit HCl/, 'Axit HCl (31%)'], [/^Javen/, 'Javen'], [/^Calcium chloride/, 'Calcium chloride'], [/^Clo lỏng/, 'Clo lỏng'], [/^Chloramin/, 'Chloramin B']];
    const rows = NAME.map(([re, n]) => { const x = L0.find(r => re.test(r.product)); return x && fin(x.capacity_tpy) ? {n, v: x.capacity_tpy} : null; }).filter(Boolean).sort((a, b) => b.v - a.v);
    const by = L0.find(r => /^Phụ phẩm/.test(r.product)), tot = L0.find(r => /^Tổng/.test(r.product));
    if (!rows.length) return;
    const q = panel('·', 'Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn');
    const c = el('div', 'card xc-plain'); c.dataset.blockId = 'xc-33'; c.dataset.updateKind = 'document'; c.dataset.cadence = 'event';
    c.innerHTML = `<div class="chart-title">Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn</div><div class="chart-sub">tấn/năm · phương án điều chỉnh 15/10/2026</div>
      <div class="xc-hb-cv" style="height:${rows.length * 38 + 40}px"><canvas role="img" aria-label="Công suất thiết kế sản phẩm gốc clo Nghi Sơn"></canvas></div>
      ${by ? `<ul class="xc-note-list"><li>Phụ phẩm HCl (31%): <b>${nf(by.capacity_tpy)}</b> tấn/năm</li><li>Phát sinh gắn với dây chuyền sản xuất 10.000 tấn H₃PO₃/năm</li><li>Không nằm trong tổng công suất thiết kế công bố ${tot && fin(tot.capacity_tpy) ? nf(tot.capacity_tpy) : '151.000'} tấn/năm</li><li>Không mặc định toàn bộ phụ phẩm là sản lượng thương phẩm bán ra bên ngoài</li></ul>` : ''}
      <div class="pw-src">Nguồn: Yuanta Việt Nam, báo cáo DGC ngày 10 tháng 11 năm 2026, Bảng 1, trang 2; phương án điều chỉnh ngày 15 tháng 10 năm 2026</div>`;
    q.append(c); p.append(q);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: rows.map(r => r.n), datasets: [{data: rows.map(r => r.v), backgroundColor: CO_COL.DGC, borderRadius: 3, maxBarThickness: 22}]}, plugins: [END_LBL],
      options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: {duration: 250}, layout: {padding: {right: 56}}, plugins: {legend: {display: false}, xcEnd: {show: true}, tooltip: {backgroundColor: '#1D2678', callbacks: {label: x => nf(x.raw) + ' tấn/năm'}}},
        scales: {x: {beginAtZero: true, grid: {display: false}, border: {display: false}, ticks: {display: false}}, y: {grid: {display: false}, ticks: {color: '#334155', font: {size: 12}}}}}});
  },
  // 02/12/2026: 3.3 Sản lượng sản xuất thực tế — small multiples 3×2, mỗi sản phẩm một thang đo riêng từ 0, cột theo năm 2019 → năm có số gần nhất.
  // Không nội suy, năm thiếu để trống; HCl tổng số và HCl thương phẩm là hai chuỗi riêng, không cộng; PAC bột, PAC lỏng tách riêng.
  // Doanh nghiệp khác HVT chỉ vẽ chung khi bản ghi có same_basis_as: 'HVT' (cùng định nghĩa, đơn vị, cơ sở nồng độ).
  cloOutput(p) {
    const P = (PL.production || []).filter(x => x.metric === 'Sản lượng sản xuất' && /^\d{4}$/.test(x.year_or_period) && fin(x.value));
    const SM = [['Axit HCl', [['HCl (tổng số)', 'tổng số'], ['HCl thương phẩm', 'thương phẩm']]], ['Javen', [['Javen', '']]], ['PAC bột', [['PAC bột', '']]],
      ['PAC lỏng', [['PAC dịch', '']]], ['Clo lỏng', [['Clo lỏng', '']]], ['Vi-Chlorine', [['Vi-Chlorine', '']]]];
    const ser = SM.map(([title, keys]) => ({title, series: keys.flatMap(([prod, tag], ki) => [...new Set(P.filter(x => x.product === prod && (x.company === 'HVT' || x.same_basis_as === 'HVT')).map(x => x.company))]
      .map(co => ({name: co + (tag ? ' · ' + tag : ''), co, alt: ki > 0, recs: P.filter(x => x.product === prod && x.company === co)})))})).filter(g => g.series.length);
    if (!ser.length) return;
    const used = ser.flatMap(g => g.series.flatMap(s => s.recs)), yMax = Math.max(...used.map(x => +x.year_or_period)), YS = [];
    for (let y = 2019; y <= yMax; y++) YS.push(String(y));
    const q = panel('·', 'Sản lượng sản xuất thực tế theo sản phẩm');
    const c = el('div', 'card xc-plain'); c.dataset.blockId = 'xc-34'; c.dataset.updateKind = 'document'; c.dataset.cadence = 'annual';
    // Gom nguồn cùng loại: "HVT – Báo cáo thường niên 2020; … 2025" → "HVT – Báo cáo thường niên 2020, 2021, …".
    const srcG = new Map(); used.flatMap(r => (r.sources || []).map(s0 => String(s0.title || '').split(' (')[0])).filter(Boolean).forEach(t => { const m = t.match(/^(.*?)\s(20\d\d)$/), k = m ? m[1] : t; if (!srcG.has(k)) srcG.set(k, new Set()); if (m) srcG.get(k).add(m[2]); });
    const srcT = [...srcG].map(([k, ys]) => ys.size ? k + ' ' + [...ys].sort().join(', ') : k);
    const cos = [...new Set(ser.flatMap(g => g.series.map(s => s.co)))];
    c.innerHTML = `<div class="chart-title">Sản lượng sản xuất sản phẩm gốc clo theo doanh nghiệp</div><div class="chart-sub">tấn sản phẩm · sản lượng sản xuất, không phải tiêu thụ · mỗi biểu đồ một thang đo riêng · nồng độ không công bố</div>
      <div class="fb-gm-legend xc-sm-lg">${cos.map(co => `<span><i class="xc-sw" style="background:${CO_COL[co] || C.grey}"></i>${co}</span>`).join('')}</div>
      <div class="xc-sm">${ser.map(g => `<div class="xc-sm-c"><div class="xc-sm-t">${esc(g.title)}</div><div class="xc-sm-cv"><canvas role="img" aria-label="${esc(g.title)}"></canvas></div></div>`).join('')}</div>
      <div class="pw-src">Nguồn: ${esc(srcT.slice(0, 4).join('; ') || 'báo cáo thường niên doanh nghiệp')}</div>`;
    q.append(c); p.append(q);
    if (!window.Chart) return;
    c.querySelectorAll('.xc-sm-cv canvas').forEach((cv, i) => { const g = ser[i];
      new Chart(cv, {type: 'bar', data: {labels: YS, datasets: g.series.map(s => ({label: s.name, data: YS.map(y => s.recs.find(r => r.year_or_period === y)?.value ?? null),
        backgroundColor: (CO_COL[s.co] || C.grey) + (s.alt ? '73' : ''), borderRadius: 2, maxBarThickness: 22, noLast: s.alt}))}, plugins: [LAST_LBL],
        options: {responsive: true, maintainAspectRatio: false, animation: {duration: 250}, layout: {padding: {top: 16}},
          plugins: {legend: {display: g.series.length > 1, position: 'bottom', labels: {boxWidth: 10, font: {size: 10.5}}}, xcLast: {show: true}, tooltip: {backgroundColor: '#1D2678', filter: x => x.raw != null, callbacks: {label: x => `${x.dataset.label}: ${nf(x.raw)} tấn`}}},
          scales: {x: {grid: {display: false}, ticks: {color: '#64748B', font: {size: 10.5}}}, y: {beginAtZero: true, grid: {color: '#F1F3F8'}, border: {display: false}, ticks: {color: '#94A3B8', font: {size: 10}, maxTicksLimit: 4, callback: v => nf(v)}}}}}); });
  },
  // 02/12/2026: dời từ 3.2 (Clo) — hóa chất gốc phospho của Nghi Sơn, trần chung 10.000 t/năm quy H₃PO₃.
  nsPhos(p) {
    const x = (PL.nghison_products?.latest || []).find(r => /gốc phốt pho/.test(r.product)); if (!x || !fin(x.capacity_tpy)) return;
    const q = panel('·', 'Công suất thiết kế hóa chất gốc phospho – Nghi Sơn');
    const c = el('div', 'card xc-plain'); c.dataset.blockId = 'xc-62'; c.dataset.updateKind = 'document'; c.dataset.cadence = 'event';
    c.innerHTML = `<div class="chart-title">Công suất thiết kế hóa chất gốc phospho – Nghi Sơn</div><div class="chart-sub">tấn/năm, quy đổi H₃PO₃ · phương án điều chỉnh 15/10/2026</div>
      <div class="xc-hb-cv" style="height:80px"><canvas role="img" aria-label="Công suất hóa chất gốc phospho Nghi Sơn"></canvas></div>
      <ul class="xc-note-list"><li>Gồm H₃PO₃, H₃PO₄, PCl₃, PCl₅; cơ cấu linh hoạt giữa 4 sản phẩm, trần chung ${nf(x.capacity_tpy)} tấn/năm quy H₃PO₃</li></ul>
      <div class="pw-src">Nguồn: Yuanta Việt Nam, báo cáo DGC ngày 10 tháng 11 năm 2026, Bảng 1, trang 2</div>`;
    q.append(c); p.append(q);
    if (window.Chart) new Chart(c.querySelector('canvas'), {type: 'bar', data: {labels: ['Hóa chất gốc phospho'], datasets: [{data: [x.capacity_tpy], backgroundColor: CO_COL.DGC, borderRadius: 3, maxBarThickness: 22}]}, plugins: [END_LBL],
      options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: {duration: 250}, layout: {padding: {right: 56}}, plugins: {legend: {display: false}, xcEnd: {show: true}, tooltip: {backgroundColor: '#1D2678', callbacks: {label: v => nf(v.raw) + ' tấn/năm quy H₃PO₃'}}},
        scales: {x: {beginAtZero: true, grid: {display: false}, border: {display: false}, ticks: {display: false}}, y: {grid: {display: false}, ticks: {color: '#334155', font: {size: 12}}}}}});
  },
  // 01/12/2026: giá xút (NaOH) giao ngay Trung Quốc, Sunsirs qua WiData 73964 (data/chloralkali/naoh-price.json); cùng cách ghép chuỗi quý như giá P4.
  naohPrice(p) {
    const X = D.naoh || {}, M = X.monthly || [], W = X.weekly || [];
    if (!M.length) return;
    const SRC_N = `<a href="${esc(X.source_url || '#')}" target="_blank" rel="noopener">Sunsirs</a> (qua WiData), giá xút giao ngay Trung Quốc, giá trị ngày cuối kỳ`;
    const QS = quarterSeries(X), QK = [...QS.keys()].sort((a, b) => qSort(a) < qSort(b) ? -1 : 1);
    const q1 = panel('·', 'Giá xút Trung Quốc đang ở đâu so với các năm trước?');
    const a = card('xc-15', 'Giá xút (NaOH) giao ngay Trung Quốc, cuối mỗi quý', {sub: 'CNY/tấn · ngày ghi nhận cuối quý của nguồn (quý hiện tại: ngày mới nhất) · chưa rõ nồng độ, không so được với đơn giá nhập khẩu', cadence: 'daily', kind: 'document', source: SRC_N, info: 'Nguồn Sunsirs ("Caustic soda", nhóm Hóa chất) qua WiData, giá trị ngày cuối kỳ, không phải bình quân. Trang giá Sunsirs không ghi nồng độ. Trước 03/2024 nguồn chỉ còn số theo quý (17/25 điểm mang ngày mùng 1 của tháng cuối quý, vd 01/03/2018); từ 03/2024 lấy giá cuối tháng 3, 6, 9, 12. Quý 1/2024 có hai giá: 782 (quý, 01/03/2024) và 852 (cuối tháng, 31/03/2024); chuỗi nối hai định nghĩa nên tăng trưởng quanh điểm nối chỉ mang tính tham khảo.'});
    q1.append(a.el); p.append(q1);
    chart(a.host, 'xc-15', QK, [{name: 'Giá xút Trung Quốc', color: C.blue, values: QK.map(k => QS.get(k).value)}], {unit: 'CNY/tấn', zeroBase: false});
    const q2 = panel('·', 'Giá xút tăng hay giảm trong năm nay?');
    const b = card('xc-16', 'Giá xút (NaOH) giao ngay Trung Quốc theo tuần', {sub: 'CNY/tấn · giá ngày cuối tuần', cadence: 'daily', kind: 'document', source: SRC_N});
    q2.append(b.el); p.append(q2);
    chart(b.host, 'xc-16', W.map(r => dL(r.date)), [{name: 'Giá xút Trung Quốc', color: C.blue, values: W.map(r => r.value)}], {unit: 'CNY/tấn', zeroBase: false});
  },
  p4Market(p) {
    const P4 = D.p4 || {}, M = P4.monthly || [], W = P4.weekly || [];
    if (!M.length) return;
    const SRC_P4 = `<a href="${esc(P4.source_url || '#')}" target="_blank" rel="noopener">Sunsirs</a> (qua WiData), giá giao ngay Trung Quốc, giá trị ngày cuối kỳ`;
    // Chuỗi theo quý: quý cũ lấy từ chuỗi quý của nguồn; từ 03/2024 lấy giá cuối tháng 3, 6, 9, 12 (quý đang chạy lấy ngày mới nhất).
    const qOf = d => `Q${Math.ceil(+d.slice(5, 7) / 3)}/${d.slice(0, 4)}`, mStart = M[0].date;
    const QS = new Map();
    (P4.quarterly || []).filter(r => r.date.slice(0, 7) < mStart.slice(0, 7)).forEach(r => QS.set(qOf(r.date), r));
    M.forEach((r, i) => { const mm = +r.date.slice(5, 7); if (mm % 3 === 0 || i === M.length - 1) QS.set(qOf(r.date), r); });
    const qKey = k => k.slice(3) + k[1];
    const QK = [...QS.keys()].sort((a, b) => qKey(a) < qKey(b) ? -1 : 1);
    const q1 = panel('·', 'Giá P4 Trung Quốc đang ở đâu so với các năm trước?');
    const a = card('xc-51', 'Giá P4 giao ngay Trung Quốc, cuối mỗi quý', {sub: 'CNY/tấn · ngày ghi nhận cuối quý của nguồn (quý hiện tại: ngày mới nhất)', cadence: 'daily', kind: 'document', source: SRC_P4, info: 'Nguồn Sunsirs qua WiData trả giá trị ngày cuối kỳ, không phải bình quân. Trước 03/2024 nguồn chỉ còn số theo quý (17/25 điểm mang ngày mùng 1 của tháng cuối quý, vd 01/11/2021); từ 03/2024 lấy giá cuối tháng 3, 6, 9, 12. Quý 1/2024 có hai giá: 24.260 (quý, 01/03/2024) và 22.660 (cuối tháng, 31/03/2024); chuỗi nối hai định nghĩa nên tăng trưởng quanh điểm nối chỉ mang tính tham khảo.'});
    q1.append(a.el); p.append(q1);
    chart(a.host, 'xc-51', QK, [{name: 'Giá P4 Trung Quốc', color: C.plum, values: QK.map(k => QS.get(k).value)}], {unit: 'CNY/tấn', zeroBase: false});
    const q2 = panel('·', 'Giá P4 tăng hay giảm trong năm nay?');
    const b = card('xc-52', 'Giá P4 giao ngay Trung Quốc theo tuần', {sub: 'CNY/tấn · giá ngày cuối tuần', cadence: 'daily', kind: 'document', source: SRC_P4});
    q2.append(b.el); p.append(q2);
    chart(b.host, 'xc-52', W.map(r => dL(r.date)), [{name: 'Giá P4 Trung Quốc', color: C.plum, values: W.map(r => r.value)}], {unit: 'CNY/tấn', zeroBase: false});
  },
  p4Export(p) {
    const vy = p4yrs('p4_vn_annual'), my = p4yrs('p4_mirror_annual'), rp = p4rec;
    if (vy.length || my.length) {
      const q3 = panel('·', 'Việt Nam xuất khẩu bao nhiêu P4, sang đâu, giá bao nhiêu?');
      const c = card('xc-53', 'Xuất khẩu P4 (HS 280470) của Việt Nam theo thị trường', {sub: 'tấn · số liệu đối tác: nước nhập khẩu báo cáo nhập từ Việt Nam', cadence: 'annual', source: '<a href="https://comtradeplus.un.org/" target="_blank" rel="noopener">UN Comtrade</a> (số liệu đối tác)', info: 'Dùng số liệu đối tác vì chuỗi Việt Nam báo cáo thiếu và lệch (năm 2019, 2020 khối lượng bất thường, năm 2022 không có khối lượng, chưa có 2024–2025). HS 280470 là phốt pho nói chung.'});
      const d = card('xc-54', 'Lượng xuất khẩu P4: Việt Nam báo cáo và số liệu đối tác', {sub: 'nghìn tấn', cadence: 'annual', source: '<a href="https://comtradeplus.un.org/" target="_blank" rel="noopener">UN Comtrade</a> (Việt Nam báo cáo, giá FOB; nước nhập khẩu báo cáo, giá CIF)', info: 'Số liệu đối tác = các nước nhập khẩu báo cáo nhập từ Việt Nam; giữ là chuỗi riêng, không cộng với số Việt Nam báo cáo. Năm Việt Nam báo cáo khối lượng bất thường (đơn giá suy ra trên 20.000 USD/tấn) hoặc không có khối lượng thì để trống.'});
      const e = card('xc-55', 'Đơn giá xuất khẩu P4 bình quân', {sub: 'USD/tấn · trị giá ÷ khối lượng tịnh', cadence: 'annual', source: '<a href="https://comtradeplus.un.org/" target="_blank" rel="noopener">UN Comtrade</a>; tự tính', info: 'Số liệu đối tác theo giá CIF tại nước nhập khẩu; Việt Nam báo cáo theo giá FOB. Hai chuỗi riêng.'});
      q3.append(c.el, d.el, e.el); p.append(q3);
      const names = D.p4_partners_top || [], PC2 = {'Nhật Bản': C.gold, 'Ấn Độ': '#dd7f4e', 'Hàn Quốc': C.teal, 'Trung Quốc': C.blue, 'Indonesia': C.plum, 'Hà Lan': C.sky, 'Khác': '#9aa1b2'};
      chart(c.host, 'xc-53', my, names.map(n => ({name: n, color: PC2[n] || C.grey, kind: 'bar', values: my.map(y => rp('p4_mirror_annual', y)?.partners?.[n]?.t ?? null)})), {unit: 'tấn', native: 'stack', stackable: true});
      const YY = [...new Set([...vy, ...my])].sort();
      chart(d.host, 'xc-54', YY, [{name: 'Lượng · Việt Nam báo cáo', color: C.gold, kind: 'bar', values: YY.map(y => rp('p4_vn_annual', y)?.t / 1000 || null)},
        {name: 'Lượng · số liệu đối tác', color: '#e6c98a', kind: 'bar', values: YY.map(y => rp('p4_mirror_annual', y)?.t / 1000 || null)}], {unit: 'nghìn tấn', digits: 1, native: 'bar'});
      chart(e.host, 'xc-55', YY, [{name: 'Số liệu đối tác (CIF)', color: C.navy, values: YY.map(y => rp('p4_mirror_annual', y)?.price ?? null)},
        {name: 'Việt Nam báo cáo (FOB)', color: C.plum, values: YY.map(y => rp('p4_vn_annual', y)?.price ?? null)}], {unit: 'USD/tấn', zeroBase: false});
    }
  },
  // Giá điện sản xuất qua các lần điều chỉnh; isTwin: bản vẽ lại ở tab thứ hai (không mang data-block-id).
  tariff(p, isTwin) {
    const TA = IN.tariffs || [];
    if (!TA.length) return;
    // 4.1 bậc thang giá điện sản xuất theo ngày hiệu lực
    const q1 = panel('·', 'Giá điện sản xuất tăng bao nhiêu qua các lần điều chỉnh?');
    // 02/12/2026 (người dùng: "không có insight"): trục thời gian theo tỷ lệ thật (trước đây mỗi quyết định cách đều), vẽ cùng lúc 3 khung giờ,
    // thêm cách xem tăng cộng dồn so với 12/2017 và dòng tóm tắt mức tăng; đoạn sau 01/11/2026 nét đứt vì đổi cách phân cấp điện áp.
    const ctl = el('div', 'fb-gm-ctl', seg('tier', [['0', 'Cấp cao nhất'], ['1', 'Cấp 2'], ['2', 'Cấp 3'], ['3', 'Cấp thấp nhất']], '0') + seg('view', [['lvl', 'Mức giá'], ['cum', 'Tăng cộng dồn từ 12/2017']], 'lvl'));
    const c = card('xc-41', 'Giá điện sản xuất theo khung giờ qua các lần điều chỉnh', {sub: 'đ/kWh, chưa gồm VAT', kind: 'document', cadence: 'event', source: 'Quyết định của Bộ Công Thương', info: 'Mỗi điểm là một quyết định điều chỉnh giá, trục ngang theo thời gian thật. Cấp 1–4 trước 01/11/2026: ≥110 kV; 22–<110 kV; 6–<22 kV; <6 kV. Từ 01/11/2026: ≥220 kV; >35–<220 kV; trung áp >1–35 kV; hạ áp ≤1 kV; khung giờ cao điểm, thấp điểm cũng đổi (QĐ 963/QĐ-BCT), nên đoạn sau 01/11/2026 vẽ nét đứt, không so trực tiếp với trước. Tăng cộng dồn = giá kỳ ÷ giá 01/12/2017 − 1.'});
    if (isTwin) twin(c);
    q1.append(ctl, c.el); p.append(q1);
    const S = {tier: '0', view: 'lvl'};
    const BANDS = [['cao_diem', 'Cao điểm', C.plum], ['binh_thuong', 'Giờ bình thường', C.blue], ['thap_diem', 'Thấp điểm', C.teal]];
    const yr = d => { const t = new Date(d + 'T00:00:00'); return t.getFullYear() + (t - new Date(t.getFullYear(), 0, 1)) / (365.25 * 864e5); };
    const nw = TA.map(t => /MỚI/.test(t.voltage_scheme || '')), oldIx = TA.map((t, i) => i).filter(i => !nw[i]), lastOld = oldIx.at(-1);
    const today = new Date().toISOString().slice(0, 10);
    const drawT = () => {
      const tier = +S.tier, val = (i, b) => TA[i].table[tier]?.[b] ?? null;
      const ds = BANDS.map(([b, n, col]) => {
        const base = val(0, b), pt = i => ({x: yr(TA[i].effective), y: S.view === 'cum' ? (val(i, b) / base - 1) * 100 : val(i, b), i});
        const data = TA.map((t, i) => pt(i)); data.push({...pt(TA.length - 1), x: yr(today), end: true});
        return {label: n, data, stepped: 'before', borderColor: col, backgroundColor: col, borderWidth: 2, pointRadius: data.map(d => d.end ? 0 : 3.5),
          segment: {borderDash: x => nw[data[x.p1DataIndex].i] && !nw[data[x.p0DataIndex].i] ? [6, 4] : nw[data[x.p0DataIndex].i] ? [6, 4] : undefined}};
      });
      // Dòng tóm tắt: giờ bình thường, cùng cách phân cấp cũ, từ mốc đầu tới quyết định cuối trước khi đổi cách phân cấp.
      const b0 = val(0, 'binh_thuong'), b1 = val(lastOld, 'binh_thuong'), yrs = yr(TA[lastOld].effective) - yr(TA[0].effective);
      const off = val(lastOld, 'thap_diem') / b1 * 100, pk = val(lastOld, 'cao_diem') / b1 * 100;
      c.el.querySelector('.chart-sub').textContent = `${S.view === 'cum' ? '% so với giá 01/12/2017' : 'đ/kWh, chưa gồm VAT'} · ${TA[0].table[tier].voltage}, giờ bình thường: ${nf(b0)} → ${nf(b1)} đ/kWh (${sg((b1 / b0 - 1) * 100)}%) qua ${oldIx.length - 1} lần tăng trong ${nf(yrs, 1)} năm; ở ${dL(TA[lastOld].effective)} thấp điểm bằng ${nf(off)}%, cao điểm bằng ${nf(pk)}% giờ bình thường`;
      c.host.innerHTML = '<canvas></canvas>'; const cv = c.host.querySelector('canvas'); c.host.style.height = '320px';
      if (c.host._ch) c.host._ch.destroy();
      c.host._ch = new Chart(cv, {type: 'line', data: {datasets: ds},
        options: {maintainAspectRatio: false, parsing: false, interaction: {mode: 'nearest', axis: 'x', intersect: false},
          plugins: {legend: {position: 'bottom', labels: {boxWidth: 12}}, tooltip: {filter: i => !i.raw.end, callbacks: {
            title: i => { const t = TA[i[0].raw.i]; return `${t.decision} · hiệu lực ${dL(t.effective)}${nw[i[0].raw.i] ? ' · cách phân cấp mới' : ''}`; },
            label: i => { const k = i.raw.i, b = BANDS[i.datasetIndex][0], v = val(k, b), pv = k ? val(k - 1, b) : null;
              return `${BANDS[i.datasetIndex][1]}: ${S.view === 'cum' ? sg(i.raw.y) + '%' : nf(v) + ' đ/kWh'}${pv && !nw[k] ? ` (${sg((v / pv - 1) * 100)}% so lần trước)` : ''}`; }}}},
          scales: {x: {type: 'linear', min: yr(TA[0].effective) - 0.15, max: yr(today) + 0.1, afterBuildTicks: ax => { ax.ticks = []; for (let y = Math.ceil(ax.min); y <= Math.floor(ax.max); y++) ax.ticks.push({value: y}); }, ticks: {callback: x => String(x)}, grid: {color: '#eef0f6'}},
            y: {ticks: {callback: x => S.view === 'cum' ? nf(x) + '%' : nf(x)}}}}});
    };
    ctl.addEventListener('click', e => { const bt = e.target.closest('button'); if (!bt) return; const g = bt.parentElement; S[g.dataset.k] = bt.dataset.v; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === bt))); drawT(); });
    drawT();
  },
  powerIntl(p) {
    // 4.3 so sánh giá điện công nghiệp (FPTS)
    const q3 = panel('·', 'Giá điện Việt Nam rẻ hay đắt hơn các nước xuất khẩu xút sang Việt Nam?');
    const d = card('xc-43', 'Giá điện công nghiệp theo quốc gia', {sub: 'US cent/kWh · số liệu FPTS tổng hợp từ Global Petrol Prices, công bố 05/2024', kind: 'document', cadence: 'event', source: SRC_FPTS + ' (tr. 21), Global Petrol Prices'});
    q3.append(d.el); p.append(q3);
    const pc = FP.power_price_compare?.rows || [];
    chart(d.host, 'xc-43', pc.map(r => r[0]), [{name: 'Giá điện công nghiệp', color: C.grey, kind: 'bar', values: pc.map(r => r[1])}], {unit: 'US cent/kWh', digits: 1, native: 'bar'});
  },
  salt(p) {
    const q4 = panel('·', 'Hạn ngạch nhập khẩu muối tăng hay giảm?');
    const f = card('xc-44', 'Hạn ngạch nhập khẩu muối (toàn nhóm HS 2501)', {sub: 'tấn · không riêng muối công nghiệp; ngoài hạn ngạch chịu thuế cao (khoảng 50%)', kind: 'document', cadence: 'annual', source: 'Bộ Công Thương, thông tư hạn ngạch thuế quan nhập khẩu muối hằng năm; Việt Nam News; LuatVietnam', info: 'Hạn ngạch áp cho toàn nhóm HS 2501 (muối ăn, muối biến tính, NaCl tinh khiết, nước biển). Năm 2018–2020 theo Việt Nam News (12/03/2019) và LuatVietnam (tóm tắt Thông tư 02/2020/TT-BCT). Chưa có chuỗi giá muối công nghiệp nhập khẩu đủ hẹp để vẽ.'});
    q4.append(f.el); p.append(q4);
    const ALL = (IN.salt_quota || []).slice().sort((a, b) => a.year - b.year);
    chart(f.host, 'xc-44', ALL.map(x => String(x.year)), [{name: 'Hạn ngạch', color: C.teal, kind: 'bar', values: ALL.map(x => x.quota_tonnes ?? null)}], {unit: 'tấn', native: 'bar'});
  },
  /* ---- P4: số FPTS 10/05/2024 (data/chloralkali/fpts.json › p4) ---- */
  p4Cost(p) {
    const cs = P4F.cost_share, vc = P4F.vn_vs_china;
    if (cs) {
      const q = panel('·', 'Chi phí sản xuất P4 nằm ở đâu?');
      const a = card('xc-56', 'Cơ cấu chi phí sản xuất phốt pho vàng', {sub: cs.unit + ' · ước tính', kind: 'document', cadence: 'event', source: `${SRC_FPTS} (tr. ${cs.page})`, info: 'FPTS tổng hợp và ước tính cho ngành P4, không phải số doanh nghiệp công bố. Khác = 100% trừ điện và quặng apatit (than cốc, đá quarzit, nhân công, khấu hao…; FPTS không tách số).'});
      q.append(a.el); p.append(q);
      // 02/12/2026 (người dùng: "để pie chart, ngoài 2 cái chi phí này thì ghi là khác"): biểu đồ tròn Điện · Quặng apatit · Khác (= 100 − hai khoản FPTS nêu).
      { const rows = cs.rows.map(r => [r[0], r[1]]), other = 100 - rows.reduce((t, r) => t + r[1], 0); if (other > 0.05) rows.push(['Khác', Math.round(other * 10) / 10]);
        const cols = [C.plum, C.gold, '#c4c9d6'];
        a.host.innerHTML = '<div class="xc-pie"><div class="xc-pie-cv"><canvas role="img" aria-label="Cơ cấu chi phí sản xuất phốt pho vàng"></canvas></div><ul class="xc-pie-lg">' + rows.map((r, i) => `<li><i style="background:${cols[i]}"></i><span>${esc(r[0])}</span><b>${nf(r[1])}%</b></li>`).join('') + '</ul></div>';
        if (window.Chart) new Chart(a.host.querySelector('canvas'), {type: 'doughnut', data: {labels: rows.map(r => r[0]), datasets: [{data: rows.map(r => r[1]), backgroundColor: cols, borderColor: '#fff', borderWidth: 2}]},
          options: {responsive: true, maintainAspectRatio: false, cutout: '58%', animation: {duration: 250}, plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678', callbacks: {label: x => `${x.label}: ${nf(x.raw)}%`}}}}}); }
    }
    if (vc) {
      const q = panel('·', 'Giá điện và thuế xuất khẩu P4: Việt Nam so với Trung Quốc');
      const c = el('div', 'card'); c.dataset.blockId = 'xc-57'; c.dataset.updateKind = 'document'; c.dataset.cadence = 'event';
      // 02/12/2026 (người dùng: "chuyển qua biểu đồ dạng cột"): hai biểu đồ cột cạnh nhau (khác đơn vị: US cent/kWh và %).
      c.innerHTML = `<div class="chart-title">Việt Nam và Trung Quốc: giá điện công nghiệp, thuế xuất khẩu P4</div>
        <div class="xc-vs2">${vc.rows.map(([m]) => `<div><div class="xc-vs-h">${esc(m)}</div><div class="xc-vs-cv"><canvas></canvas></div></div>`).join('')}</div>
        <div class="pw-src">Nguồn: ${esc(vc.source)}; ${SRC_FPTS} (tr. ${vc.page})</div>`;
      q.append(c); p.append(q);
      const endLbl = {id: 'xcColLbl', afterDatasetsDraw(ch) { const x = ch.ctx; x.save(); x.font = '700 12px Inter,Arial,sans-serif'; x.fillStyle = '#1d2333'; x.textAlign = 'center'; x.textBaseline = 'bottom';
        ch.getDatasetMeta(0).data.forEach((b, k) => x.fillText(nf(ch.data.datasets[0].data[k], ch.data.datasets[0].data[k] % 1 ? 1 : 0), b.x, b.y - 4)); x.restore(); }};
      if (window.Chart) c.querySelectorAll('.xc-vs-cv canvas').forEach((cv, k) => { const [, vn, cn] = vc.rows[k];
        new Chart(cv, {type: 'bar', data: {labels: ['Việt Nam', 'Trung Quốc'], datasets: [{data: [vn, cn], backgroundColor: [C.plum, C.slate], borderRadius: 3, maxBarThickness: 56}]}, plugins: [endLbl],
          options: {responsive: true, maintainAspectRatio: false, animation: {duration: 250}, layout: {padding: {top: 18}}, plugins: {legend: {display: false}, tooltip: {backgroundColor: '#1D2678'}},
            scales: {x: {grid: {display: false}, ticks: {color: '#334155', font: {size: 12}}}, y: {beginAtZero: true, grid: {color: '#EEF0F6'}, border: {display: false}, ticks: {color: '#64748B', callback: v => nf(v)}}}}}); });
    }
  },
  p4Cap(p) {
    const cv = P4F.capacity_vn, cw = P4F.capacity_world;
    if (cv) {
      const q = panel('·', 'Ai sản xuất P4 trong nước, công suất bao nhiêu?');
      const a = card('xc-58', 'Công suất thiết kế phốt pho vàng Việt Nam theo doanh nghiệp', {sub: cv.unit + ' · 5 doanh nghiệp, tập trung tại Lào Cai', kind: 'document', cadence: 'event', source: `DGC, ${SRC_FPTS} (tr. ${cv.page})`});
      q.append(a.el); p.append(q);
      chart(a.host, 'xc-58', cv.rows.map(r => r[0]), [{name: 'Công suất thiết kế', color: C.plum, kind: 'bar', values: cv.rows.map(r => r[1])}], {unit: 'nghìn tấn/năm', digits: 1, native: 'hbar'});
    }
    if (cw) {
      const q = panel('·', 'Công suất P4 Việt Nam so với thế giới');
      const u = P4F.china_utilization_pct;
      const a = card('xc-59', 'Công suất phốt pho vàng theo quốc gia', {sub: cw.unit + (u ? ` · hiệu suất hoạt động bình quân nhà máy Trung Quốc ~${u.value}% (FPTS tr. ${u.page})` : ''), kind: 'document', cadence: 'event', source: `${SRC_FPTS} (tr. ${cw.page})`});
      q.append(a.el); p.append(q);
      chart(a.host, 'xc-59', cw.rows.map(r => r[0]), [{name: 'Công suất', color: C.slate, kind: 'bar', values: cw.rows.map(r => r[1])}], {unit: 'nghìn tấn/năm', native: 'hbar'});
    }
  },
  p4Dgc(p) {
    const rm = P4F.dgc_revenue_mix_2023, ex = P4F.dgc_export_share, tu = P4F.tpa_p4_use;
    if (!rm && !ex) return;
    const q = panel('·', 'P4 của DGC đi đâu: bán ra, chế biến tiếp, xuất khẩu?');
    const a = rm && card('xc-60', 'Cơ cấu doanh thu DGC năm 2023', {sub: rm.unit, kind: 'document', cadence: 'annual', source: `${SRC_FPTS} (tr. ${rm.page})`, info: tu ? `P4 vừa bán ra vừa dùng nội bộ: dây chuyền TPA ${nf(tu.tpa_capacity_t)} tấn/năm dùng khoảng ${nf(tu.p4_used_t)} tấn P4 (FPTS tr. ${tu.page}).` : ''});
    // 02/12/2026: nối 2024–nay từ BCTN DGC (data/chloralkali/dgc-export-share.json); số FPTS 2019–2023 là số BCTN DGC làm tròn 1%, cùng định nghĩa.
    const exAdd = (D.dgc_export?.rows || []).filter(r => fin(r.value) && !(ex?.rows || []).some(x => +x[0] === r.year));
    const exRows = ex ? [...ex.rows, ...exAdd.map(r => [r.year, r.value])] : [];
    const exSrc = ex && `${SRC_FPTS} (tr. ${ex.page}) cho ${ex.rows[0][0]}–${ex.rows.at(-1)[0]}` + (exAdd.length ? `; DGC, báo cáo thường niên ${exAdd.map(r => r.year).join(', ')} (mục cơ cấu doanh thu trong nước và xuất khẩu)` : '');
    const b = ex && card('xc-61', 'Tỷ trọng xuất khẩu trong doanh thu DGC', {sub: ex.unit, kind: 'document', cadence: 'annual', source: exSrc, info: exAdd.length ? 'Doanh thu xuất khẩu (quy VND) ÷ doanh thu hợp nhất theo cách DGC công bố trong báo cáo thường niên. Số FPTS các năm trước là số DGC công bố làm tròn đến 1%; các năm sau giữ số lẻ DGC công bố.' : ''});
    [a, b].filter(Boolean).forEach(c => q.append(c.el)); p.append(q);
    if (a) chart(a.host, 'xc-60', rm.rows.map(r => r[0]), [{name: 'Tỷ trọng doanh thu', color: C.plum, kind: 'bar', values: rm.rows.map(r => r[1])}], {unit: '%', native: 'hbar'});
    if (b) chart(b.host, 'xc-61', exRows.map(r => String(r[0])), [{name: 'Xuất khẩu', color: C.plum, kind: 'bar', values: exRows.map(r => r[1])}, {name: 'Nội địa', color: '#d9b3c6', kind: 'bar', values: exRows.map(r => +(100 - r[1]).toFixed(1))}], {unit: '%', native: 'stack', stackable: true});
  }
};
// 02/12/2026: màu theo doanh nghiệp (spec: DGC teal, HVT navy, CSV vàng cam) + nhãn giá trị cuối thanh ngang / trên cột năm có số gần nhất.
const CO_COL = {DGC: '#1f8a8e', HVT: '#1D2678', CSV: '#c98a00'};
const END_LBL = {id: 'xcEnd', afterDatasetsDraw(ch) { if (!ch.options.plugins.xcEnd?.show) return; const x = ch.ctx; x.save(); x.font = '700 11.5px Inter,Arial,sans-serif'; x.fillStyle = '#1d2333'; x.textBaseline = 'middle';
  ch.data.datasets.forEach((d, k) => ch.getDatasetMeta(k).data.forEach((b, i) => { if (d.data[i] != null) x.fillText(nf(d.data[i]), b.x + 6, b.y); })); x.restore(); }};
const LAST_LBL = {id: 'xcLast', afterDatasetsDraw(ch) { if (!ch.options.plugins.xcLast?.show) return; const x = ch.ctx; x.save(); x.font = '700 10.5px Inter,Arial,sans-serif'; x.fillStyle = '#1d2333'; x.textAlign = 'center'; x.textBaseline = 'bottom';
  ch.data.datasets.forEach((d, k) => { if (!ch.isDatasetVisible(k) || d.noLast) return; let i = d.data.length - 1; while (i >= 0 && d.data[i] == null) i--; const b = ch.getDatasetMeta(k).data[i]; if (b) x.fillText(nf(d.data[i]), b.x, b.y - 3); }); x.restore(); }};
const P4F = FP.p4 || {};
// Phân loại nhà máy theo nguồn: "(dự kiến)" = dự án chưa vận hành; captive = chủ yếu dùng nội bộ; merchant = bán ra thị trường.
const plantClass = x => { const c = x.classification || ''; return /dự kiến/.test(c) ? 'project' : /^captive/.test(c) ? 'captive' : /^merchant/.test(c) ? 'merchant' : 'unknown'; };
const hvtNaoh = () => (PL.production || []).filter(x => x.company === 'HVT' && x.metric === 'Sản lượng sản xuất' && x.product === 'Xút (tổng số)' && /^\d{4}$/.test(x.year_or_period)).sort((a, b) => a.year_or_period.localeCompare(b.year_or_period));
// Số dư/giải ngân theo kỳ: bỏ kỳ chưa có số; ngày lấy 10 ký tự đầu (nguồn có ghi chú sau ngày).
const nsXdcb = () => (PL.nghison_xdcb || []).filter(x => fin(x.value)).map(x => ({...x, as_of: String(x.as_of).slice(0, 10)}));
// Chuỗi giá theo quý: quý cũ lấy từ chuỗi quý của nguồn; từ khi có chuỗi tháng lấy giá cuối tháng 3, 6, 9, 12 (quý đang chạy lấy ngày mới nhất).
const quarterSeries = X => { const M = X.monthly || [], qOf = d => `Q${Math.ceil(+d.slice(5, 7) / 3)}/${d.slice(0, 4)}`, QS = new Map();
  (X.quarterly || []).filter(r => r.date.slice(0, 7) < M[0].date.slice(0, 7)).forEach(r => QS.set(qOf(r.date), r));
  M.forEach((r, i) => { if (+r.date.slice(5, 7) % 3 === 0 || i === M.length - 1) QS.set(qOf(r.date), r); }); return QS; };
const qSort = k => k.slice(3) + k[1];
const p4rec = (kind, y) => (T[kind] || {})[`${y}|280470`] || null;
const p4yrs = kind => [...new Set(Object.keys(T[kind] || {}).map(k => k.split('|')[0]))].filter(y => p4rec(kind, y)?.t).sort();

/* Ba tab theo sản phẩm; mỗi tab: hàng KPI → thanh luồng → Đầu vào / Sản xuất / Đầu ra (khâu trống tự bỏ). */
const PIC = {
  // 14/12/2026: 01 Toàn ngành chỉ dẫn tới chart gốc ở các sub-tab theo sản phẩm (không dời, không nhân bản, không có số mới).
  all() {
    const p = $('#xc-pp-all'), G = [
      ['02', 'p4', 'P4 – Phospho', [['xc-59', 'Công suất phốt pho vàng theo quốc gia', 'Công suất P4 trong nước so với thế giới'], ['xc-52', 'Giá P4 giao ngay Trung Quốc theo tuần', 'Giá P4 tham chiếu'], ['xc-53', 'Xuất khẩu P4 (HS 280470) của Việt Nam theo thị trường', 'Xuất khẩu P4 theo thị trường']]],
      ['03', 'xut', 'Xút (NaOH)', [['xc-21', 'Công suất thiết kế xút theo nhà máy', 'Công suất xút theo nhà máy'], ['xc-15', 'Giá xút (NaOH) giao ngay Trung Quốc, cuối mỗi quý', 'Giá xút tham chiếu'], ['xc-11', 'Lượng nhập khẩu theo thị trường cung ứng', 'Nhập khẩu xút theo thị trường']]],
      ['04', 'clo', 'Clo & sản phẩm gốc clo', [['xc-33', 'Công suất thiết kế sản phẩm gốc Clo – Nghi Sơn', 'Công suất thiết kế theo sản phẩm'], ['xc-34', 'Sản lượng sản xuất thực tế theo sản phẩm', 'Sản lượng sản xuất thực tế của HVT']]]];
    G.forEach(([n, sub, name, items]) => { const h = el('div', 'pp-stage', `<span>${n}</span><h3>${esc(name)}</h3>`); h.id = `mt2-pp-all-${sub}`; p.append(h); items.forEach(([b, t, d]) => xlink(p, sub, `${n} ${name}`, t, d, b)); });
  },
  policy() { window.XcPolicy?.open(null); },  // 03/12/2026: tab Chính sách do app/xc-policy.js dựng
  p4() {
    const p = $('#xc-pp-p4'), M = D.p4?.monthly || [], lastM = M.at(-1);
    if (window.XcChains) XcChains.build('p4', p);  // 02/12/2026: sơ đồ chuỗi giá trị sản xuất đầu tab
    // cùng kỳ = điểm gần ngày (ngày mới nhất − 1 năm) nhất, không ghép theo tháng (điểm đầu tháng/cuối tháng lệch gần 1 tháng)
    const yTs = lastM && new Date(`${+lastM.date.slice(0, 4) - 1}${lastM.date.slice(4, 10)}`).getTime();
    const yAgo = lastM && M.filter(r => r !== lastM).reduce((best, r) => { const d = Math.abs(new Date(r.date.slice(0, 10)).getTime() - yTs); return !best || d < best.d ? {r, d} : best; }, null);
    const yAgoR = yAgo && yAgo.d <= 20 * 864e5 ? yAgo.r : null;
    const my = p4yrs('p4_mirror_annual'), m1 = p4rec('p4_mirror_annual', my.at(-1)), cv = P4F.capacity_vn?.rows || [], cs = P4F.cost_share?.rows || [];
    const tot = cv.reduce((s, r) => s + r[1], 0), dgc = cv.find(r => r[0] === 'DGC');
    p.append(kpiRow([
      cs.length ? kpi('Điện trong chi phí sản xuất P4', nf(cs[0][1]), '%', `quặng apatit ${nf(cs[1]?.[1])}%`, 'ước tính FPTS 2024', null) : null,
      tot ? kpi('Công suất P4 trong nước', nf(tot, 1), 'nghìn tấn/năm', dgc ? `DGC ${nf(dgc[1], 1)} nghìn tấn (${nf(dgc[1] / tot * 100)}%)` : '', '5 doanh nghiệp · FPTS 2024', null) : null,
      lastM ? kpi('Giá P4 Trung Quốc · ' + dL(lastM.date), nf(lastM.value), 'CNY/tấn', yAgoR ? `${sg((lastM.value / yAgoR.value - 1) * 100)}% so cùng kỳ (${dL(yAgoR.date)})` : '', 'giao ngay, Sunsirs', M.map(r => r.value), C.plum) : null,
      m1 ? kpi(`Xuất khẩu P4 ${my.at(-1)} · số liệu đối tác`, nf(m1.t / 1000, 1), 'nghìn tấn', `đơn giá ${nf(m1.price)} USD/tấn (CIF)`, 'nước nhập khẩu báo cáo', my.map(y => p4rec('p4_mirror_annual', y).t), C.navy) : null].filter(Boolean)));
    flow(p, 'p4', [['in', 'Đầu vào', 'Điện, quặng apatit'], ['make', 'Sản xuất', 'Lò điện, công suất'], ['out', 'Đầu ra', 'Giá P4, xuất khẩu, chế biến tiếp']]);
    stage(p, 'p4', 'in', 'Đầu vào', 'Điện, quặng apatit'); Q.p4Cost(p); Q.tariff(p, true);
    stage(p, 'p4', 'make', 'Sản xuất', 'Lò điện, công suất'); Q.p4Cap(p); Q.nsPhos(p);
    stage(p, 'p4', 'out', 'Đầu ra', 'Giá P4, xuất khẩu, chế biến tiếp'); Q.p4Market(p); Q.p4Export(p); Q.p4Dgc(p);
    dropEmptyStages(p); finish(p, 2);
  },
  xut() {
    const p = $('#xc-pp-xut'), ya = years('vn_annual'), y = ya.at(-1), s = rec('vn_annual', y, 'solid'), s0 = rec('vn_annual', String(y - 1), 'solid');
    if (window.XcChains) XcChains.build('xut', p);  // 02/12/2026: sơ đồ chuỗi giá trị sản xuất đầu tab
    const op = (PL.plants || []).filter(x => fin(x.capacity_naoh_tpy) && !['project', 'unknown'].includes(plantClass(x))), sum = op.reduce((a, x) => a + x.capacity_naoh_tpy, 0);
    const TA = IN.tariffs || [], tar = TA.at(-1);
    p.append(kpiRow([
      tar ? kpi('Giá điện bán lẻ bình quân', nf(tar.avg_price, 0), 'đ/kWh', `${sg(tar.avg_change_pct)}% · từ ${dL(tar.effective)}`, esc(tar.decision), TA.map(t => t.avg_price), C.grey) : null,
      op.length ? kpi('Công suất xút đang vận hành', nf(sum / 1000), 'nghìn tấn NaOH/năm', `${op.length} cơ sở có số công suất`, 'cơ sở nồng độ khác nhau theo nguồn; không gồm dự án', null) : null,
      FP.demand?.value ? kpi('Nhu cầu xút (ước tính FPTS)', nf(FP.demand.value), 'nghìn tấn/năm', FP.demand.label || '', 'không phải tiêu thụ biểu kiến', null) : null,
      s ? kpi(`Nhập khẩu xút rắn ${y}`, nf(s.t / 1000, 1), 'nghìn tấn', s0?.t ? `${sg((s.t / s0.t - 1) * 100)}% so năm trước · ${nf(s.price)} USD/tấn` : '', 'Việt Nam báo cáo, UN Comtrade', ya.map(x => rec('vn_annual', x, 'solid')?.t), C.blue) : null].filter(Boolean)));
    flow(p, 'xut', [['in', 'Đầu vào', 'Điện, muối'], ['make', 'Sản xuất', 'Nhà máy, sản lượng, Nghi Sơn'], ['out', 'Đầu ra', 'Giá xút, nhập khẩu cạnh tranh']]);
    stage(p, 'xut', 'in', 'Đầu vào', 'Điện, muối'); Q.tariff(p); Q.powerIntl(p); Q.salt(p);
    stage(p, 'xut', 'make', 'Sản xuất', 'Nhà máy, sản lượng, Nghi Sơn'); Q.capacity(p); Q.hvtNaoh(p); Q.nghison(p);
    stage(p, 'xut', 'out', 'Đầu ra', 'Giá xút, nhập khẩu cạnh tranh'); Q.naohPrice(p); Q.imports(p);
    dropEmptyStages(p); finish(p, 3);
  },
  clo() {
    const p = $('#xc-pp-clo'), tl = (PL.nghison_timeline || []).filter(e => e.date_published && e.planned_date);
    if (window.XcChains) XcChains.build('clo', p);  // 02/12/2026: sơ đồ chuỗi giá trị sản xuất đầu tab
    const lastE = tl.sort((a, b) => String(a.date_published).localeCompare(String(b.date_published))).at(-1);
    const prod = (PL.production || []).filter(x => x.company === 'HVT' && x.metric === 'Sản lượng sản xuất' && !/Xút/.test(x.product) && /^\d{4}$/.test(x.year_or_period));
    const ly = prod.map(x => x.year_or_period).sort().at(-1);
    p.append(kpiRow([
      kpi('Nghi Sơn: tổng công suất thiết kế', nf((((PL.nghison_products?.latest || []).find(r => /^Tổng công suất/.test(r.product)) || {}).capacity_tpy || 151000) / 1000), 'nghìn tấn/năm', 'xút + 8 nhóm sản phẩm gốc clo, phốt pho', 'chưa gồm phụ phẩm HCl 75 nghìn tấn', null),
      lastE ? kpi('Mốc vận hành theo công bố gần nhất', esc(lastE.planned_date), '', `công bố ${dL(String(lastE.date_published))}`, 'mốc dự kiến', null) : null,
      ly ? kpi(`HVT: sản phẩm gốc clo ${ly}`, String(new Set(prod.filter(x => x.year_or_period === ly).map(x => x.product)).size), 'sản phẩm', 'có số sản lượng công bố', 'BCTN HVT', null) : null].filter(Boolean)));
    flow(p, 'clo', [['in', 'Đầu vào', 'Điện phân muối'], ['make', 'Sản xuất', 'Sản phẩm gốc clo'], ['out', 'Đầu ra', 'Sản lượng sản xuất thực tế']]);
    stage(p, 'clo', 'in', 'Đầu vào', 'Điện phân muối');
    stage(p, 'clo', 'make', 'Sản xuất', 'Sản phẩm gốc clo'); Q.nsProducts(p);
    stage(p, 'clo', 'out', 'Đầu ra', 'Sản lượng sản xuất thực tế'); Q.cloOutput(p);
    dropEmptyStages(p); finish(p, 4);
  }
};
const SUB_ALIAS = {'chinh-sach': 'policy', import: 'xut', capacity: 'xut', cost: 'xut', nghison: 'clo'};
// Thanh luồng và tiêu đề khâu (cùng .pp-flow/.pp-stage của Điện), 28/11/2026.
function flow(p, key, steps) {
  const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Các khâu trong sub-tab');
  bar.innerHTML = steps.map(([id, k, t], i) => `${i ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<a href="#mt2-pp-${key}-${id}" class="pp-flow-s" data-pp-stage="mt2-pp-${key}-${id}"><small>${k}</small><b>${esc(t)}</b></a>`).join('');
  bar.addEventListener('click', e => { const x = e.target.closest('[data-pp-stage]'); if (x) { e.preventDefault(); document.getElementById(x.dataset.ppStage)?.scrollIntoView({behavior: 'smooth', block: 'start'}); } });
  p.append(bar);
}
function stage(p, key, id, k, t) { const h = el('div', 'pp-stage', `<span>${k}</span><h3>${esc(t)}</h3>`); h.id = `mt2-pp-${key}-${id}`; p.append(h); }
// Khâu không có câu hỏi hay thẻ dẫn (dữ liệu chưa có) thì bỏ tiêu đề khâu và nút trên thanh luồng.
function dropEmptyStages(p) {
  p.querySelectorAll(':scope>.pp-stage').forEach(h => { const n = h.nextElementSibling; if (!n || n.classList.contains('pp-stage')) { p.querySelector(`.pp-flow [data-pp-stage="${h.id}"]`)?.remove(); h.remove(); } });
  p.querySelectorAll('.pp-flow').forEach(f => { f.querySelectorAll('.pp-flow-ar').forEach(ar => { if (!ar.nextElementSibling || ar.nextElementSibling.classList.contains('pp-flow-ar')) ar.remove(); }); const x = f.firstElementChild; if (x?.classList.contains('pp-flow-ar')) x.remove(); });
}
function renum(p, n) { p.querySelectorAll(':scope>.pp-panel .pp-num').forEach((x, i) => { x.textContent = `${n}.${i + 1}`; }); }
// Chuẩn §42: mỗi câu hỏi có chart chính .pp-main (thẻ đầu), chart phụ .pp-sup1, phần còn lại .pp-more; điều khiển đặt trước thẻ đầu giữ nguyên chỗ.
function mainify(root) {
  root.querySelectorAll('.pp-panel').forEach(q => {
    const hasMain = !!q.querySelector(':scope > .pp-main'), cards = [], after = []; let seen = hasMain;
    [...q.children].filter(n => !n.matches('header.pp-ph, .pp-main, .pp-sup1, .pp-more')).forEach(n => {
      if (n.matches('.card')) { cards.push(n); seen = true; }
      else if (n.matches('.grid') && n.querySelector(':scope > .card')) { cards.push(...n.children); n.remove(); seen = true; }
      else if (seen) after.push(n);
    });
    if (!cards.length) return;
    const out = [], rest = hasMain ? cards : cards.slice(1);
    if (!hasMain) { const m = el('div', 'pp-main'); m.append(cards[0]); out.push(m); }
    if (rest.length === 1) { const w = el('div', 'pp-sup1'); w.append(rest[0]); out.push(w); }
    else if (rest.length === 2) { const w = el('div', 'grid two g2 pp-sup pp-more'); w.append(...rest); out.push(w); }
    else if (rest.length > 2) { const w = el('div', 'pp-sup1'); w.append(rest[0]); const g = el('div', 'grid two g2 pp-sup pp-more'); g.append(...rest.slice(1)); out.push(w, g); }
    q.append(...out, ...after);
  });
}
// Thẻ dẫn sang chart ở sub-tab khác (dời, không nhân bản): bấm thì mở sub-tab và cuộn tới thẻ.
function xlink(p, sub, where, title, desc, block) {
  const a = el('a', 'th-link', `<small>Xem chart ở ${esc(where)}</small><b>${esc(title)} →</b><span>${esc(desc)}</span>`);
  a.href = `?sub=${sub}#mt2`; a.dataset.goSub = sub; if (block) a.dataset.goBlock = block; p.append(a);
}
function finish(p, n) { mainify(p); renum(p, n); }
const BUILT = new Set();
function showPic(key, write = true) {
  key = SUB_ALIAS[key] || key; if (!PIC[key]) key = 'p4';
  $$('#pane-mt2 .pp-pane').forEach(p => { p.hidden = p.dataset.sub !== key; });
  $$('#pane-mt2 .pp-tab').forEach(b => { const on = b.dataset.sub === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  if (!BUILT.has(key)) { BUILT.add(key); try { PIC[key](); } catch (e) { console.error(e); } }
  if (write) { const u = new URL(location.href); u.searchParams.set('sub', key); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
function showOv(key) {
  $$('#pane-mt1 .ov-pane').forEach(p => { p.hidden = p.dataset.ov !== key; });
  $$('#pane-mt1 .ov-tab').forEach(b => { const on = b.dataset.ov === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
// Tài chính ngành › 01 Tài chính ngành · 02 Doanh nghiệp niêm yết (03 Định giá do app/peer-valuation.js tự thêm, khóa valuation).
const FIN_SUBS = ['sector', 'listed'];
let LISTED_DONE = false;
function showFin(key, write = true) {
  if (!FIN_SUBS.includes(key)) key = 'sector';
  const sec = $('#pane-mt14 .pp-nav')?.parentElement; if (!sec) return;
  sec.querySelectorAll(':scope > .pp-pane').forEach(p => { p.hidden = p.dataset.fin !== key; if (!p.dataset.fin) p.style.display = 'none'; });
  sec.querySelectorAll('.pp-nav .pp-tab').forEach(b => { const on = b.dataset.fin === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
  if (key === 'sector' && window.XcFinance && !$('#xc-fin-root').childElementCount) { XcFinance.build($('#xc-fin-root')); mainify($('#xc-fin-root')); }
  if (key === 'listed' && !LISTED_DONE) { LISTED_DONE = true; const pane = $('#xc-fin-listed'); if (pane && window.ListedCompare && F) ListedCompare.mount(F, {prefix: 'xc-fin-dn', src: SRC.vnd}).forEach(q => pane.append(q)); if (pane) { mainify(pane); renum(pane, 2); } }
  if (write) { const u = new URL(location.href); u.searchParams.set('sub', key); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
// Link cũ: #mt3 (Tài chính ngành trước 28/11/2026) → #mt14.
const TAB_ALIAS = {mt3: 'mt14'};
function showTab(key) {
  key = TAB_ALIAS[key] || key;
  if (!$(`.majorpane[data-tab="${key}"]`)) key = 'mt1';
  $$('.majorpane').forEach(p => p.classList.toggle('active', p.dataset.tab === key));
  $$('.majortabbtn').forEach(b => { const on = b.dataset.tab === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
  if (location.hash !== '#' + key) history.replaceState(null, '', location.pathname + location.search + '#' + key);
  if (key === 'mt14') { const cur = $('#pane-mt14 .pp-nav .pp-tab[aria-selected="true"]')?.dataset.fin; if (cur) showFin(cur, false); }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
}
function asof() {
  const pl = () => { const d = (PL.plants || []).map(x => String(x.as_of || '').slice(0, 10)).filter(Boolean).sort().at(-1) || ''; return d.length === 10 ? dL(d) : d.length === 7 ? ymL(d.replace('-', '')) : d; };
  const ng = () => { const d = (PL.nghison_timeline || []).map(e => String(e.date_published || '').slice(0, 10)).filter(x => x.length === 10).sort().at(-1); return d ? dL(d) : pl(); };
  const t = {trade: () => `Comtrade: Việt Nam báo cáo ${years('vn_annual').at(-1)}, đối tác ${years('mirror_annual').at(-1)}`,
    plants: () => `tài liệu doanh nghiệp ${pl()}`, nghison: () => `công bố ${ng()}`, p4: () => { const x = (D.p4?.monthly || []).at(-1); return x ? `giá P4 ${dL(x.date)} (Sunsirs)` : ''; },
    power: () => { const x = (IN.tariffs || []).at(-1); return x ? `biểu giá điện hiệu lực ${dL(x.effective)}` : ''; },
    fin: () => F ? `BCTC đến ${qL(F.periods.at(-1))} · tải ${dL(F.captured)}` : '',
    listed: () => { const v = window.COMPANY_VALUATION?.companies?.DGC?.date; return `BCTC ${F ? qL(F.periods.at(-1)) : ''}${v ? ' · P/E phiên ' + dL(v) : ''}`; }};
  $$('[data-asof]').forEach(n => { try { n.textContent = 'Dữ liệu mới nhất: ' + t[n.dataset.asof](); } catch (e) { n.textContent = ''; } });
}
function init() {
  brief(); overview(); listed(); asof();
  $$('#pane-mt1 .ov-tab').forEach(b => b.addEventListener('click', () => showOv(b.dataset.ov)));
  $$('#pane-mt2 .pp-tab').forEach(b => b.addEventListener('click', () => showPic(b.dataset.sub)));
  $$('#pane-mt14 .pp-tab[data-fin]').forEach(b => b.addEventListener('click', () => showFin(b.dataset.fin)));
  $$('.majortabbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  addEventListener('hashchange', () => showTab(location.hash.slice(1)));
  // Thẻ dẫn sang sub-tab khác của Bức tranh ngành.
  document.addEventListener('click', e => {
    const a = e.target.closest('a.th-link[data-go-sub]'); if (!a) return;
    e.preventDefault(); showTab('mt2'); showPic(a.dataset.goSub);
    const t = a.dataset.goBlock && $(`#pane-mt2 [data-block-id="${a.dataset.goBlock}"]`);
    setTimeout(() => (t || $('#pane-mt2 .pp-nav'))?.scrollIntoView({behavior: 'smooth', block: 'start'}), 60);
  });
  showOv('map');
  const sub = new URLSearchParams(location.search).get('sub') || '', hash = TAB_ALIAS[location.hash.slice(1)] || location.hash.slice(1);
  const finSub = ['sector', 'listed', 'valuation'].includes(sub);
  showPic(finSub ? 'p4' : sub || 'p4', !finSub);
  if (finSub && sub !== 'valuation') showFin(sub);
  // 03 Định giá (app/peer-valuation.js): gắn ngay khi dựng trang thay vì chờ sự kiện load; chart dựng lúc sub-tab ẩn nên vẽ lại kích thước khi mở sub-tab.
  try { window.PeerValuation?.auto?.(); } catch (e) { console.error(e); }
  $('#pane-mt14 .pp-nav')?.addEventListener('click', e => { if (e.target.closest('[data-sub="valuation"]')) setTimeout(() => $$('#of-mt14-valuation canvas').forEach(c => window.Chart?.getChart?.(c)?.resize()), 80); });
  showTab(finSub && !hash ? 'mt14' : hash || 'mt1');
}
if (window.SectorBoot) SectorBoot.add(10, init); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
