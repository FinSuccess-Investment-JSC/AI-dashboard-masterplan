/* BĐS KCN › Bức tranh ngành › 05 Doanh nghiệp & Quỹ đất — Industrial Park Company Explorer (09/12/2026).
   Dữ liệu: window.KCN_EXPLORER (data/kcn-explorer.js, scripts/build_kcn_explorer.py từ data/kcn/explorer/*.json). Không có số cứng trong file này.
   Luồng: chọn mã → KPI quỹ đất → bản đồ dự án ↔ cơ cấu đã thuê/còn lại ↔ bảng dự án (cross-highlight) → pipeline & pháp lý → số vận hành theo quý
   → tài chính (snapshot quý/YTD/TTM, chart quý từ 2020) → định giá → chỉ số riêng của doanh nghiệp.
   Quy tắc: số thiếu hiện "—" (không 0); tổng của mã chỉ cộng dự án sở hữu trực tiếp/qua công ty con, liên doanh–liên kết tách riêng;
   lấp đầy = đã thuê ÷ thương phẩm; tọa độ chưa xác minh vẽ viền đứt, thiếu tọa độ thì không đặt pin.
   URL: ?kcn=landbank&tk=KBC&kxa=adj#mt2 */
(() => {
  'use strict';
  const X = window.KCN_EXPLORER;
  if (document.body.dataset.sector !== 'industrial') return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const pf = (v, d = 1) => fin(v) ? nf(v * 100, d) + '%' : '—';
  const xf = (v, d = 1) => fin(v) ? nf(v, d) + 'x' : '—';
  const NA = '<span class="kx-na" title="Chưa tìm được số công bố">—</span>';
  const C = {navy: '#1D2678', blue: '#2938A8', teal: '#59C5C8', purple: '#861C52', yellow: '#FFD45D', grey: '#9AA3B2', red: '#B42318', ink: '#303540', muted: '#596272'};
  const STACK = ['#1D2678', '#2938A8', '#4354B7', '#6171C5', '#8997D6', '#B3BDE8', '#D9DEF4'];
  const LEAF = {js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', jsI: 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==',
    css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', cssI: 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw=='};
  const GEO_SRC = '../data/kcn-parks-geo.js';
  const STATUS = {full: ['Đã lấp đầy', C.navy], leasing: ['Còn đất cho thuê', C.teal], construction: ['Đang xây dựng hạ tầng', C.purple], legal_pending: ['Chờ pháp lý', '#C98A00'], proposed: ['Đề xuất / nghiên cứu', C.grey]};
  const CAT = {existing: 'KCN hiện hữu', approved_dev: 'Đã phê duyệt, đang phát triển', proposed: 'Đề xuất / nghiên cứu', jv: 'Liên doanh, liên kết'};
  const REL = {direct: 'Trực tiếp', subsidiary: 'Công ty con', jv: 'Liên doanh', associate: 'Liên kết', manage: 'Quản lý', rubber_land_contributor: 'Góp đất cao su'};
  const REG = {N: 'Miền Bắc', C: 'Miền Trung', S: 'Miền Nam'};
  const MILE = [['master_plan', 'Quy hoạch'], ['policy_approval', 'Chủ trương'], ['investment_cert', 'GCN đầu tư'], ['land_allocation', 'Giao/thuê đất'], ['site_clearance', 'GPMB'], ['infrastructure', 'Hạ tầng'], ['leasing_start', 'Cho thuê'], ['expected_operation', 'Khai thác']];
  const DT = {actual: 'Thực tế', calculated: 'Tính toán', estimate: 'Ước tính', forecast: 'Dự phóng/kế hoạch'};
  const BASIS = {signed: 'Đã ký HĐ', mou: 'MOU', handed_over: 'Đã bàn giao', recognised: 'Đã ghi nhận DT', unclear: 'Chưa rõ cơ sở'};
  const OPS = [['new_lease_ha', 'Diện tích ký mới', 'ha'], ['handover_ha', 'Diện tích bàn giao', 'ha'], ['backlog_ha', 'Backlog chưa bàn giao', 'ha'], ['rent_usd_m2', 'Giá thuê', 'USD/m²/kỳ hạn'],
    ['kcn_cash_collected_bn', 'Dòng tiền thu từ KCN', 'tỷ đồng'], ['occupancy', 'Tỷ lệ lấp đầy', '%'], ['remaining_ha', 'Đất thương phẩm còn lại', 'ha']];
  const SEG = {land: 'Cho thuê đất KCN', factory: 'Nhà xưởng, kho', util: 'Điện, nước, dịch vụ', re: 'BĐS dân cư', construction: 'Xây lắp', energy: 'Năng lượng', materials: 'Vật liệu xây dựng', rubber: 'Cao su', compensation: 'Đền bù đất', toll: 'BOT', other: 'Khác'};
  const CUSTOM = {BCM: 'VSIP và lãi liên kết', SIP: 'Điện, nước và dòng tiền KCN', IDC: 'Năng lượng', VGC: 'Vật liệu xây dựng', SZC: 'Giải phóng mặt bằng', GVR: 'Đền bù đất cao su', PHR: 'Đền bù đất cao su', DPR: 'Đền bù đất cao su', LHG: 'Nhà xưởng', SZL: 'Nhà xưởng'};

  const st = {tk: null, op: null, adj: false, region: 'all', status: 'all', q: '', sort: 'commercial_ha', dir: -1, open: new Set(), hi: null};
  let root = null, lmap = null, lay = {}, charts = [];
  const srcOf = id => (X && X.sources && X.sources[id]) || null;
  const srcA = (id, label) => { const s = srcOf(id); return s && s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(label || s.title || id)}</a>` : esc(label || (s && s.title) || id || ''); };
  const pk = p => { const s = String(p || ''); let m; if ((m = /^(\d{4})Q([1-4])$/.exec(s))) return +m[1] * 10 + +m[2] * 2; if ((m = /^(\d{4})-(\d{2})/.exec(s))) return +m[1] * 10 + Math.ceil(+m[2] / 3) * 2;
    if ((m = /^(?:9M|9T)\/?(\d{4})$/.exec(s))) return +m[1] * 10 + 6; if ((m = /^(?:H1|6M|6T)\/?(\d{4})$/.exec(s))) return +m[1] * 10 + 4; if ((m = /^H2\/?(\d{4})$/.exec(s))) return +m[1] * 10 + 7; if ((m = /^(?:FY)?\/?(\d{4})$/.exec(s))) return +m[1] * 10 + 8; return 0; };
  const PL = p => { const s = String(p || ''); let m; if ((m = /^(\d{4})Q([1-4])$/.exec(s))) return `Q${m[2]}/${m[1]}`; if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) return `${m[3]}/${m[2]}/${m[1]}`;
    if ((m = /^9M\/?(\d{4})$/.exec(s))) return `9T/${m[1]}`; if ((m = /^FY\/?(\d{4})$/.exec(s))) return `Năm ${m[1]}`; return s; };

  // Kỳ của bản tổng hợp: chỉ tiêu lấy từ nhiều kỳ thì ghi khoảng kỳ (ví dụ Năm 2025 – 04/2026).
  const periodTxt = s => { const ps = [...new Set(Object.values(s._periods || {}))].sort((a, b) => pk(a) - pk(b)); return ps.length > 1 ? PL(ps[0]) + ' – ' + PL(ps[ps.length - 1]) : PL(s.period); };
  /* ---------- URL ---------- */
  const FO = {
    tip: filter => ({backgroundColor: '#1D2678', padding: 10, cornerRadius: 8, filter: filter || (t => fin(t.raw))}),
    leg: () => ({position: 'bottom', labels: {boxWidth: 10, boxHeight: 10, color: '#475069', font: {size: 12}}}),
    tick: () => ({color: '#475069', font: {size: 12}}),
    y: (extra = {}) => ({beginAtZero: true, grid: {color: '#EEF0F6'}, border: {display: false}, ...extra}),
    x: (extra = {}) => ({grid: {display: false}, border: {color: '#D6DDE8'}, ...extra})
  };
  function readUrl() { const u = new URLSearchParams(location.search); const t = (u.get('tk') || '').toUpperCase(); st.tk = X.companies.some(c => c.ticker === t) ? t : defTicker(); st.adj = u.get('kxa') === 'adj'; }
  function writeUrl() { if (location.hash !== '#mt2') return; const u = new URLSearchParams(location.search); u.set('kcn', 'landbank'); u.set('tk', st.tk); if (st.adj) u.set('kxa', 'adj'); else u.delete('kxa');
    const url = '?' + u.toString() + '#mt2'; if (url !== location.search + location.hash) history.replaceState(history.state, '', url); }
  const defTicker = () => (X.universe.find(t => (X.summary[t] || {}).has_landbank) || X.universe[0]);

  /* ---------- Dữ liệu theo mã ---------- */
  function own(p) { return p.owners.find(o => o.ticker === st.tk) || null; }
  function rows() {
    return X.projects.filter(p => own(p)).map(p => {
      const o = own(p), s = p.latest || p.snaps[0] || {}, w = st.adj ? (fin(o.interest_pct) ? o.interest_pct / 100 : null) : 1;
      const a = k => (fin(s[k]) && w != null ? s[k] * w : null);
      const comm = a('commercial_ha'), leased = a('leased_ha');
      const occ = fin(s.occupancy) ? s.occupancy : fin(s.commercial_ha) && fin(s.leased_ha) && s.commercial_ha > 0 ? s.leased_ha / s.commercial_ha : null;
      const exp = (p.miles.find(m => m.milestone === 'expected_operation') || p.miles.find(m => fin(m.expected_year)) || {});
      return {p, o, s, jv: ['jv', 'associate'].includes(o.relation), gross: a('gross_ha'), comm, leased, rem: a('remaining_ha'), clean: a('clean_land_ha'), backlog: a('backlog_ha'), occ,
        occCalc: !fin(s.occupancy) && fin(occ), expYear: exp.expected_year || (/^\d{4}/.test(exp.date || '') && exp.status !== 'done' ? +String(exp.date).slice(0, 4) : null)};
    });
  }
  const sum = (list, k) => { const v = list.map(r => r[k]).filter(fin); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const filtered = list => list.filter(r => (st.region === 'all' || r.p.region === st.region) && (st.status === 'all' || r.p.status === st.status) &&
    (!st.q || [r.p.name, r.p.province, r.p.province_old, r.o.entity].join(' ').toLowerCase().includes(st.q.toLowerCase())));

  /* ---------- Khung ---------- */
  function build(box) {
    if (!X) { box.append(el('p', 'kc-gap', 'Chưa có dữ liệu Company Explorer (data/kcn-explorer.js).')); return; }
    root = box; box.setAttribute('data-no-fold', ''); readUrl(); render();
    box.addEventListener('click', onClick); box.addEventListener('input', onInput); box.addEventListener('change', onChange);
  }
  function render() {
    charts.forEach(c => c.destroy()); charts = []; if (lmap) { lmap.remove(); lmap = null; }
    const list = rows(), co = X.companies.find(c => c.ticker === st.tk) || {ticker: st.tk};
    root.replaceChildren();
    root.append(selector(), header(co), kpis(list));
    root.append(sec('5.1', 'Quỹ đất chia theo nhóm dự án ra sao?', 'Hiện hữu, đã phê duyệt đang phát triển, đề xuất và liên doanh – liên kết tách riêng; không cộng chéo.'), catBreak(list));
    root.append(sec('5.2', 'Dự án nằm ở đâu và còn bao nhiêu đất để cho thuê?', 'Bấm bong bóng, thanh hoặc dòng bảng để đánh dấu cùng một dự án.'));
    const g = el('div', 'kx-split'); g.append(mapCard(list), barCard(list)); root.append(g);
    root.append(sec('5.3', 'Bảng dự án: quy mô, lấp đầy và pháp lý từng KCN'), tableCard(list));
    root.append(sec('5.4', 'Đất mới sẽ vào khai thác khi nào?', 'Năm khai thác dự kiến theo công bố của doanh nghiệp/cơ quan quản lý.'), pipelineBlock(list));
    root.append(sec('5.5', 'Ký mới, bàn giao và lấp đầy đang đi thế nào?', 'Chỉ số thực tế công bố; số lũy kế (9T, 6T, năm) ghi đúng kỳ, không chia đều cho quý, không nội suy.'), opsBlock());
    root.append(sec('5.6', 'Kết quả kinh doanh, dòng tiền và định giá', 'BCTC ' + (co.report === 'separate' ? 'riêng' : 'hợp nhất') + ' theo quý từ 2020; TTM = 4 quý gần nhất.'), finBlock(co));
    writeUrl();
    setTimeout(() => { drawMap(list); if (window.FinShareImage) window.FinShareImage.scan(root); }, 0);
  }
  const sec = (n, t, sub) => el('div', 'kc-sec-h', `<span class="kc-num">${n}</span><div><h3>${esc(t)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`);
  function card(title, unit, body, src, cls = '') {
    const c = el('div', 'card kc-card kx-card ' + cls);
    c.innerHTML = `<div class="kc-ch"><div class="kc-tt"><div class="chart-title">${esc(title)}</div></div><div class="kc-tools"></div></div>`;
    if (typeof body === 'string') c.insertAdjacentHTML('beforeend', body); else if (body) c.append(body);
    if (unit) c.append(el('div', 'kc-unit', 'Đơn vị: ' + esc(unit)));
    if (src) c.append(el('div', 'pw-src kx-src', 'Nguồn: ' + src));
    return c;
  }

  function selector() {
    const groups = [['north', 'KCN miền Bắc'], ['south', 'KCN miền Nam'], ['rubber', 'Cao su có KCN'], ['diversified', 'Đa ngành'], ['holding', 'Công ty mẹ'], [null, 'Khác']];
    const by = t => (X.companies.find(c => c.ticker === t) || {}).group || null;
    const w = el('div', 'kc-filters kx-sel'); w.setAttribute('role', 'tablist'); w.setAttribute('aria-label', 'Chọn doanh nghiệp');
    w.innerHTML = '<span class="kx-fl">Doanh nghiệp</span>' + groups.map(([g, lab]) => { const ts = X.universe.filter(t => (by(t) || null) === g || (g === null && !groups.some(x => x[0] && x[0] === by(t)))); if (!ts.length) return '';
      return `<span class="kx-grp"><small>${esc(lab)}</small>${ts.map(t => { const s = X.summary[t] || {}, has = s.has_landbank || hasFin(t);
        return `<button type="button" role="tab" class="kx-tk${has ? '' : ' kx-thin'}" data-kx-tk="${t}" aria-selected="${t === st.tk}" title="${has ? '' : 'Dữ liệu còn mỏng'}">${t}</button>`; }).join('')}</span>`; }).join('') + `<span class="kx-seg" role="group" aria-label="Cách tính diện tích"><button type="button" data-kx-adj="0" aria-pressed="${!st.adj}">Diện tích gộp</button><button type="button" data-kx-adj="1" aria-pressed="${st.adj}" title="Nhân diện tích với tỷ lệ lợi ích của ${esc(st.tk)}; dự án chưa rõ tỷ lệ để trống">Theo tỷ lệ sở hữu</button></span>`;
    return w;
  }
  const hasFin = t => !!(X.fin && X.fin.data && X.fin.data[t]);
  function header(co) {
    const s = X.summary[st.tk] || {}, per = (s.periods || []).slice(-1)[0];
    const h = el('div', 'kc-head kx-head');
    h.innerHTML = `<div><span class="kx-tkbig">${esc(st.tk)}</span><b>${esc(co.name || '')}</b>${co.exchange ? `<span class="kx-chip">${esc(co.exchange)}</span>` : ''}${co.parent_ticker ? `<span class="kx-chip">Công ty mẹ: ${esc(co.parent_ticker)}</span>` : ''}
      ${co.note ? `<p class="kx-note">${esc(co.note)}</p>` : ''}</div>
      ${per ? `<span class="kc-asof">Quỹ đất: số mới nhất ${esc(PL(per))}</span>` : ''}`;
    return h;
  }
  function kpis(list) {
    const d = list.filter(r => !r.jv), ex = d.filter(r => r.p.category === 'existing'), dev = d.filter(r => r.p.category === 'approved_dev'), pro = d.filter(r => r.p.category === 'proposed');
    const comm = sum(ex.concat(dev), 'comm'), leased = sum(ex.concat(dev), 'leased');
    const pairs = d.filter(r => fin(r.comm) && fin(r.leased)), occ = pairs.length ? sum(pairs, 'leased') / sum(pairs, 'comm') : null;
    const n = (arr, k) => arr.filter(r => fin(r[k])).length;
    const tile = (l, v, sub) => `<div class="kc-kpi kx-kpi"><span class="kc-kl">${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const cov = (arr, k) => `${n(arr, k)}/${arr.length} dự án có số`;
    const w = el('div', 'kc-kpis kx-kpis');
    w.innerHTML = [
      tile('Số KCN', String(d.length), `${ex.length} hiện hữu · ${dev.length} đang phát triển · ${pro.length} đề xuất${list.length - d.length ? ` · ${list.length - d.length} LD-LK` : ''}`),
      tile('Tổng diện tích quy hoạch', fin(sum(d, 'gross')) ? nf(sum(d, 'gross')) + ' ha' : '—', cov(d, 'gross')),
      tile('Đất thương phẩm', fin(comm) ? nf(comm) + ' ha' : '—', 'Hiện hữu + đang phát triển · ' + cov(ex.concat(dev), 'comm')),
      tile('Đã cho thuê', fin(leased) ? nf(leased) + ' ha' : '—', cov(ex.concat(dev), 'leased')),
      tile('Còn lại cho thuê', fin(sum(d, 'rem')) ? nf(sum(d, 'rem')) + ' ha' : '—', cov(d, 'rem')),
      tile('Tỷ lệ lấp đầy', pf(occ), pairs.length ? `Đã thuê ÷ thương phẩm, ${pairs.length} dự án đủ hai số` : 'Chưa đủ số cùng kỳ'),
      tile('Đất sạch sẵn sàng', fin(sum(d, 'clean')) ? nf(sum(d, 'clean')) + ' ha' : '—', cov(d, 'clean')),
      tile('Backlog chưa bàn giao', fin(sum(d, 'backlog')) ? nf(sum(d, 'backlog')) + ' ha' : '—', cov(d, 'backlog')),
      tile('Pipeline thương phẩm', fin(sum(dev, 'comm')) ? nf(sum(dev, 'comm')) + ' ha' : '—', 'Dự án đã phê duyệt đang phát triển; không gồm đề xuất')
    ].join('');
    return w;
  }
  function catBreak(list) {
    const cats = ['existing', 'approved_dev', 'proposed'], line = (lab, arr) => `<tr><th>${esc(lab)}</th><td class="kc-num">${arr.length}</td>${['gross', 'comm', 'leased', 'rem'].map(k => `<td class="kc-num">${fin(sum(arr, k)) ? nf(sum(arr, k)) : NA}</td>`).join('')}</tr>`;
    const d = list.filter(r => !r.jv), jv = list.filter(r => r.jv);
    const t = `<div class="tbl-wrap kc-scroll"><table class="kc-t kx-tbl kx-cat"><thead><tr><th>Nhóm</th><th>Số dự án</th><th>Quy hoạch (ha)</th><th>Thương phẩm (ha)</th><th>Đã thuê (ha)</th><th>Còn lại (ha)</th></tr></thead><tbody>
      ${cats.map(c => line(CAT[c], d.filter(r => r.p.category === c))).join('')}${line(CAT.jv + ' (không cộng vào tổng)', jv)}</tbody></table></div>
      <p class="kx-foot">Đất cao su chưa có quyết định chuyển đổi không tính vào đất thương phẩm. ${st.adj ? 'Đang xem theo tỷ lệ sở hữu: dự án chưa rõ tỷ lệ để trống.' : ''}</p>`;
    const c = card('Quỹ đất theo nhóm dự án', 'ha', t, null, 'kx-wide');
    return c;
  }

  /* ---------- Bản đồ ---------- */
  function mapCard(list) {
    const regs = [...new Set(list.map(r => r.p.region).filter(Boolean))];
    const body = `<div class="kc-ctl kx-mapctl"><label>Vùng <select data-kx-f="region"><option value="all">Tất cả</option>${regs.map(r => `<option value="${r}" ${st.region === r ? 'selected' : ''}>${REG[r] || r}</option>`).join('')}</select></label>
      <label>Trạng thái <select data-kx-f="status"><option value="all">Tất cả</option>${Object.entries(STATUS).map(([k, [t]]) => `<option value="${k}" ${st.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <span class="kx-mapbtn"><button type="button" data-kx-map="in" aria-label="Phóng to">+</button><button type="button" data-kx-map="out" aria-label="Thu nhỏ">−</button><button type="button" data-kx-map="fit" title="Vừa danh mục">⤢</button><button type="button" data-kx-map="fs" title="Toàn màn hình">⛶</button></span></div>
      <div class="kx-map" role="region" aria-label="Bản đồ dự án ${esc(st.tk)}"><p class="kx-mapmsg">Đang tải bản đồ…</p></div>
      <div class="kc-legend kx-legend">${Object.entries(STATUS).map(([, [t, c]]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span><i class="kx-dash"></i>Tọa độ chưa xác minh</span><span class="kr-note">Diện tích vòng tròn ∝ đất thương phẩm</span></div>
      <details class="kx-nocoord" hidden></details>`;
    const cards = card('Bản đồ dự án ' + st.tk, '', body, 'Tọa độ: OpenStreetMap (đối tượng có tên khớp KCN); ranh giới tỉnh Natural Earth, 34 tỉnh theo NQ 202/2025/QH15', 'kx-mapcard');
    return cards;
  }
  function loadScript(src, integrity) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.append(s); }); }
  function loadCss() { if ($('link[data-leaflet]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LEAF.css; l.integrity = LEAF.cssI; l.crossOrigin = 'anonymous'; l.dataset.leaflet = '1'; document.head.append(l); }
  async function drawMap(list) {
    const box = $('.kx-map', root); if (!box) return;
    const pts = filtered(list), noCoord = pts.filter(r => r.p.coord_status === 'missing' || !fin(r.p.lat));
    const nc = $('.kx-nocoord', root);
    if (nc) { nc.hidden = !noCoord.length; nc.innerHTML = noCoord.length ? `<summary>${noCoord.length} dự án chưa có tọa độ xác minh, không đặt pin</summary><p>${noCoord.map(r => esc(r.p.name)).join(', ')}.</p>` : ''; }
    try {
      loadCss();
      await Promise.all([window.L ? null : loadScript(LEAF.js, LEAF.jsI), window.KCN_PARKS_GEO ? null : loadScript(GEO_SRC)]);
    } catch (e) { box.innerHTML = '<p class="kx-mapmsg">Không tải được bản đồ; bảng dự án bên dưới vẫn dùng được.</p>'; return; }
    if (!root.contains(box)) return;
    box.innerHTML = '';
    const L = window.L, G = window.KCN_PARKS_GEO;
    lmap = L.map(box, {zoomControl: false, minZoom: 4, maxZoom: 14, zoomSnap: 0.25, attributionControl: true});
    lmap.attributionControl.setPrefix('').addAttribution('Ranh giới: Natural Earth · NQ 202/2025/QH15 · Tọa độ: © OpenStreetMap');
    if (G) {
      L.geoJSON({type: 'FeatureCollection', features: G.land.map(f => ({type: 'Feature', properties: {code: f.code}, geometry: {type: 'MultiPolygon', coordinates: f.polys}}))},
        {interactive: false, style: f => ({color: '#b8bfcc', weight: 0.7, fillColor: f.properties.code === 'VNM' ? '#fff' : '#eef0f3', fillOpacity: 1})}).addTo(lmap);
      L.geoJSON({type: 'FeatureCollection', features: G.provinces.map(p => ({type: 'Feature', properties: {name: p.name}, geometry: {type: 'MultiPolygon', coordinates: p.polys}}))},
        {style: () => ({color: '#c9cfdb', weight: 0.6, fillColor: '#f7f8fc', fillOpacity: 1}), onEachFeature: (f, ly) => ly.bindTooltip(esc(f.properties.name), {sticky: true, className: 'kx-tip'})}).addTo(lmap);
      Object.values((G.meta || {}).islands || {}).forEach(i => L.marker(i.at, {interactive: false, icon: L.divIcon({className: 'kx-isl', html: esc(i.name), iconSize: null})}).addTo(lmap));
    }
    lay.pts = pts.filter(r => fin(r.p.lat) && fin(r.p.lon) && r.p.coord_status !== 'missing');
    lay.group = L.layerGroup().addTo(lmap); lay.byId = new Map();
    const fit = () => { if (lay.pts.length) lmap.fitBounds(L.latLngBounds(lay.pts.map(r => [r.p.lat, r.p.lon])).pad(0.35), {maxZoom: 11}); else lmap.fitBounds([[8.3, 102.1], [23.4, 109.6]]); };
    lay.fit = fit; fit(); drawBubbles(); lmap.on('zoomend', drawBubbles);
    new ResizeObserver(() => lmap && lmap.invalidateSize()).observe(box);
  }
  // Gom cụm tự làm: bong bóng chồng nhau theo pixel ở mức zoom hiện tại thì gộp thành một cụm (diện tích cộng dồn); bấm cụm để phóng to.
  function drawBubbles() {
    const L = window.L; if (!lmap || !L) return;
    lay.group.clearLayers(); lay.byId.clear();
    const maxC = Math.max(1, ...lay.pts.map(r => r.comm || r.gross || 0));
    const rad = v => fin(v) && v > 0 ? 6 + 22 * Math.sqrt(v / maxC) : 6;
    const items = lay.pts.map(r => ({r, xy: lmap.latLngToLayerPoint([r.p.lat, r.p.lon]), rr: rad(r.comm)}));
    const used = new Set(), clusters = [];
    items.forEach((a, i) => { if (used.has(i)) return; const cl = [a]; used.add(i);
      items.forEach((b, j) => { if (!used.has(j) && a.xy.distanceTo(b.xy) < Math.max(18, (a.rr + b.rr) * 0.7)) { cl.push(b); used.add(j); } }); clusters.push(cl); });
    clusters.forEach(cl => {
      if (cl.length === 1) {
        const {r, rr} = cl[0], col = (STATUS[r.p.status] || [, C.grey])[1], unv = r.p.coord_status !== 'verified';
        const m = L.circleMarker([r.p.lat, r.p.lon], {radius: rr, color: unv ? C.ink : '#fff', weight: unv ? 1.5 : 1.2, dashArray: unv ? '3 3' : null, fillColor: col, fillOpacity: fin(r.comm) ? 0.78 : 0.25});
        m.bindPopup(popup(r), {maxWidth: 320, className: 'kx-pop'}); m.bindTooltip(esc(r.p.name), {direction: 'top', className: 'kx-tip'});
        m.on('mouseover', () => hilite(r.p.project_id)); m.on('mouseout', () => hilite(null)); m.on('click', () => hilite(r.p.project_id, true));
        m.addTo(lay.group); lay.byId.set(r.p.project_id, m);
      } else {
        const lat = cl.reduce((a, b) => a + b.r.p.lat, 0) / cl.length, lon = cl.reduce((a, b) => a + b.r.p.lon, 0) / cl.length, tot = cl.reduce((a, b) => a + (b.r.comm || 0), 0);
        const m = L.marker([lat, lon], {icon: L.divIcon({className: 'kx-cl', html: `<span style="--s:${Math.round(Math.max(28, rad(tot) * 1.4))}px">${cl.length}</span>`, iconSize: null})});
        m.bindTooltip(cl.map(x => esc(x.r.p.name)).join('<br>'), {direction: 'top', className: 'kx-tip'});
        m.on('click', () => lmap.fitBounds(L.latLngBounds(cl.map(x => [x.r.p.lat, x.r.p.lon])).pad(0.6), {maxZoom: 13}));
        m.addTo(lay.group); cl.forEach(x => lay.byId.set(x.r.p.project_id, m));
      }
    });
  }
  function popup(r) {
    const p = r.p, s = r.s, row = (l, v) => `<tr><th>${l}</th><td>${v}</td></tr>`, ha = v => fin(v) ? nf(v, 1) + ' ha' : '—';
    return `<b>${esc(p.name)}</b><div class="kx-pop-sub">${esc(p.province || '')}${p.province_old && p.province_old !== p.province ? ` (trước sáp nhập: ${esc(p.province_old)})` : ''}</div>
      <table>${row('Sở hữu', `${esc(REL[r.o.relation] || r.o.relation || '')}${fin(r.o.interest_pct) ? ' · ' + nf(r.o.interest_pct, 1) + '%' : ''}${r.o.entity ? ' · ' + esc(r.o.entity) : ''}`)}
      ${row('Quy hoạch', ha(s.gross_ha))}${row('Thương phẩm', ha(s.commercial_ha))}${row('Đã thuê', ha(s.leased_ha))}${row('Còn lại', ha(s.remaining_ha))}
      ${row('Lấp đầy', pf(r.occ) + (r.occCalc ? ' (tính)' : ''))}${row('Giá thuê', fin(s.rent_usd_m2_term) ? nf(s.rent_usd_m2_term) + ' USD/m²' + (s.rent_note ? ' · ' + esc(s.rent_note) : '') : '—')}
      ${row('Thời hạn', p.operation_term_to ? 'đến ' + esc(p.operation_term_to) : '—')}${row('Kỳ dữ liệu', s.period ? esc(periodTxt(s)) + (s.source_id ? ' · ' + srcA(s.source_id, 'nguồn') : '') : '—')}</table>
      ${p.coord_status !== 'verified' ? '<div class="kx-warn">Tọa độ chưa xác minh</div>' : ''}`;
  }

  /* ---------- Thanh chồng đã thuê / còn lại ---------- */
  function barCard(list) {
    const L = filtered(list).filter(r => fin(r.leased) || fin(r.rem) || fin(r.comm)).sort((a, b) => (b.comm || (b.leased || 0) + (b.rem || 0)) - (a.comm || (a.leased || 0) + (a.rem || 0)));
    const c = card('Đã thuê và còn lại theo dự án', 'ha' + (st.adj ? ', theo tỷ lệ sở hữu' : ''), '<div class="kx-plot kx-tall"><canvas></canvas></div>', null, 'kx-barcard');
    if (!L.length) { c.querySelector('.kx-plot').innerHTML = '<p class="kc-gap">Chưa có số đã thuê/còn lại cấp dự án cho mã này.</p>'; return c; }
    c.querySelector('.kx-plot').style.height = Math.max(260, L.length * 26 + 60) + 'px';
    const gap = L.map(r => (!fin(r.leased) && !fin(r.rem) && fin(r.comm) ? r.comm : null));
    later(c, cv => new Chart(cv, {type: 'bar', data: {labels: L.map(r => r.p.name.replace(/^(KCN|Khu công nghiệp)\s+/i, '')), datasets: [
      {label: 'Đã cho thuê', data: L.map(r => r.leased), backgroundColor: C.blue, stack: 's'}, {label: 'Còn lại', data: L.map(r => r.rem), backgroundColor: C.teal, stack: 's'},
      {label: 'Thương phẩm (chưa tách đã thuê/còn lại)', data: gap, backgroundColor: '#D9DEF4', stack: 's'}]},
      options: {indexAxis: 'y', maintainAspectRatio: false, animation: false, onHover: (e, a) => hilite(a.length ? L[a[0].index].p.project_id : null), onClick: (e, a) => a.length && hilite(L[a[0].index].p.project_id, true),
        plugins: {legend: FO.leg(), tooltip: {...FO.tip(() => true), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw, 1)} ha`, afterBody: it => { const r = L[it[0].dataIndex]; return [`Lấp đầy: ${pf(r.occ)}`, `Kỳ: ${PL(r.s.period)}`]; }}}},
        scales: {x: FO.y({stacked: true, ticks: FO.tick()}), y: FO.x({stacked: true, ticks: FO.tick()})}}}), L.map(r => r.p.project_id));
    return c;
  }

  /* ---------- Bảng dự án ---------- */
  const COLS = [['name', 'Dự án'], ['province', 'Địa phương'], ['entity', 'Chủ đầu tư'], ['interest', 'Sở hữu'], ['gross', 'Quy mô (ha)'], ['comm', 'Thương phẩm'], ['leased', 'Đã thuê'], ['rem', 'Còn lại'],
    ['occ', 'Lấp đầy'], ['clean', 'Đất sạch'], ['backlog', 'Backlog'], ['rent', 'Giá thuê (USD/m²)'], ['term', 'Thời hạn'], ['status', 'Trạng thái'], ['period', 'Kỳ dữ liệu']];
  const val = (r, k) => ({name: r.p.name, province: r.p.province, entity: r.o.entity, interest: r.o.interest_pct, gross: r.gross, comm: r.comm, leased: r.leased, rem: r.rem, occ: r.occ, clean: r.clean, backlog: r.backlog,
    rent: r.s.rent_usd_m2_term, term: r.p.operation_term_to, status: (STATUS[r.p.status] || [r.p.status])[0], period: pk(r.s.period)})[k];
  function tableCard(list) {
    const L = filtered(list).slice().sort((a, b) => { const x = val(a, st.sort), y = val(b, st.sort); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y, 'vi') : x - y) * st.dir; });
    const cell = (r, k) => { const v = val(r, k);
      if (k === 'name') return `<button type="button" class="kx-exp" data-kx-open="${esc(r.p.project_id)}" aria-expanded="${st.open.has(r.p.project_id)}">${st.open.has(r.p.project_id) ? '▾' : '▸'}</button> ${esc(v)}${r.jv ? ' <span class="kx-chip">LD-LK</span>' : ''}`;
      if (k === 'province') return esc(v || '') + (r.p.province_old && r.p.province_old !== v ? `<small class="kx-old">trước: ${esc(r.p.province_old)}</small>` : '');
      if (k === 'interest') return fin(v) ? nf(v, 1) + '%' : NA; if (k === 'occ') return fin(v) ? pf(v) + (r.occCalc ? '<sup title="Tính = đã thuê ÷ thương phẩm">*</sup>' : '') : NA;
      if (k === 'status') return v ? `<span class="kc-chip kx-st" style="--c:${(STATUS[r.p.status] || [, C.grey])[1]}">${esc(v)}</span>` : NA; if (k === 'period') return r.s.period ? esc(periodTxt(r.s)) + (r.s.data_type && r.s.data_type !== 'actual' ? ` <small>${esc(DT[r.s.data_type])}</small>` : '') : NA;
      if (k === 'term') return v ? esc(v) : NA; if (k === 'entity') return v ? `<span class="kx-ent" title="${esc(v)}">${esc(String(v).replace(/^Công ty Cổ phần\s+/i, 'CTCP ').replace(/^Công ty (TNHH|Trách nhiệm hữu hạn)( một thành viên| MTV)?\s+/i, 'TNHH '))}</span>` : NA;
      return fin(v) ? nf(v, k === 'rent' ? 0 : 1) : NA; };
    const head = COLS.map(([k, t]) => `<th><button type="button" data-kx-sort="${k}" aria-sort="${st.sort === k ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'}">${t}${st.sort === k ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('');
    const body = L.map(r => `<tr data-kx-pid="${esc(r.p.project_id)}">${COLS.map(([k]) => `<td class="${['name', 'province', 'entity', 'status'].includes(k) ? 'kx-c-' + k : 'kc-num'}">${cell(r, k)}</td>`).join('')}</tr>${st.open.has(r.p.project_id) ? `<tr class="kx-detail"><td colspan="${COLS.length}">${detail(r)}</td></tr>` : ''}`).join('');
    const tot = `<tr class="kx-tot"><td class="kx-c-name">Tổng (không gồm LD-LK)</td><td></td><td></td><td></td>${['gross', 'comm', 'leased', 'rem'].map(k => `<td class="kc-num">${fin(sum(L.filter(r => !r.jv), k)) ? nf(sum(L.filter(r => !r.jv), k), 1) : NA}</td>`).join('')}<td></td>${['clean', 'backlog'].map(k => `<td class="kc-num">${fin(sum(L.filter(r => !r.jv), k)) ? nf(sum(L.filter(r => !r.jv), k), 1) : NA}</td>`).join('')}<td></td><td></td><td></td><td></td></tr>`;
    const html = `<div class="kc-ctl kx-tblbar"><input type="search" data-kx-q placeholder="Tìm dự án, tỉnh, chủ đầu tư…" value="${esc(st.q)}" aria-label="Tìm dự án"><span class="kc-na">${L.length} dự án</span></div>
      <div class="kc-scroll kx-scroll"><table class="kc-t kx-tbl kx-proj"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${COLS.length}" class="kc-gap">Chưa có dự án trong cơ sở dữ liệu cho ${esc(st.tk)}.</td></tr>`}</tbody>${L.length ? `<tfoot>${tot}</tfoot>` : ''}</table></div>
      <p class="kx-foot kc-na">* Lấp đầy tính = đã thuê ÷ thương phẩm khi doanh nghiệp không công bố tỷ lệ. "—": chưa tìm được số công bố. Giá thuê là giá chào cho thời hạn còn lại.</p>`;
    return card('Bảng dự án ' + st.tk, 'ha', html, null, 'kx-wide');
  }
  function detail(r) {
    const s = r.p.snaps.map(x => `<tr><td>${esc(PL(x.period))}</td><td>${esc(x.definition || '')}</td>${['gross_ha', 'commercial_ha', 'leased_ha', 'remaining_ha', 'clean_land_ha', 'backlog_ha'].map(k => `<td class="kc-num">${fin(x[k]) ? nf(x[k], 1) : NA}</td>`).join('')}<td class="kc-num">${fin(x.occupancy) ? pf(x.occupancy) : NA}</td><td>${esc(DT[x.data_type] || x.data_type || '')}${x.lease_basis ? ' · ' + esc(BASIS[x.lease_basis] || x.lease_basis) : ''}</td><td>${x.source_id ? srcA(x.source_id) : ''}${x.page ? ' · ' + esc(x.page) : ''}${x.quote ? `<details><summary>Trích</summary><q>${esc(x.quote)}</q></details>` : ''}</td></tr>`).join('');
    const own = r.p.owners.map(o => `${esc(o.ticker)} · ${esc(REL[o.relation] || o.relation)}${fin(o.interest_pct) ? ' ' + nf(o.interest_pct, 1) + '%' : ''}${o.entity ? ' (' + esc(o.entity) + ')' : ''}`).join('; ');
    const mi = r.p.miles.map(m => `<li><b>${esc((MILE.find(x => x[0] === m.milestone) || [, m.milestone])[1])}</b> ${esc(m.date || '')} ${m.status === 'done' ? '✓' : m.status === 'in_progress' ? '◐' : '○'}${fin(m.pct) ? ' ' + nf(m.pct) + '%' : ''}${m.doc_no ? ' · ' + esc(m.doc_no) : ''}${m.source_id ? ' · ' + srcA(m.source_id, 'nguồn') : ''}</li>`).join('');
    return `<div class="kx-det"><p><b>Quan hệ sở hữu:</b> ${own || '—'}</p>${r.p.operation_term_note ? `<p><b>Thời hạn:</b> ${esc(r.p.operation_term_note)}</p>` : ''}${r.p.coord_status !== 'verified' ? `<p class="kx-warn">Tọa độ: ${r.p.coord_status === 'missing' ? 'chưa có tọa độ xác minh, không đặt pin' : 'chưa xác minh' + (r.p.coord_note ? ' — ' + esc(r.p.coord_note) : '')}</p>` : r.p.coord_source ? `<p><b>Tọa độ:</b> <a href="${esc(r.p.coord_source)}" target="_blank" rel="noopener">${/openstreetmap\.org/.test(r.p.coord_source) ? 'OpenStreetMap' : 'Hồ sơ nguồn (bảng mốc ranh giới)'}</a></p>` : ''}
      ${s ? `<div class="kc-scroll"><table class="kc-t kx-tbl"><thead><tr><th>Kỳ</th><th>Định nghĩa</th><th>Quy hoạch</th><th>Thương phẩm</th><th>Đã thuê</th><th>Còn lại</th><th>Đất sạch</th><th>Backlog</th><th>Lấp đầy</th><th>Loại số</th><th>Nguồn</th></tr></thead><tbody>${s}</tbody></table></div>` : '<p>Chưa có snapshot quỹ đất.</p>'}
      ${mi ? `<ul class="kx-miles">${mi}</ul>` : ''}</div>`;
  }

  /* ---------- Cross-highlight ---------- */
  function hilite(pid, pin) {
    if (pin) st.hi = st.hi === pid ? null : pid; const on = pid || st.hi;
    $$('tr[data-kx-pid]', root).forEach(tr => tr.classList.toggle('kx-on', tr.dataset.kxPid === on));
    if (lay.byId) lay.byId.forEach((m, id) => { if (m.setStyle) m.setStyle({weight: id === on ? 3.5 : 1.2, color: id === on ? C.yellow : (m.options.dashArray ? C.ink : '#fff')}); });
    charts.forEach(ch => { const ids = ch._kxIds; if (!ids) return; const i = ids.indexOf(on); ch.setActiveElements(i >= 0 ? ch.data.datasets.map((d, k) => ({datasetIndex: k, index: i})).filter(a => fin(ch.data.datasets[a.datasetIndex].data[i])) : []); ch.update('none'); });
    if (pin && on) { const m = lay.byId && lay.byId.get(on); if (m && lmap) { lmap.panTo(m.getLatLng()); if (m.openPopup && lay.pts.some(r => r.p.project_id === on)) m.openPopup(); } const tr = $(`tr[data-kx-pid="${CSS.escape(on)}"]`, root); if (tr && !pin.noScroll) tr.scrollIntoView({block: 'nearest'}); }
  }

  /* ---------- Pipeline ---------- */
  function pipelineBlock(list) {
    const w = el('div', 'kc-grid kx-two');
    const P = list.filter(r => !r.jv && ['approved_dev', 'proposed'].includes(r.p.category));
    const yrs = [...new Set(P.map(r => r.expYear).filter(Boolean))].sort();
    const c = card('Pipeline theo năm khai thác dự kiến', 'ha thương phẩm (thiếu thì ha quy hoạch)', '<div class="kx-plot"><canvas></canvas></div>', null);
    if (!yrs.length) c.querySelector('.kx-plot').innerHTML = `<p class="kc-gap">${P.length ? P.length + ' dự án đang phát triển/đề xuất chưa có năm khai thác dự kiến công bố.' : 'Không có dự án đang phát triển/đề xuất trong cơ sở dữ liệu.'}</p>`;
    else {
      const withY = P.filter(r => r.expYear);
      later(c, cv => new Chart(cv, {type: 'bar', data: {labels: yrs.map(String), datasets: withY.map((r, i) => ({label: r.p.name, data: yrs.map(y => (r.expYear === y ? (r.comm ?? r.gross) : null)), backgroundColor: STACK[i % STACK.length], stack: 's', kxGross: !fin(r.comm)}))},
        options: {maintainAspectRatio: false, animation: false, plugins: {legend: FO.leg(), tooltip: {...FO.tip(), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw, 1)} ha${t.dataset.kxGross ? ' (quy hoạch)' : ''}`}}},
          scales: {x: FO.x({stacked: true, ticks: FO.tick()}), y: FO.y({stacked: true, ticks: FO.tick(), title: {display: true, text: 'ha', color: '#475069'}})}}}));
    }
    const prog = list.filter(r => !r.jv && r.p.category !== 'existing' || r.p.miles.length).filter(r => r.p.miles.length || r.p.category !== 'existing');
    const dot = (r, k) => { const m = r.p.miles.filter(x => x.milestone === k).pop(); if (!m) return '<td class="kx-mdot kx-m0" title="Chưa có thông tin">·</td>';
      return `<td class="kx-mdot kx-m-${esc(m.status || 'done')}" title="${esc([m.date, m.doc_no, m.note].filter(Boolean).join(' · '))}">${m.status === 'done' ? '●' : m.status === 'in_progress' ? '◐' : '○'}${fin(m.pct) ? `<small>${nf(m.pct)}%</small>` : ''}</td>`; };
    const t = prog.length ? `<div class="tbl-wrap kc-scroll kx-scroll"><table class="kc-t kx-tbl kx-prog"><thead><tr><th>Dự án</th>${MILE.map(([, l]) => `<th>${l}</th>`).join('')}<th>Năm KT</th></tr></thead><tbody>${prog.map(r => `<tr data-kx-pid="${esc(r.p.project_id)}"><td>${esc(r.p.name)}</td>${MILE.map(([k]) => dot(r, k)).join('')}<td class="kc-num">${r.expYear || NA}</td></tr>`).join('')}</tbody></table></div><p class="kx-foot">● xong · ◐ đang làm · ○ kế hoạch · rê chuột để xem số quyết định và ngày.</p>` : '<p class="kc-gap">Chưa có mốc pháp lý cho các dự án của mã này.</p>';
    w.append(c, card('Tiến độ pháp lý, GPMB, hạ tầng', '', t));
    return w;
  }

  /* ---------- Số vận hành ---------- */
  function opsBlock() {
    // Một thẻ, nút chuyển chỉ tiêu (giống tab 04 Giá thuê); chỉ tiêu chưa có số thực tế liệt kê ở dòng .kc-gap.
    const R = (X.ops || []).filter(o => o.ticker === st.tk && fin(o.value) && o.data_type !== 'forecast'); // kế hoạch/dự phóng không vẽ chung với số thực tế
    const specs = [], miss = [];
    OPS.forEach(([m, lab, unit]) => {
      const pts = R.filter(o => o.metric === m && !o.project_id || o.metric === m && !R.some(x => x.metric === m && !x.project_id));
      if (!pts.length) { miss.push(lab); return; }
      const per = [...new Set(pts.map(o => o.period))].sort((a, b) => pk(a) - pk(b));
      const byP = new Map(); pts.forEach(o => { const k = o.period; (byP.get(k) || byP.set(k, []).get(k)).push(o); });
      const projs = [...new Set(pts.map(o => o.project_id || ''))];
      const isPct = m === 'occupancy', mult = isPct ? 100 : 1;
      const sets = projs.map((pid, i) => ({label: pid ? (X.projects.find(p => p.project_id === pid) || {}).name || pid : 'Toàn công ty', data: per.map(p => { const o = (byP.get(p) || []).find(x => (x.project_id || '') === pid); return o ? o.value * mult : null; }),
        backgroundColor: projs.length === 1 ? C.blue : STACK[i % STACK.length], borderColor: projs.length === 1 ? C.blue : STACK[i % STACK.length], kxMeta: per.map(p => (byP.get(p) || []).find(x => (x.project_id || '') === pid))}));
      const type = ['occupancy', 'rent_usd_m2', 'backlog_ha', 'remaining_ha'].includes(m) ? 'line' : 'bar';
      specs.push({m, lab, unit: isPct ? '%' : unit, src: [...new Set(pts.map(o => o.source_id))].slice(0, 4).map(s => srcA(s)).join(' · '),
        draw: cv => new Chart(cv, {type, data: {labels: per.map(PL), datasets: sets.map(s => ({...s, spanGaps: false, pointRadius: 3, stack: type === 'bar' && projs.length > 1 ? 's' : undefined}))},
          options: {maintainAspectRatio: false, animation: false, plugins: {legend: {...FO.leg(), display: projs.length > 1}, tooltip: {...FO.tip(), callbacks: {label: t => `${t.dataset.label}: ${nf(t.raw, 1)}${isPct ? '%' : ' ' + unit}`,
            afterLabel: t => { const o = t.dataset.kxMeta[t.dataIndex]; return o ? [DT[o.data_type] || o.data_type, o.basis ? BASIS[o.basis] || o.basis : null, o.note].filter(Boolean) : []; }}}},
            scales: {x: FO.x({stacked: type === 'bar' && projs.length > 1, ticks: FO.tick()}), y: FO.y({stacked: type === 'bar' && projs.length > 1, beginAtZero: !isPct, ticks: FO.tick()})}}})});
    });
    const box = el('div');
    if (specs.length) {
      if (!specs.some(x => x.m === st.op)) st.op = specs[0].m;
      const cur = () => specs.find(x => x.m === st.op);
      const c = card('Chỉ tiêu vận hành: ' + cur().lab, cur().unit, '<div class="kx-plot"><canvas></canvas></div>', cur().src, 'kx-full kx-ops');
      c.querySelector('.kc-ch').insertAdjacentHTML('afterend', `<div class="kc-ctl" role="group" aria-label="Chỉ tiêu vận hành">${specs.map(x => `<button type="button" data-kx-op="${x.m}" aria-pressed="${x.m === st.op}">${esc(x.lab)}</button>`).join('')}</div>`);
      later(c, cv => cur().draw(cv));
      c.querySelector('.kc-ctl').addEventListener('click', e => {
        const b = e.target.closest('[data-kx-op]'); if (!b || b.dataset.kxOp === st.op) return;
        st.op = b.dataset.kxOp; const sp = cur();
        c.querySelectorAll('[data-kx-op]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.kxOp === st.op)));
        c.querySelector('.chart-title').textContent = 'Chỉ tiêu vận hành: ' + sp.lab;
        c.querySelector('.kc-unit').textContent = 'Đơn vị: ' + sp.unit;
        c.querySelector('.kx-src').innerHTML = 'Nguồn: ' + sp.src;
        const old = c.querySelector('canvas'), ch = charts.find(x => x.canvas === old);
        if (ch) { ch.destroy(); charts = charts.filter(x => x !== ch); }
        const cv = document.createElement('canvas'); old.replaceWith(cv); cv._kx = 1; try { charts.push(sp.draw(cv)); } catch (er) { console.error(er); }
      });
      box.append(c);
    }
    if (miss.length) box.append(el('p', 'kc-gap', `Chưa có số thực tế công bố cho ${esc(st.tk)}: ${miss.map(esc).join(', ')}.`));
    return box;
  }


  /* ---------- Tài chính ---------- */
  // Cấu hình Chart.js chung cho khối tài chính, theo tab 04 (font 12, lưới nhạt, legend dưới, tooltip navy có kỳ)
  const gapOf = (c, msg) => { const p = c.querySelector('.kx-plot'); if (p) p.replaceWith(el('p', 'kc-gap', msg)); };
  function finSeries(t) {
    const F = X.fin; if (!F || !F.data || !F.data[t]) return null;
    const P = F.periods, D = F.data[t], g = id => (D[id] || []).map(v => (fin(v) ? v : null));
    const i0 = Math.max(0, P.indexOf('2020Q1'));
    return {P: P.slice(i0), g: id => g(id).slice(i0), all: g, Pall: P};
  }
  function ttm(arr, i) { if (i < 3) return null; const s = arr.slice(i - 3, i + 1); return s.every(fin) ? s.reduce((a, b) => a + b, 0) : null; }
  function avg2(arr, i, j) { return fin(arr[i]) && fin(arr[j]) ? (arr[i] + arr[j]) / 2 : fin(arr[i]) ? arr[i] : null; }
  function finBlock(co) {
    const box = el('div'), S = finSeries(st.tk);
    if (!S) { box.append(el('p', 'kc-gap', `Chưa có BCTC quý của ${esc(st.tk)} trong cơ sở dữ liệu.`)); return box; }
    const {Pall, all} = S, n = Pall.length;
    let last = n - 1; const rev = all('revenue'); while (last > 0 && !fin(rev[last]) && !fin(all('total_assets')[last])) last--;
    const lp = Pall[last], yr = lp.slice(0, 4), ytdIdx = Pall.map((p, i) => (p.startsWith(yr) && i <= last ? i : -1)).filter(i => i >= 0);
    const sumIdx = (arr, idx) => { const v = idx.map(i => arr[i]); return v.every(fin) && v.length ? v.reduce((a, b) => a + b, 0) : null; };
    const flow = id => { const a = all(id); return [a[last], sumIdx(a, ytdIdx), ttm(a, last)]; };
    const stock = id => all(id)[last];
    const R = flow('revenue'), GP = flow('gross'), NP = flow('npat_parent');
    const eqP = all('equity').map((v, i) => (fin(v) ? v - (fin(all('nci')[i]) ? all('nci')[i] : 0) : null)), ta = all('total_assets');
    const roe = fin(NP[2]) ? NP[2] / avg2(eqP, last, last - 4) : null, roa = fin(NP[2]) ? NP[2] / avg2(ta, last, last - 4) : null;
    const dep = fin(stock('htm_st')) ? stock('htm_st') : null, cashDep = fin(stock('cash')) ? stock('cash') + (dep || 0) : null; // tiền gửi = đầu tư nắm giữ đến ngày đáo hạn ngắn hạn
    const debt = [stock('st_debt'), stock('lt_debt')].some(fin) ? (stock('st_debt') || 0) + (stock('lt_debt') || 0) : null;
    const M = mkt(st.tk);
    const rowF = (l, a, f = v => nf(v, 0)) => `<tr><th>${l}</th>${a.map(v => `<td class="kc-num">${fin(v) ? f(v) : NA}</td>`).join('')}</tr>`;
    const div = (a, b) => a.map((v, i) => (fin(v) && fin(b[i]) && b[i] !== 0 ? v / b[i] : null));
    const yl = `${ytdIdx.length === 4 ? 'Năm' : ytdIdx.length * 3 + 'T'}/${yr}`;
    const snap = `<div class="kc-scroll"><table class="kc-t kx-tbl kx-snap"><thead><tr><th>Chỉ tiêu (tỷ đồng)</th><th>${esc(PL(lp))}</th><th>${esc(yl)}</th><th>TTM</th></tr></thead><tbody>
      ${rowF('Doanh thu thuần', R)}${rowF('Lợi nhuận gộp', GP)}${rowF('LNST cổ đông mẹ', NP)}${rowF('Biên gộp (GPM)', div(GP, R), v => pf(v))}${rowF('Biên ròng (NPM)', div(NP, R), v => pf(v))}
      <tr><th>ROE · ROA (TTM)</th><td></td><td></td><td class="kc-num">${pf(roe)} · ${pf(roa)}</td></tr>
      <tr><th>Tiền và tiền gửi</th><td class="kc-num">${fin(cashDep) ? nf(cashDep) : NA}</td><td></td><td></td></tr><tr><th>Nợ vay · Nợ vay ròng</th><td class="kc-num">${fin(debt) ? nf(debt) : NA} · ${fin(debt) && fin(cashDep) ? nf(debt - cashDep) : NA}</td><td></td><td></td></tr>
      <tr><th>P/E TTM · P/B</th><td class="kc-num" colspan="3">${xf(M.pe)} · ${xf(M.pb)}${M.date ? ` <small>ngày ${esc(PL(M.date))}</small>` : ''}</td></tr><tr><th>Tỷ suất cổ tức tiền mặt</th><td class="kc-num" colspan="3">${fin(M.dy) ? pf(M.dy) : NA}${M.dyNote ? ` <small>${esc(M.dyNote)}</small>` : ''}</td></tr></tbody></table></div>`;
    const top = el('div', 'kc-grid kx-two');
    top.append(card('Tóm tắt tài chính ' + st.tk, 'tỷ đồng', snap, srcA('VNDIRECT_FINFO', 'BCTC quý qua VNDirect finfo') + (X.valuation ? ' · P/E, P/B: ' + esc(X.valuation.source || '') : ''), 'kx-full'));
    // Chart quý
    const {P, g} = S, lab = P.map(PL);
    const mk = (title, unit, sets, opt = {}) => { const c = card(title, unit, '<div class="kx-plot"><canvas></canvas></div>', opt.src || srcA('VNDIRECT_FINFO', 'BCTC quý (VNDirect finfo)'));
      if (!sets.some(s => s.data.some(fin))) { gapOf(c, 'Chưa có số công bố cho chỉ tiêu này.'); return c; }
      later(c, cv => new Chart(cv, {data: {labels: opt.labels || lab, datasets: sets}, options: {maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
        layout: {padding: {top: 10, right: 6}}, plugins: {legend: FO.leg(), tooltip: {...FO.tip(), callbacks: {title: x => (x[0] ? x[0].label : ''), label: t => `${t.dataset.label}: ${opt.pct || t.dataset.kxPct ? pf(t.raw) : opt.x ? xf(t.raw) : nf(t.raw, opt.d ?? 0)}`}}},
        scales: {x: FO.x({stacked: !!opt.stacked, ticks: {...FO.tick(), maxRotation: 0, autoSkip: true}}), y: FO.y({stacked: !!opt.stacked, ...(opt.clip ? {min: -1, max: 1} : {}), ticks: {...FO.tick(), callback: v => opt.pct ? nf(v * 100) + '%' : nf(v)}}), ...(opt.y1 ? {y1: {position: 'right', grid: {display: false}, border: {display: false}, ticks: {...FO.tick(), callback: v => (opt.y1x ? nf(v, 1) + 'x' : pf(v, 0))}}} : {})}}}));
      return c; };
    const bar = (label, data, color, extra = {}) => ({type: 'bar', label, data, backgroundColor: color, borderColor: color, ...extra});
    const line = (label, data, color, extra = {}) => ({type: 'line', label, data, borderColor: color, backgroundColor: color, pointRadius: 0, borderWidth: 2, spanGaps: false, ...extra});
    const add = (a, b) => a.map((v, i) => (fin(v) || fin(b[i]) ? (v || 0) + (b[i] || 0) : null));
    const sub = (a, b) => a.map((v, i) => (fin(v) && fin(b[i]) ? v - b[i] : null));
    const capex = g('capex'), fcf = g('cfo').map((v, i) => (fin(v) && fin(capex[i]) ? v + (capex[i] < 0 ? capex[i] : -capex[i]) : null));
    const cashD = add(g('cash'), g('htm_st')), debtS = add(g('st_debt'), g('lt_debt'));
    const eqPq = g('equity').map((v, i) => (fin(v) ? v - (g('nci')[i] || 0) : null)), npq = g('npat_parent'), taq = g('total_assets');
    const roeS = npq.map((_, i) => { const t = ttm(npq, i), a = avg2(eqPq, i, i - 4); return fin(t) && fin(a) && a > 0 ? t / a : null; });
    const roaS = npq.map((_, i) => { const t = ttm(npq, i), a = avg2(taq, i, i - 4); return fin(t) && fin(a) && a > 0 ? t / a : null; });
    const segs = segChart(P);
    const grid = el('div', 'kc-grid kx-two');
    grid.append(
      mk('Doanh thu và LNST cổ đông mẹ', 'tỷ đồng', [bar('Doanh thu thuần', g('revenue'), C.blue), line('LNST cổ đông mẹ', npq, C.purple)]),
      segs.rev, segs.gp, segs.margin(g('gross'), g('revenue'), npq, mk, line),
      mk('Dòng tiền CFO, CFI và FCF', 'tỷ đồng, trong quý', [bar('CFO', g('cfo'), C.blue), bar('CFI', g('cfi'), C.teal), line('FCF = CFO − capex', fcf, C.purple)], {src: srcA('VNDIRECT_FINFO', 'BCTC quý (VNDirect finfo)') + (X.fin.derived && X.fin.derived.cfo ? ' · tính từ lũy kế' : '')}),
      mk('Hàng tồn kho và XDCB dở dang', 'tỷ đồng', [bar('Hàng tồn kho', g('inventory'), C.blue, {stack: 's'}), bar('XDCB dở dang', g('cip'), C.teal, {stack: 's'}), bar('Chi phí SXKD dở dang dài hạn', g('wip_lt'), C.purple, {stack: 's'})], {stacked: true}),
      mk('Doanh thu chưa thực hiện', 'tỷ đồng, số dư', [bar('Ngắn hạn', g('unearned_st'), C.blue, {stack: 's'}), bar('Dài hạn', g('unearned_lt'), C.teal, {stack: 's'})], {stacked: true}),
      mk('Người mua trả tiền trước', 'tỷ đồng, số dư', [bar('Người mua trả tiền trước ngắn hạn', g('adv_customers'), C.blue)]),
      mk('Tiền, tiền gửi, nợ vay và nợ vay ròng', 'tỷ đồng', [bar('Tiền và tiền gửi (nắm giữ đến đáo hạn)', cashD, C.teal), bar('Nợ vay', debtS, C.blue), line('Nợ vay ròng', sub(debtS, cashD), C.purple)]),
      mk('ROE, ROA', 'TTM', [line('ROE', roeS, C.blue), line('ROA', roaS, C.teal)], {pct: true}),
      valChart(mk, line), divChart(mk, bar)
    );
    const cust = customBlock(mk, bar, line, P);
    box.append(top, grid); if (cust) box.append(cust);
    box.append(el('p', 'kx-foot', 'Doanh thu chưa thực hiện là số dư trên bảng cân đối, không phải backlog ký mới hay dòng tiền thu trong kỳ. Quý thiếu để trống, không nội suy.'));
    return box;
  }
  function mkt(t) {
    const V = X.valuation, M = X.market || {}, o = {};
    const vt = V && V.tickers && V.tickers[t];
    if (vt) { const pe = vt.pe || vt.PE || [], pb = vt.pb || vt.PB || []; for (let i = V.dates.length - 1; i >= 0; i--) { if (fin(pe[i]) || fin(pb[i])) { o.pe = pe[i]; o.pb = pb[i]; o.date = V.dates[i]; break; } } }
    const mv = M.valuation && M.valuation.tickers && M.valuation.tickers[t];
    if (mv && !fin(o.pe)) { const d = M.valuation.dates; for (let i = d.length - 1; i >= 0; i--) if (fin(mv.pe && mv.pe[i]) || fin(mv.pb && mv.pb[i])) { o.pe = mv.pe && mv.pe[i]; o.pb = mv.pb && mv.pb[i]; o.date = d[i]; break; } }
    const pr = M.price && M.price[t], dv = (M.dividends && M.dividends[t]) || [];
    if (pr && fin(pr.close) && dv.length) { const cut = new Date(pr.date); cut.setFullYear(cut.getFullYear() - 1); const dps = dv.filter(d => d.ex_date && new Date(d.ex_date) > cut).reduce((a, d) => a + (d.cash_dps_vnd || 0), 0);
      o.dy = dps / (pr.close * (pr.close < 1000 ? 1000 : 1)); o.dyNote = `cổ tức tiền 12 tháng ${nf(dps)} đ ÷ giá ${nf(pr.close * (pr.close < 1000 ? 1000 : 1))} đ`; }
    return o;
  }
  function valChart(mk, line) {
    const V = X.valuation, M = X.market || {};
    let dates = null, pe = null, pb = null; const vt = V && V.tickers && V.tickers[st.tk];
    if (vt) { dates = V.dates; pe = vt.pe || vt.PE; pb = vt.pb || vt.PB; } else if (M.valuation && M.valuation.tickers && M.valuation.tickers[st.tk]) { dates = M.valuation.dates; pe = M.valuation.tickers[st.tk].pe; pb = M.valuation.tickers[st.tk].pb; }
    if (!dates) return mk('P/E, P/B lịch sử', 'lần', [], {});
    const i0 = Math.max(0, dates.findIndex(d => d >= '2020-01'));
    const lab = dates.slice(i0).map(d => d.slice(5, 7) + '/' + d.slice(0, 4));
    return mk('P/E, P/B lịch sử', 'lần, cuối tháng', [line('P/E', (pe || []).slice(i0).map(v => (fin(v) && v > 0 && v < 200 ? v : null)), C.blue), line('P/B', (pb || []).slice(i0), C.teal, {yAxisID: 'y1'})],
      {labels: lab, x: true, d: 1, y1: true, y1x: true, src: esc((V && V.source) || 'VNDirect finfo')});
  }
  function divChart(mk, bar) {
    const dv = ((X.market || {}).dividends || {})[st.tk] || []; const by = {}; dv.forEach(d => { if (fin(d.cash_dps_vnd)) by[d.year] = (by[d.year] || 0) + d.cash_dps_vnd; });
    const ys = Object.keys(by).filter(y => +y >= 2020).sort();
    return mk('Cổ tức tiền mặt', 'đồng/cổ phiếu, theo năm thực hiện', ys.length ? [bar('Cổ tức tiền mặt', ys.map(y => by[y]), C.blue)] : [], {labels: ys, src: srcA((X.market || {}).source_ids?.dividends || 'VNDIRECT_FINFO')});
  }
  function segChart(P) {
    // Ưu tiên số quý; mã chỉ có số năm/lũy kế (FY, 9T) thì vẽ theo kỳ công bố, không tự chia ra quý.
    const all = (X.segments || []).filter(r => r.ticker === st.tk);
    const isQ = r => /^\d{4}Q[1-4]$/.test(r.period);
    const qR = all.filter(isQ), useQ = new Set(qR.map(r => r.period)).size >= 4;
    const R = useQ ? qR : all.filter(r => /^(FY)?\d{4}$|^9M/.test(String(r.period)) || r.basis === 'FY' || r.basis === '9M');
    const segs = [...new Set(R.map(r => r.segment))];
    const per = useQ ? P.filter(p => R.some(r => r.period === p)) : [...new Set(R.map(r => r.period))].sort((a, b) => pk(a) - pk(b));
    const mkSeg = (title, key) => { const c = card(title, useQ ? 'tỷ đồng, theo quý' : 'tỷ đồng, theo kỳ công bố (năm, 9 tháng)','<div class="kx-plot"><canvas></canvas></div>', [...new Set(R.map(r => r.source_id))].slice(0, 3).map(s => srcA(s)).join(' · ') || null);
      if (!per.length || !R.some(r => fin(r[key]))) { gapOf(c, R.length ? 'Thuyết minh không tách chỉ tiêu này theo mảng.' : 'Chưa có số theo mảng cấp quý trong cơ sở dữ liệu.'); return c; }
      later(c, cv => new Chart(cv, {type: 'bar', data: {labels: per.map(PL), datasets: segs.map((s, i) => ({label: SEG[s] || s, data: per.map(p => { const r = R.find(x => x.period === p && x.segment === s); return r && fin(r[key]) ? r[key] : null; }), backgroundColor: STACK[i % STACK.length], stack: 's'}))},
        options: {maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false}, layout: {padding: {top: 10, right: 6}}, plugins: {legend: FO.leg(), tooltip: {...FO.tip(), callbacks: {title: x => (x[0] ? x[0].label : ''), label: t => `${t.dataset.label}: ${nf(t.raw, 1)}`}}}, scales: {x: FO.x({stacked: true, ticks: FO.tick()}), y: FO.y({stacked: true, ticks: {...FO.tick(), callback: v => nf(v)}})}}}));
      return c; };
    return {rev: mkSeg('Cơ cấu doanh thu theo mảng', 'revenue_bn'), gp: mkSeg('Cơ cấu lợi nhuận gộp theo mảng', 'gross_profit_bn'),
      margin: (gp, rev, np, mk, line) => { const sets = [line('Biên gộp hợp nhất', gp.map((v, i) => (fin(v) && fin(rev[i]) && rev[i] > 0 ? v / rev[i] : null)), C.navy), line('Biên ròng (cổ đông mẹ)', np.map((v, i) => (fin(v) && fin(rev[i]) && rev[i] > 0 ? v / rev[i] : null)), C.purple, {borderDash: [4, 3]})];
        if (useQ) segs.forEach((s, i) => { const d = P.map(p => { const r = R.find(x => x.period === p && x.segment === s); return r && fin(r.gross_profit_bn) && fin(r.revenue_bn) && r.revenue_bn > 0 ? r.gross_profit_bn / r.revenue_bn : null; }); if (d.some(fin)) sets.push(line('Biên gộp ' + (SEG[s] || s), d, STACK[(i + 2) % STACK.length], {pointRadius: 2})); });
        return mk('Biên lợi nhuận hợp nhất và từng mảng', '%, trục giới hạn ±100%', sets, {pct: true, clip: true}); }};
  }
  function customBlock(mk, bar, line, P) {
    const R = (X.custom || []).filter(r => r.ticker === st.tk && fin(r.value)); if (!R.length && !CUSTOM[st.tk]) return null;
    const w = el('div'); w.append(sec('5.7', 'Chỉ tiêu riêng của ' + st.tk + ': ' + (CUSTOM[st.tk] || st.tk), null));
    if (!R.length) { w.append(el('p', 'kc-gap', 'Chưa có số công bố cho chỉ số riêng của doanh nghiệp này.')); return w; }
    const g = el('div', 'kc-grid kx-two');
    [...new Set(R.map(r => r.metric))].forEach(m => { const pts = R.filter(r => r.metric === m).sort((a, b) => pk(a.period) - pk(b.period));
      g.append(mk(m, pts[0].unit || '', [bar(m, pts.map(r => r.value), C.blue, {kxMeta: pts})], {labels: pts.map(r => PL(r.period)), d: 1, src: [...new Set(pts.map(r => r.source_id))].slice(0, 3).map(s => srcA(s)).join(' · ')})); });
    w.append(g); return w;
  }

  /* ---------- Vẽ chart khi hiện ---------- */
  function later(c, fn, ids) {
    const cv = c.querySelector('canvas'); if (!cv || !window.Chart) return;
    const go = () => { if (cv._kx) return; cv._kx = 1; try { const ch = fn(cv); ch._kxIds = ids || null; charts.push(ch); } catch (e) { console.error(e); } };
    if (!('IntersectionObserver' in window)) { setTimeout(go, 0); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, {rootMargin: '200px'}); setTimeout(() => io.observe(cv), 0);
  }

  /* ---------- Sự kiện ---------- */
  function onClick(e) {
    const tk = e.target.closest('[data-kx-tk]'); if (tk) { st.tk = tk.dataset.kxTk; st.open.clear(); st.hi = null; st.region = 'all'; st.status = 'all'; st.q = ''; render(); return; }
    const a = e.target.closest('[data-kx-adj]'); if (a) { st.adj = a.dataset.kxAdj === '1'; render(); return; }
    const so = e.target.closest('[data-kx-sort]'); if (so) { const k = so.dataset.kxSort; st.dir = st.sort === k ? -st.dir : (['name', 'province', 'entity', 'status'].includes(k) ? 1 : -1); st.sort = k; rerenderTable(); return; }
    const op = e.target.closest('[data-kx-open]'); if (op) { const id = op.dataset.kxOpen; st.open.has(id) ? st.open.delete(id) : st.open.add(id); rerenderTable(); return; }
    const mb = e.target.closest('[data-kx-map]'); if (mb && lmap) { const t = mb.dataset.kxMap; if (t === 'in') lmap.zoomIn(); if (t === 'out') lmap.zoomOut(); if (t === 'fit') lay.fit(); if (t === 'fs') { const c = mb.closest('.kx-mapcard'); if (document.fullscreenElement) document.exitFullscreen(); else c.requestFullscreen?.(); setTimeout(() => lmap && lmap.invalidateSize(), 200); } return; }
    const tr = e.target.closest('tr[data-kx-pid]'); if (tr && !e.target.closest('a,button,details')) hilite(tr.dataset.kxPid, {noScroll: true});
  }
  function onInput(e) { const q = e.target.closest('[data-kx-q]'); if (!q) return; clearTimeout(onInput.t); onInput.t = setTimeout(() => { st.q = q.value; rerenderTable(); const n = $('[data-kx-q]', root); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 200); }
  function onChange(e) { const f = e.target.closest('[data-kx-f]'); if (!f) return; st[f.dataset.kxF] = f.value; const list = rows(); if (lmap) { lmap.remove(); lmap = null; } const mc = $('.kx-mapcard', root); mc.replaceWith(mapCard(list)); const bc = $('.kx-barcard', root); const nb = barCard(list); bc.replaceWith(nb); rerenderTable(); setTimeout(() => drawMap(list), 0); }
  function rerenderTable() { const old = $('.kx-proj', root)?.closest('.kx-card'); if (old) old.replaceWith(tableCard(rows())); if (st.hi) hilite(st.hi); }
  root && null;
  document.addEventListener('mouseover', e => { if (!root) return; const tr = e.target.closest && e.target.closest('tr[data-kx-pid]'); if (tr && root.contains(tr)) hilite(tr.dataset.kxPid); });

  window.KcnExplorer = {build, ready: () => !!X};
})();
