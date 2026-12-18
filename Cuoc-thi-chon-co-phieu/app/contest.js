/* Cuộc thi chọn cổ phiếu — trang tĩnh chỉ đọc (vanilla JS, Chart.js CDN).
   Đọc ../data/competition/index.json rồi <view>.json (schema 1, xem competition_engine/DESIGN.md).
   Chọn cuộc thi bằng ?c=<id> (mặc định mục đầu index). ?base=<thư mục con> đọc ../data/competition/<thư mục con>/ (thử fixture, vd ?base=_mock).
   QUY TẮC: backend là nguồn chân lý. UI KHÔNG tính lại metric, rank, return; chỉ sắp xếp, lọc, gom nhóm hiển thị (histogram) và định dạng.
   Giá trị null hiển thị "—" kèm lý do (không bao giờ 0). Mọi chuỗi từ dữ liệu đi qua esc(). Không có thao tác ghi (site tĩnh). */
(() => {
  'use strict';
  if (window.__ccContest) return;
  window.__ccContest = true;

  // ---------- định dạng & an toàn ----------
  const VN = 'vi-VN';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const isNum = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, min = 0, max = 2) => v.toLocaleString(VN, {minimumFractionDigits: min, maximumFractionDigits: max});
  const sgn = v => (v > 0 ? '+' : '');
  const fmtPct = (f, d = 2, signed = true) => (isNum(f) ? (signed ? sgn(f) : '') + nf(f * 100, d, d) + '%' : null);
  const fmtPP = (v, d = 2) => (isNum(v) ? sgn(v) + nf(v, d, d) + ' pp' : null);
  const fmtPrice = v => (isNum(v) ? nf(v, 0, 2) : null);
  const fmtInt = v => (isNum(v) ? nf(v, 0, 0) : null);
  const fmtDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : null; };
  const fmtDT = s => { const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(s || '')); return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : fmtDate(s); };
  const shortDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? `${m[3]}/${m[2]}` : String(s || ''); };
  const cls = v => (isNum(v) ? (v > 0 ? 'cc-pos' : v < 0 ? 'cc-neg' : '') : '');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const na = why => `<span class="cc-na" title="${esc(why || 'Chưa có dữ liệu')}" aria-label="Không có dữ liệu: ${esc(why || 'Chưa có dữ liệu')}">—</span>`;
  const numCell = (v, fmt, why, withCls) => (isNum(v) ? `<span class="cc-n ${withCls ? cls(v) : ''}">${esc(fmt(v))}</span>` : na(why));
  const trunc = (s, n = 10) => { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; };

  // ---------- nhãn ----------
  const ST = {
    VALID: ['Hợp lệ', 'ok'], STALE_PROVISIONAL: ['Giá cũ · tạm tính', 'warn'], PENDING: ['Chờ vào lệnh', 'mute'],
    REVIEW_REQUIRED: ['Cần xem xét', 'err'], INELIGIBLE: ['Không đủ điều kiện', 'mute'], WITHDRAWN: ['Đã rút', 'mute'],
    DISQUALIFIED: ['Bị loại', 'err'], PROVISIONAL: ['Tạm tính', 'warn'], OFFICIAL: ['Official', 'ok']
  };
  const MUTED = new Set(['PENDING', 'REVIEW_REQUIRED', 'INELIGIBLE', 'WITHDRAWN', 'DISQUALIFIED']);
  const STATUS_WHY = {
    VALID: 'Chưa có dữ liệu', STALE_PROVISIONAL: 'Giá cũ: chỉ tạm tính, chưa vào xếp hạng official', PENDING: 'Chưa tới phiên vào lệnh',
    REVIEW_REQUIRED: 'Cần admin xem xét trước khi tính', INELIGIBLE: 'Không đủ điều kiện tham gia', WITHDRAWN: 'Pick đã rút', DISQUALIFIED: 'Pick bị loại'
  };
  const METRIC_LABEL = {
    RAW_RETURN: 'Lợi suất cổ phiếu (%)', EXCESS_RETURN_PPT: 'Vượt trội so với benchmark (điểm %, pp)', RELATIVE_RETURN: 'Lợi suất tương đối so với benchmark (%)'
  };
  const BASIS_LABEL = {PRICE_RETURN: 'Lợi suất giá (không cộng cổ tức tiền mặt)', TOTAL_RETURN: 'Tổng lợi suất (gồm cổ tức)'};
  const BENCH_BASIS = {PRICE: 'Chỉ số giá', TOTAL_RETURN: 'Chỉ số tổng lợi suất'};
  const ENTRY_LABEL = {SAME_DAY_CLOSE: 'Giá đóng cửa cùng ngày nộp', NEXT_SESSION_CLOSE: 'Giá đóng cửa phiên kế tiếp sau ngày nộp'};
  const AGG_LABEL = {EQUAL_WEIGHT_PER_PICK: 'Trung bình đều theo pick', ONE_PICK_PER_MEMBER: 'Mỗi thành viên một pick'};
  const DIV_LABEL = {CASH_HELD: 'Giữ cổ tức tiền mặt', REINVEST: 'Tái đầu tư cổ tức'};
  const ACTION_LABEL = {
    CASH_DIVIDEND: 'Cổ tức tiền mặt', STOCK_SPLIT: 'Chia tách cổ phiếu', BONUS_SHARES: 'Cổ phiếu thưởng', STOCK_DIVIDEND: 'Cổ tức bằng cổ phiếu',
    RIGHTS: 'Quyền mua', SPINOFF: 'Tách công ty', DELISTING: 'Hủy niêm yết', MERGER: 'Sáp nhập'
  };
  const TERM_LABEL = {cash_per_share: 'Tiền mặt/cp (VND)', share_multiplier: 'Hệ số số cp', ratio: 'Tỷ lệ', price: 'Giá (VND)'};
  const SEV = {error: ['Lỗi', 'err'], warning: ['Cảnh báo', 'warn'], info: ['Thông tin', 'mute']};
  const TABS = [
    ['overview', 'Tổng quan'], ['leaderboard', 'Bảng xếp hạng'], ['analytics', 'Phân tích hiệu suất'],
    ['details', 'Thành viên & Pick'], ['admin', 'Dữ liệu & Chất lượng']
  ];
  const MAX_SEL = 6;

  const chip = (text, kind, title) => `<span class="cc-chip cc-chip-${kind || 'mute'}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`;
  const statusChip = st => { const m = ST[st] || [st || '—', 'mute']; return chip(m[0], m[1], st); };

  // ---------- trạng thái ----------
  const root = document.getElementById('cc-root');
  let IDX = null, V = null, BASE = '', ENTRY = null;
  const S = {
    tab: 'overview', lbMode: 'picks', sort: {picks: {k: 'rank', d: 1}, members: {k: 'rank', d: 1}},
    f: {q: '', status: '', member: '', exchange: ''}, scY: 'return',
    an: {mode: 'stock', sel: null, color: {}, member: '', q: '', from: '', to: '', rank: 'picks'},
    dm: '', dp: ''
  };
  const charts = {};
  let byPick = new Map(), byMember = new Map();

  // ---------- tải dữ liệu ----------
  const params = new URLSearchParams(location.search);
  const sub = (params.get('base') || '').replace(/[^A-Za-z0-9_-]/g, '');
  const baseUrl = new URL('../data/competition/' + (sub ? sub + '/' : ''), location.href);

  async function getJson(url) {
    let res;
    try { res = await fetch(url, {cache: 'no-cache'}); } catch (e) { throw {code: 'network', message: 'Không tải được tệp (mạng hoặc mở trang bằng file://; cần chạy qua máy chủ web).', url}; }
    if (!res.ok) throw {code: res.status === 404 ? 'notfound' : 'http', status: res.status, message: `Máy chủ trả về HTTP ${res.status}.`, url};
    try { return await res.json(); } catch (e) { throw {code: 'parse', message: 'Tệp không phải JSON hợp lệ.', url}; }
  }

  function fatal(title, detail, hint) {
    destroyCharts();
    root.innerHTML = `<section class="card cc-card cc-fatal" role="alert"><h1 class="cc-h1">${esc(title)}</h1><p>${esc(detail)}</p>${hint ? `<p class="cc-muted">${hint}</p>` : ''}</section>`;
  }
  const cliHint = 'Dữ liệu thật do pipeline sinh: <code>python -m competition_engine publish --out data/competition</code> (xem tab Dữ liệu &amp; Chất lượng sau khi có dữ liệu).';

  async function boot() {
    try {
      IDX = await getJson(new URL('index.json', baseUrl));
    } catch (e) {
      const nodata = e.code === 'notfound';
      return fatal(nodata ? 'Chưa có dữ liệu thật' : 'Không tải được danh sách cuộc thi',
        nodata ? 'Chưa có cuộc thi nào được công bố: không tìm thấy data/competition/index.json. Trang không dựng số liệu thay thế.' : `${e.message} (${e.url ? e.url.pathname || e.url : ''})`, cliHint);
    }
    const list = IDX && Array.isArray(IDX.competitions) ? IDX.competitions : null;
    if (!list || IDX.schema !== 1) {
      return fatal('Định dạng index.json không hợp lệ', IDX && IDX.schema !== 1 ? `Giao diện hỗ trợ schema 1, tệp ghi schema ${IDX && IDX.schema}.` : 'Thiếu mảng competitions.', cliHint);
    }
    if (!list.length) return fatal('Chưa có dữ liệu thật', 'index.json chưa liệt kê cuộc thi nào.', cliHint);
    const want = params.get('c');
    ENTRY = want ? list.find(c => c.id === want) : list[0];
    if (!ENTRY) {
      const links = list.map(c => `<a href="${esc(selfUrl(c.id))}">${esc(c.name || c.id)}</a>`).join(' · ');
      return fatal('Không tìm thấy cuộc thi', `Không có cuộc thi "${want}" trong index.json.`, `Cuộc thi hiện có: ${links}`);
    }
    try {
      V = await getJson(new URL(ENTRY.view || (ENTRY.id + '/view.json'), new URL('index.json', baseUrl)));
    } catch (e) {
      return fatal('Không tải được dữ liệu cuộc thi', `${e.message} (${ENTRY.name || ENTRY.id})`, 'Không hiển thị số cũ hoặc số của cuộc thi khác.');
    }
    if (!V || V.schema !== 1 || !V.competition || !Array.isArray(V.picks) || !Array.isArray(V.members)) {
      return fatal('Định dạng view.json không hợp lệ', V && V.schema !== 1 ? `Giao diện hỗ trợ schema 1, tệp ghi schema ${V && V.schema}.` : 'Thiếu competition, picks hoặc members.', '');
    }
    V.series = V.series || {}; V.rank_history = V.rank_history || []; V.benchmark_series = V.benchmark_series || [];
    V.rules = V.rules || {}; V.run = V.run || {}; V.summary = V.summary || {}; V.data_quality = V.data_quality || {}; V.snapshots = V.snapshots || [];
    byPick = new Map(V.picks.map(p => [p.pick_id, p])); byMember = new Map(V.members.map(m => [m.member_id, m]));
    document.title = `${V.competition.name || 'Cuộc thi chọn cổ phiếu'}${V.demo ? ' [DEMO]' : ''} · FinSuccess Research`;
    parseHash();
    render();
  }
  const selfUrl = id => { const u = new URL(location.href); u.searchParams.set('c', id); u.hash = ''; return u.pathname + u.search; };

  // ---------- trạng thái chạy / banner ----------
  function runState() {
    const r = V.run, st = String((V.competition.status || '')).toUpperCase();
    if (r.is_official === true) {
      return {k: 'OFFICIAL', label: 'OFFICIAL', text: 'Kết quả chính thức, đã khóa' + (r.snapshot_id ? ` · snapshot ${r.snapshot_id}` : '') + (r.manifest_hash ? ` · manifest ${trunc(r.manifest_hash, 12)}` : '')};
    }
    if (st === 'DRAFT') return {k: 'DRAFT', label: 'DRAFT', text: 'Bản nháp: chưa công bố, số liệu có thể thay đổi, không phải kết quả chính thức.'};
    if (st === 'REVIEW') return {k: 'REVIEW', label: 'REVIEW', text: 'Đang rà soát trước khi khóa: chưa phải kết quả chính thức.'};
    return {k: 'PROVISIONAL', label: 'PROVISIONAL', text: 'Kết quả tạm tính: chưa khóa, chưa phải kết quả chính thức.' + (st === 'FINALIZED' ? ' (Trạng thái cuộc thi ghi FINALIZED nhưng lần chạy này chưa có snapshot official.)' : '')};
  }
  const rk = () => V.rules.ranking_metric;
  const mScale = () => (rk() === 'EXCESS_RETURN_PPT' ? 1 : 100);
  const mUnit = () => (rk() === 'EXCESS_RETURN_PPT' ? ' pp' : '%');
  const fmtMetric = v => (isNum(v) ? sgn(v) + nf(v * mScale(), 2, 2) + mUnit() : null);

  // ---------- khung trang ----------
  function render() {
    const c = V.competition, rs = runState(), list = IDX.competitions;
    const sel = list.length > 1
      ? `<label class="cc-pick-c"><span class="cc-sr">Chọn cuộc thi</span><select id="cc-csel" aria-label="Chọn cuộc thi">${list.map(x => `<option value="${esc(x.id)}"${x.id === ENTRY.id ? ' selected' : ''}>${esc(x.name || x.id)}${x.demo ? ' [DEMO]' : ''}</option>`).join('')}</select></label>` : '';
    root.innerHTML = `
      <div class="cc-title"><h1 class="cc-h1">${esc(c.name || 'Cuộc thi chọn cổ phiếu')}</h1>${V.demo ? chip('DEMO', 'demo', 'Dữ liệu minh họa') : ''}${sel}</div>
      <div class="cc-banner cc-banner-${rs.k}" role="status"><b class="cc-banner-k">${esc(rs.label)}</b><span>${esc(rs.text)}</span></div>
      ${V.demo ? '<div class="cc-demo" role="note"><b>DỮ LIỆU DEMO.</b> Mã AAA, BBB… và giá là dữ liệu tổng hợp để minh họa giao diện, không phải kết quả thật của thành viên nào.</div>' : ''}
      <nav class="cc-tabs" role="tablist" aria-label="Các mục của cuộc thi">${TABS.map(([k, l]) => `<button type="button" role="tab" class="cc-tab" id="cc-t-${k}" data-tab="${k}" aria-controls="cc-p-${k}" aria-selected="false" tabindex="-1">${esc(l)}</button>`).join('')}</nav>
      ${TABS.map(([k]) => `<section class="cc-panel" role="tabpanel" id="cc-p-${k}" aria-labelledby="cc-t-${k}" tabindex="0" hidden></section>`).join('')}`;
    const cs = document.getElementById('cc-csel');
    if (cs) cs.addEventListener('change', () => { location.href = selfUrl(cs.value); });
    showTab(S.tab, true);
  }

  function showTab(tab, noHash) {
    if (!TABS.some(t => t[0] === tab)) tab = 'overview';
    S.tab = tab;
    TABS.forEach(([k]) => {
      const b = document.getElementById('cc-t-' + k), p = document.getElementById('cc-p-' + k);
      const on = k === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; p.hidden = !on;
    });
    destroyCharts();
    ({overview: renderOverview, leaderboard: renderLeaderboard, analytics: renderAnalytics, details: renderDetails, admin: renderAdmin})[tab]();
    if (!noHash) setHash();
  }
  function setHash() {
    const p = new URLSearchParams(); p.set('tab', S.tab);
    if (S.tab === 'details') { if (S.dm) p.set('m', S.dm); if (S.dp) p.set('p', S.dp); }
    try { history.replaceState(null, '', location.pathname + location.search + '#' + p.toString()); } catch (e) { /* bỏ qua */ }
  }
  function parseHash() {
    const p = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (TABS.some(t => t[0] === p.get('tab'))) S.tab = p.get('tab');
    if (p.get('m') && byMember.has(p.get('m'))) S.dm = p.get('m');
    if (p.get('p') && byPick.has(p.get('p'))) { S.dp = p.get('p'); S.dm = byPick.get(S.dp).member_id; }
  }
  window.addEventListener('hashchange', () => { if (V) { parseHash(); showTab(S.tab, true); } });

  // ---------- chart: tiện ích ----------
  const dark = () => document.documentElement.dataset.theme === 'dark';
  function T() {
    return dark()
      ? {ink: '#F3F5FF', muted: '#A9B1D6', grid: 'rgba(169,177,214,.14)', axis: '#2A2A2A', pos: '#4FD69C', neg: '#FF7A8A', single: '#8FB0FF', bench: '#A3A3A3', tipBg: '#1F1F1F',
        pal: ['#8FB0FF', '#59C5C8', '#D2559A', '#FFD45D', '#B3BDE8', '#A3A3A3']}
      : {ink: '#303540', muted: '#596272', grid: 'rgba(89,98,114,.14)', axis: '#DCE1E9', pos: '#2B8E91', neg: '#B3303F', single: '#1D2678', bench: '#7A8499', tipBg: '#1D2678',
        pal: ['#1D2678', '#59C5C8', '#861C52', '#D9A400', '#6171C5', '#7A8499']};
  }
  function destroyCharts() { Object.keys(charts).forEach(k => { try { charts[k].destroy(); } catch (e) { /* bỏ qua */ } delete charts[k]; }); }
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const refLine = {
    id: 'ccRef',
    afterDatasetsDraw(ch, a, o) {
      if (!o || !o.axis) return;
      const s = ch.scales[o.axis]; if (!s) return;
      const px = s.getPixelForValue(o.value || 0), A = ch.chartArea;
      if (!Number.isFinite(px)) return;
      const ctx = ch.ctx; ctx.save(); ctx.strokeStyle = o.color || '#888'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]); ctx.beginPath();
      if (o.axis === 'y') { if (px < A.top || px > A.bottom) { ctx.restore(); return; } ctx.moveTo(A.left, px); ctx.lineTo(A.right, px); }
      else { if (px < A.left || px > A.right) { ctx.restore(); return; } ctx.moveTo(px, A.top); ctx.lineTo(px, A.bottom); }
      ctx.stroke(); ctx.restore();
    }
  };
  function baseOpts(t, extra) {
    const o = {
      responsive: true, maintainAspectRatio: false, animation: reduced() ? false : {duration: 250},
      plugins: {
        legend: {labels: {color: t.ink, boxWidth: 12, boxHeight: 12, usePointStyle: false, font: {size: 12}}},
        tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, boxPadding: 4}
      }
    };
    return Object.assign(o, extra || {});
  }
  const axis = (t, title, extra) => Object.assign({
    grid: {color: t.grid}, border: {color: t.axis}, ticks: {color: t.ink, font: {size: 12}},
    title: title ? {display: true, text: title, color: t.muted, font: {size: 12}} : {display: false}
  }, extra || {});
  function drawChart(id, cfg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (!window.Chart) { el.closest('.cc-chart').innerHTML = '<p class="cc-gap">Không tải được thư viện Chart.js (CDN). Bảng số liệu vẫn dùng được ở tab Bảng xếp hạng.</p>'; return; }
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(el, cfg);
  }
  function chartCard(id, title, sub, opts) {
    opts = opts || {};
    return `<article class="card cc-card${opts.wide ? ' cc-wide' : ''}" data-cc-chart="${esc(id)}">
      <div class="cc-card-head"><h3 class="cc-h3">${esc(title)}</h3>${opts.ctl || ''}</div>
      ${sub ? `<p class="cc-sub">${sub}</p>` : ''}
      <div class="cc-chart" style="height:${opts.h || 300}px">${opts.empty ? `<p class="cc-empty">${esc(opts.empty)}</p>` : `<canvas id="${esc(id)}" role="img" aria-label="${esc(opts.aria || title)}"></canvas>`}</div>
      ${opts.foot ? `<p class="cc-foot">${opts.foot}</p>` : ''}</article>`;
  }
  const seg = (act, cur, items) => `<div class="cc-seg" role="group" aria-label="Chế độ">${items.map(([v, l]) => `<button type="button" data-act="${act}" data-v="${esc(v)}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</div>`;
  const srcFoot = () => `Nguồn: ${V.demo ? 'dữ liệu DEMO tổng hợp · ' : ''}${esc((V.data_quality.sources || []).map(s => s.label).join(' · ') || 'view.json')} · lần chạy ${esc(V.run.run_id || '—')} · as-of ${esc(fmtDate(V.run.effective_as_of) || '—')}`;

  // ---------- tab 1: Tổng quan ----------
  function fact(label, valHtml, extra) { return `<div class="cc-fact"><span>${esc(label)}</span><b>${valHtml}</b>${extra ? `<small>${extra}</small>` : ''}</div>`; }
  const tieCounts = () => { const m = new Map(); V.picks.forEach(p => { if (p.official && isNum(p.rank)) m.set(p.rank, (m.get(p.rank) || 0) + 1); }); return m; };

  function renderOverview() {
    const c = V.competition, r = V.run, s = V.summary, ru = V.rules, el = document.getElementById('cc-p-overview');
    const reqDiff = r.requested_as_of && r.effective_as_of && r.requested_as_of !== r.effective_as_of;
    const dqc = V.data_quality.coverage || {};
    const kp = (l, v, sb) => `<div class="cc-kpi"><span class="cc-kpi-l">${esc(l)}</span><b class="cc-kpi-v">${v}</b>${sb ? `<small>${sb}</small>` : ''}</div>`;
    const kpis = [
      kp('Thành viên', isNum(s.members) ? esc(fmtInt(s.members)) : na()),
      kp('Pick', isNum(s.picks) ? esc(fmtInt(s.picks)) : na(), `${esc(fmtInt(s.valid) ?? '—')} hợp lệ · ${esc(fmtInt(s.stale_provisional) ?? '—')} giá cũ · ${esc(fmtInt(s.pending) ?? '—')} chờ · ${esc(fmtInt(s.review_required) ?? '—')} xem xét · ${esc(fmtInt(s.ineligible) ?? '—')} loại`),
      kp('Lợi suất TB (pick hợp lệ)', isNum(s.mean_return) ? `<span class="${cls(s.mean_return)}">${esc(fmtPct(s.mean_return))}</span>` : na('Chưa tính được'), isNum(s.median_return) ? `Trung vị ${esc(fmtPct(s.median_return))}` : ''),
      kp('% pick vượt benchmark', isNum(s.pct_beating_benchmark) ? esc(fmtPct(s.pct_beating_benchmark, 0, false)) : na('Chưa tính được'), 'Trên pick hợp lệ có benchmark'),
      kp('Độ phủ dữ liệu', isNum(s.coverage) ? esc(fmtPct(s.coverage, 0, false)) : na('Chưa tính được'), isNum(dqc.available) && isNum(dqc.requested) ? `${esc(fmtInt(dqc.available))}/${esc(fmtInt(dqc.requested))} chuỗi giá có dữ liệu` : '')
    ].join('');
    const top = topRows();
    el.innerHTML = `
      <section class="card cc-card cc-facts" aria-label="Thông tin cuộc thi">
        ${fact('Hạn cuối cuộc thi', esc(fmtDate(c.end_date) || '—'))}
        ${fact('Ngày kết quả (as-of)', esc(fmtDate(r.effective_as_of) || '—'), reqDiff ? `Yêu cầu ${esc(fmtDate(r.requested_as_of))}; dùng phiên giá ${esc(fmtDate(r.price_session) || fmtDate(r.effective_as_of))}` : `Phiên giá ${esc(fmtDate(r.price_session) || '—')}`)}
        ${fact('Tiêu chí xếp hạng', esc(METRIC_LABEL[ru.ranking_metric] || ru.ranking_metric || '—'), `Đồng hạng: ${esc(ru.tie_policy === 'DENSE_RANK' ? 'cùng hạng, không bỏ số' : ru.tie_policy || '—')} · làm tròn ${esc(ru.official_precision ?? '—')} chữ số`)}
        ${fact('Cơ sở lợi suất', esc(BASIS_LABEL[ru.return_basis] || ru.return_basis || '—'), `Benchmark ${esc(c.benchmark_id || '—')} (${esc(BENCH_BASIS[ru.benchmark_basis] || ru.benchmark_basis || '—')})`)}
        ${fact('Giá vào lệnh', esc(ENTRY_LABEL[ru.entry_policy] || ru.entry_policy || '—'), `Bộ quy tắc ${esc(ru.version || '—')} (${esc(ru.status || '—')})`)}
      </section>
      <section class="cc-kpis" aria-label="Chỉ số chính">${kpis}</section>
      <div class="cc-grid">
        ${chartCard('cc-ch-top', 'Top pick theo tiêu chí chính thức', `Xếp theo Rank; thanh = ${esc(METRIC_LABEL[ru.ranking_metric] || 'metric xếp hạng')}. Đồng hạng đánh dấu "=" và chia sẻ cùng số hạng.`,
          {h: Math.max(230, top.length * 30 + 70), empty: top.length ? '' : 'Chưa có pick nào đủ điều kiện xếp hạng official.', foot: srcFoot(),
            aria: 'Biểu đồ cột ngang top pick: ' + top.slice(0, 5).map(p => `hạng ${p.rank} ${p.ticker} ${fmtMetric(p.metric_value)}`).join('; ')})}
        ${chartCard('cc-ch-sc', 'Số phiên giữ và hiệu suất', 'Mỗi chấm là một pick có đủ số. Chấm đặc: official; chấm rỗng: tạm tính / đang xem xét. Đường đứt là mốc 0.',
          {h: 330, ctl: seg('scy', S.scY, [['return', 'Lợi suất CP'], ['excess', 'Vượt trội (pp)']]), foot: srcFoot(),
            empty: scatterPts().length ? '' : 'Chưa có pick nào có đủ số phiên giữ và lợi suất.', aria: 'Biểu đồ phân tán số phiên giữ so với hiệu suất'})}
        ${chartCard('cc-ch-hist', 'Phân phối lợi suất pick hợp lệ', `Số pick theo khoảng lợi suất cổ phiếu${isNum(V.summary.median_return) ? `; trung vị ${esc(fmtPct(V.summary.median_return))}` : ''}.`,
          {h: 280, empty: V.picks.some(p => p.official && isNum(p.stock_return)) ? '' : 'Chưa có pick hợp lệ để dựng phân phối.', foot: srcFoot(), aria: 'Biểu đồ cột phân phối lợi suất pick hợp lệ'})}
        <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Thay đổi hạng gần đây</h3></div>${rankChanges()}</article>
      </div>`;
    drawTop(top); drawScatter(); drawHist();
  }

  function topRows() {
    return V.picks.filter(p => p.official && isNum(p.rank) && isNum(p.metric_value)).sort((a, b) => a.rank - b.rank || b.metric_value - a.metric_value).slice(0, 15);
  }
  function pickLine(p) {
    const out = [`Hạng: ${isNum(p.rank) ? p.rank : '—'}`, `Metric: ${fmtMetric(p.metric_value) || '—'}`];
    out.push(`Lợi suất CP: ${fmtPct(p.stock_return) || '—'}`, `Lợi suất benchmark: ${fmtPct(p.benchmark_return) || '—'}`, `Vượt trội: ${fmtPP(p.excess_pp) || '—'}`);
    return out;
  }
  function drawTop(rows) {
    if (!rows.length) return;
    const t = T(), ties = tieCounts();
    drawChart('cc-ch-top', {
      type: 'bar', plugins: [refLine],
      data: {labels: rows.map(p => `#${p.rank}${ties.get(p.rank) > 1 ? '=' : ''} ${p.ticker}`), datasets: [{label: 'Metric xếp hạng', data: rows.map(p => p.metric_value * mScale()), backgroundColor: rows.map(p => (p.metric_value >= 0 ? t.pos : t.neg)), borderRadius: 3, maxBarThickness: 22}]},
      options: baseOpts(t, {
        indexAxis: 'y',
        scales: {x: axis(t, METRIC_LABEL[rk()] || 'Metric', {ticks: {color: t.ink, font: {size: 12}, callback: v => nf(v, 0, 1)}}), y: axis(t, '', {grid: {display: false}, ticks: {color: t.ink, font: {size: 12}, autoSkip: false}})},
        plugins: {
          legend: {display: false}, ccRef: {axis: 'x', value: 0, color: t.muted},
          tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, callbacks: {
            title: c => { const p = rows[c[0].dataIndex]; return `${p.ticker} · ${p.member_name}`; },
            label: c => pickLine(rows[c.dataIndex]),
            afterBody: c => { const p = rows[c[0].dataIndex], n = ties.get(p.rank); return n > 1 ? [`Đồng hạng ${n} pick (cùng hạng ${p.rank})`] : []; }
          }}
        }
      })
    });
  }

  function scatterPts() {
    return V.picks.filter(p => isNum(p.holding_sessions) && isNum(S.scY === 'excess' ? p.excess_pp : p.stock_return));
  }
  function drawScatter() {
    const pts = scatterPts(); if (!pts.length) return;
    const t = T(), ex = S.scY === 'excess', yv = p => (ex ? p.excess_pp : p.stock_return * 100);
    drawChart('cc-ch-sc', {
      type: 'scatter', plugins: [refLine],
      data: {datasets: [{label: 'Pick', data: pts.map(p => ({x: p.holding_sessions, y: yv(p)})),
        pointRadius: 6, pointHoverRadius: 8, borderWidth: 2,
        borderColor: pts.map(p => (yv(p) >= 0 ? t.pos : t.neg)), backgroundColor: pts.map(p => (p.official ? (yv(p) >= 0 ? t.pos : t.neg) : 'rgba(0,0,0,0)'))}]},
      options: baseOpts(t, {
        scales: {x: axis(t, 'Số phiên giữ', {beginAtZero: true, ticks: {color: t.ink, font: {size: 12}, precision: 0}}), y: axis(t, ex ? 'Vượt trội so với benchmark (pp)' : 'Lợi suất cổ phiếu (%)', {grace: '8%', ticks: {color: t.ink, font: {size: 12}, callback: v => nf(v, 0, 1)}})},
        plugins: {legend: {display: false}, ccRef: {axis: 'y', value: 0, color: t.muted},
          tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, callbacks: {
            title: c => { const p = pts[c[0].dataIndex]; return `${p.ticker} · ${p.member_name}`; },
            label: c => { const p = pts[c.dataIndex]; return [`Ngày vào: ${fmtDate(p.entry_session) || '—'}`, `Giữ: ${p.holding_sessions} phiên`, ex ? `Vượt trội: ${fmtPP(p.excess_pp)}` : `Lợi suất CP: ${fmtPct(p.stock_return)}`, `Trạng thái: ${(ST[p.status] || [p.status])[0]}`]; }
          }}}
      })
    });
  }

  function histBins(vals) {
    const min = Math.min(...vals), max = Math.max(...vals);
    const steps = [0.005, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.5];
    const w = steps.find(s => Math.ceil((max - Math.floor(min / s) * s) / s + 1e-9) <= 10) || 1;
    const lo = Math.floor(min / w + 1e-9) * w, n = Math.max(1, Math.ceil((max - lo) / w + 1e-9));
    const bins = Array.from({length: n}, (_, i) => ({lo: lo + i * w, hi: lo + (i + 1) * w, n: 0}));
    vals.forEach(v => { const i = Math.min(n - 1, Math.max(0, Math.floor((v - lo) / w + 1e-9))); bins[i].n++; });
    return {bins, dec: Math.abs(w * 100 - Math.round(w * 100)) < 1e-9 ? 0 : 1};
  }
  function drawHist() {
    const vals = V.picks.filter(p => p.official && isNum(p.stock_return)).map(p => p.stock_return);
    if (!vals.length) return;
    const t = T(), {bins, dec} = histBins(vals), f = x => nf(x * 100, dec, dec);
    drawChart('cc-ch-hist', {
      type: 'bar',
      data: {labels: bins.map(b => `${f(b.lo)}% … ${f(b.hi)}%`), datasets: [{label: 'Số pick', data: bins.map(b => b.n), backgroundColor: bins.map(b => ((b.lo + b.hi) / 2 >= 0 ? t.pos : t.neg)), borderRadius: 3, maxBarThickness: 48}]},
      options: baseOpts(t, {
        scales: {x: axis(t, 'Khoảng lợi suất cổ phiếu', {grid: {display: false}, ticks: {color: t.ink, font: {size: 11}, maxRotation: 40}}), y: axis(t, 'Số pick', {beginAtZero: true, ticks: {color: t.ink, font: {size: 12}, precision: 0, stepSize: 1}})},
        plugins: {legend: {display: false}, tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10}}
      })
    });
  }

  function rankChanges() {
    const h = V.rank_history || [];
    if (h.length < 2) return '<p class="cc-empty">Chưa có snapshot lịch sử để so sánh hạng (cần ít nhất 2 mốc as-of).</p>';
    const a = h[h.length - 2], b = h[h.length - 1], rows = [];
    Object.keys(b.picks || {}).forEach(id => {
      const p = byPick.get(id), now = b.picks[id], prev = (a.picks || {})[id];
      if (!p || !isNum(now)) return;
      rows.push({p, now, prev: isNum(prev) ? prev : null, d: isNum(prev) ? prev - now : null});
    });
    rows.sort((x, y) => (Math.abs(y.d ?? 0) - Math.abs(x.d ?? 0)) || x.now - y.now);
    const body = rows.slice(0, 10).map(r => `<tr><td><button type="button" class="cc-link" data-act="openpick" data-id="${esc(r.p.pick_id)}">${esc(r.p.ticker)}</button> <small>${esc(r.p.member_name)}</small></td>
      <td class="num">${r.prev == null ? na('Chưa có hạng ở mốc trước (chưa vào lệnh hoặc chưa đủ điều kiện)') : esc(r.prev)}</td><td class="num">${esc(r.now)}</td>
      <td class="num">${r.d == null ? na('Mới có hạng') : `<span class="${r.d > 0 ? 'cc-pos' : r.d < 0 ? 'cc-neg' : ''}">${r.d > 0 ? '▲ ' + r.d : r.d < 0 ? '▼ ' + (-r.d) : '='}</span>`}</td></tr>`).join('');
    return `<p class="cc-sub">So hạng giữa hai mốc ${esc(fmtDate(a.as_of))} và ${esc(fmtDate(b.as_of))} (snapshot lưu sẵn; mới/chưa có hạng ghi "—").</p>
      <div class="cc-tblwrap"><table class="cc-t"><caption class="cc-sr">Thay đổi hạng pick giữa hai snapshot</caption><thead><tr><th scope="col">Pick</th><th scope="col" class="num">Trước</th><th scope="col" class="num">Nay</th><th scope="col" class="num">Đổi</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }

  // ---------- tab 2: Bảng xếp hạng ----------
  const why = (p, f) => (p.unavailable && p.unavailable[f]) || STATUS_WHY[p.status] || 'Chưa có dữ liệu';
  const pcell = (p, f, fmt, wc) => numCell(p[f], fmt, why(p, f), wc);
  function rankCell(p, ties) {
    if (!isNum(p.rank)) return na(why(p, 'metric_value'));
    return `<span class="cc-n cc-rank">${esc(p.rank)}</span>${ties.get(p.rank) > 1 ? '<span class="cc-tie" title="Đồng hạng: các pick cùng điểm giữ cùng số hạng">=</span>' : ''}`;
  }
  const dcell = (p, f) => (fmtDate(p[f]) ? `<span class="cc-n">${esc(fmtDate(p[f]))}</span>` : na(why(p, f)));
  const PCOLS = [
    {k: 'rank', h: 'Rank', num: 1, v: p => p.rank, c: (p, t) => rankCell(p, t)},
    {k: 'member', h: 'Thành viên', v: p => p.member_name, c: p => esc(p.member_name)},
    {k: 'ticker', h: 'Mã', v: p => p.ticker, c: p => `<button type="button" class="cc-link" data-act="openpick" data-id="${esc(p.pick_id)}">${esc(p.ticker)}</button>`},
    {k: 'exchange', h: 'Sàn', v: p => p.exchange, c: p => esc(p.exchange || '—')},
    {k: 'submission_date', h: 'Ngày nộp', v: p => p.submission_date, c: p => dcell(p, 'submission_date')},
    {k: 'entry_session', h: 'Ngày vào', v: p => p.entry_session, c: p => dcell(p, 'entry_session')},
    {k: 'entry_price', h: 'Giá vào', num: 1, v: p => p.entry_price, c: p => pcell(p, 'entry_price', fmtPrice)},
    {k: 'end_price', h: 'Giá cuối / hiện tại', num: 1, v: p => p.end_price, c: p => pcell(p, 'end_price', fmtPrice)},
    {k: 'valuation_session', h: 'Ngày định giá', v: p => p.valuation_session, c: p => dcell(p, 'valuation_session')},
    {k: 'holding_sessions', h: 'Số phiên giữ', num: 1, v: p => p.holding_sessions, c: p => pcell(p, 'holding_sessions', fmtInt)},
    {k: 'stock_return', h: 'Return CP', num: 1, v: p => p.stock_return, c: p => pcell(p, 'stock_return', v => fmtPct(v), true)},
    {k: 'benchmark_return', h: 'Return BM', num: 1, v: p => p.benchmark_return, c: p => pcell(p, 'benchmark_return', v => fmtPct(v), true)},
    {k: 'excess_pp', h: 'Vượt trội (pp)', num: 1, v: p => p.excess_pp, c: p => pcell(p, 'excess_pp', v => fmtPP(v), true)},
    {k: 'status', h: 'Trạng thái', v: p => p.status, c: p => statusChip(p.status) + flagBadge(p.flags)}
  ];
  const memName = id => (byMember.get(id) ? byMember.get(id).member_name : id);
  const tickOf = id => (byPick.get(id) ? byPick.get(id).ticker : null);
  const MCOLS = [
    {k: 'rank', h: 'Rank', num: 1, v: m => m.rank, c: (m, t) => (isNum(m.rank) ? `<span class="cc-n cc-rank">${esc(m.rank)}</span>${t.get(m.rank) > 1 ? '<span class="cc-tie" title="Đồng hạng">=</span>' : ''}` : na('Chưa có pick hợp lệ để xếp hạng'))},
    {k: 'member_name', h: 'Thành viên', v: m => m.member_name, c: m => `<button type="button" class="cc-link" data-act="openmember" data-id="${esc(m.member_id)}">${esc(m.member_name)}</button>`},
    {k: 'count_valid', h: 'Hợp lệ / Tổng', num: 1, v: m => m.count_valid, c: m => `<span class="cc-n">${esc(m.count_valid ?? '—')}/${esc(m.count_total ?? '—')}</span>${m.count_pending ? ` <small title="Chờ / giá cũ / cần xem xét">+${esc(m.count_pending)} chờ</small>` : ''}${m.count_excluded ? ` <small title="Loại / rút">${esc(m.count_excluded)} loại</small>` : ''}`},
    {k: 'raw_mean', h: 'Return TB', num: 1, v: m => m.raw_mean, c: m => numCell(m.raw_mean, v => fmtPct(v), 'Chưa có pick hợp lệ', true)},
    {k: 'excess_mean_pp', h: 'Vượt trội TB (pp)', num: 1, v: m => m.excess_mean_pp, c: m => numCell(m.excess_mean_pp, v => fmtPP(v), 'Chưa có pick hợp lệ', true)},
    {k: 'win_rate_vs_benchmark', h: 'Tỷ lệ thắng BM', num: 1, v: m => m.win_rate_vs_benchmark, c: m => numCell(m.win_rate_vs_benchmark, v => fmtPct(v, 0, false), 'Chưa có pick hợp lệ')},
    {k: 'best', h: 'Pick tốt nhất', v: m => tickOf(m.best_pick_id), c: m => (m.best_pick_id ? `<button type="button" class="cc-link" data-act="openpick" data-id="${esc(m.best_pick_id)}">${esc(tickOf(m.best_pick_id) || m.best_pick_id)}</button>` : na('Chưa có pick hợp lệ'))},
    {k: 'worst', h: 'Pick kém nhất', v: m => tickOf(m.worst_pick_id), c: m => (m.worst_pick_id ? `<button type="button" class="cc-link" data-act="openpick" data-id="${esc(m.worst_pick_id)}">${esc(tickOf(m.worst_pick_id) || m.worst_pick_id)}</button>` : na('Chưa có pick hợp lệ'))},
    {k: 'mean_holding_sessions', h: 'Phiên giữ TB', num: 1, v: m => m.mean_holding_sessions, c: m => numCell(m.mean_holding_sessions, v => nf(v, 1, 1), 'Chưa có pick hợp lệ')},
    {k: 'status', h: 'Trạng thái', v: m => m.status, c: m => statusChip(m.status) + flagBadge(m.flags)}
  ];
  function flagBadge(flags) {
    if (!Array.isArray(flags) || !flags.length) return '';
    const worst = flags.some(f => f.severity === 'error') ? 'err' : flags.some(f => f.severity === 'warning') ? 'warn' : 'mute';
    return ` <span class="cc-chip cc-chip-${worst} cc-flagbadge" title="${esc(flags.map(f => `[${f.code}] ${f.message}`).join('\n'))}">${flags.length} cờ</span>`;
  }

  function rowReason(p) {
    const parts = [];
    if (MUTED.has(p.status)) parts.push((ST[p.status] || [p.status])[0] + ': ' + ((p.unavailable && (p.unavailable.metric_value || p.unavailable.entry_price)) || p.entry_reason || STATUS_WHY[p.status] || ''));
    if (Array.isArray(p.flags)) p.flags.forEach(f => parts.push(`[${f.code}] ${f.message}`));
    return parts.join('\n');
  }
  function sortRows(rows, cols, st) {
    const col = cols.find(c => c.k === st.k) || cols[0], idx = new Map(rows.map((r, i) => [r, i]));
    return rows.slice().sort((a, b) => {
      const x = col.v(a), y = col.v(b), xn = x == null || x === '', yn = y == null || y === '';
      if (xn || yn) return xn && yn ? idx.get(a) - idx.get(b) : xn ? 1 : -1;
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'vi', {numeric: true});
      return (c * st.d) || (isNum(a.metric_value) && isNum(b.metric_value) && b.metric_value - a.metric_value) || idx.get(a) - idx.get(b);
    });
  }
  function filtered() {
    const f = S.f, q = norm(f.q);
    if (S.lbMode === 'picks') {
      return V.picks.filter(p => (!q || norm(p.ticker + ' ' + p.member_name).includes(q)) && (!f.status || p.status === f.status) && (!f.member || p.member_id === f.member) && (!f.exchange || p.exchange === f.exchange));
    }
    return V.members.filter(m => (!q || norm(m.member_name).includes(q)) && (!f.status || m.status === f.status) && (!f.member || m.member_id === f.member));
  }

  function renderLeaderboard() {
    const el = document.getElementById('cc-p-leaderboard'), isP = S.lbMode === 'picks';
    const sts = [...new Set((isP ? V.picks : V.members).map(x => x.status).filter(Boolean))];
    const exs = [...new Set(V.picks.map(p => p.exchange).filter(Boolean))].sort();
    el.innerHTML = `
      <div class="cc-lbhead">
        ${seg('lbmode', S.lbMode, [['picks', 'Pick'], ['members', 'Thành viên']])}
        ${V.run.is_official ? chip('KẾT QUẢ ĐÃ KHÓA', 'ok', 'Snapshot official đã khóa') : chip(runState().label + ' · chưa khóa', runState().k === 'DRAFT' ? 'mute' : 'warn')}
        <button type="button" class="cc-btn" data-act="csv">Xuất CSV (đang hiển thị)</button>
      </div>
      <div class="cc-filters">
        <label>Tìm<input type="search" id="cc-q" value="${esc(S.f.q)}" placeholder="${isP ? 'Mã hoặc thành viên' : 'Thành viên'}" autocomplete="off"></label>
        <label>Trạng thái<select id="cc-fs"><option value="">Tất cả</option>${sts.map(s => `<option value="${esc(s)}"${S.f.status === s ? ' selected' : ''}>${esc((ST[s] || [s])[0])}</option>`).join('')}</select></label>
        <label>Thành viên<select id="cc-fm"><option value="">Tất cả</option>${V.members.map(m => `<option value="${esc(m.member_id)}"${S.f.member === m.member_id ? ' selected' : ''}>${esc(m.member_name)}</option>`).join('')}</select></label>
        ${isP ? `<label>Sàn<select id="cc-fe"><option value="">Tất cả</option>${exs.map(s => `<option${S.f.exchange === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>` : ''}
        <button type="button" class="cc-btn cc-btn-ghost" data-act="clearf">Xóa lọc</button>
      </div>
      <p class="cc-sortnote" id="cc-sortnote" role="status"></p>
      <div id="cc-lbtable"></div>
      <p class="cc-foot">Cột Rank lấy nguyên từ kết quả của engine (đồng hạng cùng số). Sắp xếp theo cột khác, tìm kiếm và lọc chỉ đổi thứ tự/dòng hiển thị, không đổi hạng official. Dòng mờ: chờ vào lệnh, cần xem xét hoặc không đủ điều kiện, chưa tính vào xếp hạng official. Ngày kết quả cố định theo as-of ${esc(fmtDate(V.run.effective_as_of) || '—')}, không tự chạy theo giá hôm nay.</p>`;
    renderLbTable();
  }

  function renderLbTable() {
    const host = document.getElementById('cc-lbtable'); if (!host) return;
    const isP = S.lbMode === 'picks', cols = isP ? PCOLS : MCOLS, st = S.sort[S.lbMode];
    const rows = sortRows(filtered(), cols, st), total = (isP ? V.picks : V.members).length, ties = tieCounts();
    const mTies = new Map(); V.members.forEach(m => { if (isNum(m.rank)) mTies.set(m.rank, (mTies.get(m.rank) || 0) + 1); });
    const def = st.k === 'rank' && st.d === 1;
    const col = cols.find(c => c.k === st.k);
    const note = document.getElementById('cc-sortnote');
    if (note) note.innerHTML = (def ? 'Thứ tự: theo <b>Rank official</b> (mặc định). ' : `Thứ tự: theo cột <b>${esc(col ? col.h : st.k)}</b> (${st.d === 1 ? 'tăng' : 'giảm'}). Đây chỉ là cách sắp xếp, cột Rank vẫn là hạng official. <button type="button" class="cc-link" data-act="resetsort">Về thứ tự Rank</button> · `) + `Hiển thị ${rows.length}/${total} dòng.`;
    if (!rows.length) { host.innerHTML = `<p class="cc-empty">${total ? 'Không có dòng nào khớp bộ lọc.' : 'Chưa có dữ liệu để hiển thị.'}</p>`; return; }
    const th = cols.map(c => `<th scope="col" class="${c.num ? 'num' : ''}" aria-sort="${c.k === st.k ? (st.d === 1 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="cc-sort" data-act="sort" data-k="${c.k}">${esc(c.h)}<span aria-hidden="true">${c.k === st.k ? (st.d === 1 ? ' ▲' : ' ▼') : ''}</span></button></th>`).join('');
    const body = rows.map(r => {
      const muted = isP && MUTED.has(r.status), reason = isP ? rowReason(r) : '';
      return `<tr class="${muted ? 'cc-muted' : ''}${isP && r.status === 'STALE_PROVISIONAL' ? ' cc-prov' : ''}" ${isP ? `data-row-pick="${esc(r.pick_id)}"` : `data-row-member="${esc(r.member_id)}"`}${reason ? ` title="${esc(reason)}"` : ''}>${cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.c(r, isP ? ties : mTies)}</td>`).join('')}</tr>`;
    }).join('');
    host.innerHTML = `<div class="cc-tblwrap" tabindex="0" role="region" aria-label="${isP ? 'Bảng xếp hạng pick' : 'Bảng xếp hạng thành viên'}"><table class="cc-t cc-lb"><caption class="cc-sr">${isP ? 'Bảng xếp hạng pick' : 'Bảng xếp hạng thành viên'}, ${rows.length} dòng</caption><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  // ---------- xuất CSV (phía client, chỉ từ dữ liệu đã có) ----------
  function csvCell(v) {
    if (v == null) return '';
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    let s = String(v).replace(/\r\n|\r/g, '\n');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;       // chống formula injection (chỉ với chuỗi, số giữ nguyên)
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCsv() {
    const isP = S.lbMode === 'picks', rows = sortRows(filtered(), isP ? PCOLS : MCOLS, S.sort[S.lbMode]), r = V.run;
    const tail = ['competition_id', 'run_id', 'effective_as_of', 'is_official', 'demo'], tv = [V.competition.id, r.run_id, r.effective_as_of, r.is_official === true ? 'true' : 'false', V.demo ? 'true' : 'false'];
    let head, mapRow;
    if (isP) {
      head = ['rank', 'metric_value', 'member_id', 'member_name', 'ticker', 'exchange', 'submission_date', 'entry_session', 'entry_price', 'end_price', 'valuation_session', 'holding_sessions', 'stock_return', 'benchmark_return', 'excess_pp', 'status', 'flags', 'thesis'];
      mapRow = p => [p.rank, p.metric_value, p.member_id, p.member_name, p.ticker, p.exchange, p.submission_date, p.entry_session, p.entry_price, p.end_price, p.valuation_session, p.holding_sessions, p.stock_return, p.benchmark_return, p.excess_pp, p.status, (p.flags || []).map(f => f.code).join(';'), p.thesis];
    } else {
      head = ['rank', 'metric_value', 'member_id', 'member_name', 'count_total', 'count_valid', 'count_pending', 'count_excluded', 'raw_mean', 'excess_mean_pp', 'win_rate_vs_benchmark', 'best_pick_ticker', 'worst_pick_ticker', 'mean_holding_sessions', 'status'];
      mapRow = m => [m.rank, m.metric_value, m.member_id, m.member_name, m.count_total, m.count_valid, m.count_pending, m.count_excluded, m.raw_mean, m.excess_mean_pp, m.win_rate_vs_benchmark, tickOf(m.best_pick_id), tickOf(m.worst_pick_id), m.mean_holding_sessions, m.status];
    }
    const lines = [head.concat(tail).map(csvCell).join(',')].concat(rows.map(x => mapRow(x).concat(tv).map(csvCell).join(',')));
    const blob = new Blob(['﻿' + lines.join('\r\n') + '\r\n'], {type: 'text/csv;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cuoc-thi_${String(V.competition.id).replace(/[^\w-]/g, '')}_${isP ? 'picks' : 'members'}_${r.effective_as_of || 'asof'}${V.demo ? '_DEMO' : ''}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- tab 3: Phân tích hiệu suất ----------
  const hasSeries = id => Array.isArray(V.series[id]) && V.series[id].length > 0;
  const serOf = id => (hasSeries(id) ? V.series[id] : []);
  function colorOf(key) {
    const t = T(), used = new Set(Object.values(S.an.color));
    if (S.an.color[key] == null) { let i = 0; while (used.has(i) && i < t.pal.length - 1) i++; S.an.color[key] = i; }
    return t.pal[S.an.color[key] % t.pal.length];
  }
  function defaultSel() {
    const ok = V.picks.filter(p => hasSeries(p.pick_id));
    const v = ok.filter(p => p.official && isNum(p.rank)).sort((a, b) => a.rank - b.rank);
    return (v.length ? v : ok).slice(0, 5).map(p => p.pick_id);
  }
  const selIds = () => (S.an.sel || []).filter(id => hasSeries(id));

  function renderAnalytics() {
    if (S.an.sel == null) { S.an.sel = defaultSel(); S.an.color = {}; S.an.sel.forEach(id => colorOf(id)); }
    const el = document.getElementById('cc-p-analytics'), a = S.an;
    if (!V.picks.some(p => hasSeries(p.pick_id))) { el.innerHTML = '<p class="cc-empty">Chưa có chuỗi hiệu suất theo phiên (series) trong dữ liệu. Không dựng biểu đồ từ số giả.</p>'; return; }
    el.innerHTML = `
      <section class="card cc-card cc-ctl" aria-label="Chọn pick và chế độ xem">
        <div class="cc-ctl-row">
          <div><span class="cc-lab">Chỉ số hiển thị</span>${seg('anmode', a.mode, [['stock', 'Cổ phiếu'], ['bench', 'Cổ phiếu vs Benchmark'], ['excess', 'Vượt trội (pp)']])}</div>
          <div class="cc-filters cc-filters-inline">
            <label>Thành viên<select id="cc-am"><option value="">Tất cả</option>${V.members.map(m => `<option value="${esc(m.member_id)}"${a.member === m.member_id ? ' selected' : ''}>${esc(m.member_name)}</option>`).join('')}</select></label>
            <label>Mã<input type="search" id="cc-aq" value="${esc(a.q)}" placeholder="Mã cổ phiếu" autocomplete="off"></label>
            <label>Ngày vào từ<input type="date" id="cc-af" value="${esc(a.from)}"></label>
            <label>đến<input type="date" id="cc-at" value="${esc(a.to)}"></label>
          </div>
        </div>
        <div class="cc-pickhead"><span class="cc-lab" id="cc-selcount"></span>
          <button type="button" class="cc-btn cc-btn-ghost" data-act="seltop">Top 5 theo Rank</button><button type="button" class="cc-btn cc-btn-ghost" data-act="selnone">Bỏ chọn</button></div>
        <div id="cc-picklist" class="cc-picklist" role="group" aria-label="Danh sách pick (tối đa ${MAX_SEL})"></div>
      </section>
      <div id="cc-anCharts"></div>`;
    renderPickList(); renderAnCharts();
  }
  function renderPickList() {
    const a = S.an, q = norm(a.q), host = document.getElementById('cc-picklist'); if (!host) return;
    const sel = new Set(a.sel);
    const rows = V.picks.filter(p => hasSeries(p.pick_id) && (!a.member || p.member_id === a.member) && (!q || norm(p.ticker).includes(q)) && (!a.from || (p.entry_session && p.entry_session >= a.from)) && (!a.to || (p.entry_session && p.entry_session <= a.to)));
    const full = a.sel.length >= MAX_SEL;
    document.getElementById('cc-selcount').textContent = `Đã chọn ${selIds().length}/${MAX_SEL} pick`;
    host.innerHTML = rows.length ? rows.map(p => `<label class="cc-chk${sel.has(p.pick_id) ? ' on' : ''}"><input type="checkbox" data-act="selpick" value="${esc(p.pick_id)}"${sel.has(p.pick_id) ? ' checked' : ''}${full && !sel.has(p.pick_id) ? ' disabled' : ''}>
      <i class="cc-dot" style="${sel.has(p.pick_id) ? `background:${colorOf(p.pick_id)}` : ''}" aria-hidden="true"></i><b>${esc(p.ticker)}</b> <small>${esc(p.member_name)}${p.status !== 'VALID' ? ' · ' + esc((ST[p.status] || [p.status])[0]) : ''}</small></label>`).join('') : '<p class="cc-empty">Không có pick nào khớp bộ lọc.</p>';
  }

  const labelOf = id => (byPick.get(id) ? byPick.get(id).ticker : id);
  // cấu hình đường chart theo lịch (cal) hoặc theo phiên giữ (hold)
  function lineCfg(ids, align, mode, o) {
    o = o || {}; const t = T(), ds = [];
    const val = (pt, m) => (m === 'excess' ? pt.excess_pp : m === 'bench' ? pt.benchmark_wealth : pt.stock_wealth);
    let labels = null;
    if (align === 'cal') labels = [...new Set(ids.flatMap(id => serOf(id).map(pt => pt.d)))].sort();
    ids.forEach(id => {
      const pts = serOf(id), col = o.colorFor ? o.colorFor(id) : colorOf(id), map = new Map(pts.map(pt => [pt.d, pt]));
      const mk = (m, lab, dash) => {
        const data = align === 'cal' ? labels.map(d => (map.has(d) && isNum(val(map.get(d), m)) ? val(map.get(d), m) : null)) : pts.map(pt => (isNum(val(pt, m)) ? {x: pt.h, y: val(pt, m)} : {x: pt.h, y: null}));
        const pa = align === 'cal' ? labels.map(d => map.get(d) || null) : pts;
        return {label: lab, data, borderColor: dash ? (o.benchColor || col) : col, backgroundColor: col, borderWidth: dash ? 1.6 : 2.2, borderDash: dash ? [5, 4] : [], pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false, ccPts: pa, ccBench: !!dash};
      };
      if (mode === 'excess') ds.push(mk('excess', labelOf(id)));
      else { ds.push(mk('stock', o.stockLabel || labelOf(id))); if (mode === 'bench') ds.push(mk('bench', o.benchLabel || labelOf(id) + ' · benchmark', true)); }
    });
    const yTitle = mode === 'excess' ? 'Vượt trội so với benchmark (pp)' : 'Wealth chuẩn hóa (phiên vào = 100)';
    const xs = align === 'cal'
      ? {x: axis(t, 'Ngày', {ticks: {color: t.ink, font: {size: 12}, maxTicksLimit: 10, autoSkip: true, callback(v) { return shortDate(this.getLabelForValue(v)); }}})}
      : {x: axis(t, 'Số phiên kể từ ngày vào (phiên vào = 0)', {type: 'linear', min: 0, ticks: {color: t.ink, font: {size: 12}, precision: 0}})};
    return {
      type: 'line', plugins: [refLine],
      data: {labels: labels || undefined, datasets: ds},
      options: baseOpts(t, {
        interaction: {mode: 'index', intersect: false},
        scales: Object.assign(xs, {y: axis(t, yTitle, {grace: '5%', ticks: {color: t.ink, font: {size: 12}, callback: v => nf(v, 0, 1)}})}),
        plugins: {
          legend: {labels: {color: t.ink, boxWidth: 14, boxHeight: 3, font: {size: 12}, filter: it => o.showBenchLegend || !ds[it.datasetIndex].ccBench}},
          ccRef: {axis: 'y', value: mode === 'excess' ? 0 : 100, color: t.muted},
          tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, callbacks: {
            title: c => { const pt = c[0].dataset.ccPts[c[0].dataIndex]; return pt ? `${fmtDate(pt.d)} · phiên ${pt.h}` : (align === 'cal' ? fmtDate(c[0].label) || '' : `Phiên ${c[0].parsed.x}`); },
            label: c => `${c.dataset.label}: ${mode === 'excess' ? fmtPP(c.parsed.y) : nf(c.parsed.y, 2, 2)}`,
            afterLabel: c => { const pt = c.dataset.ccPts[c.dataIndex]; if (!pt || c.dataset.ccBench) return []; return [`  Lợi suất: ${fmtPct(pt.raw_return) || '—'} · Vượt trội: ${fmtPP(pt.excess_pp) || '—'}`]; }
          }}
        }
      })
    };
  }

  function renderAnCharts() {
    const host = document.getElementById('cc-anCharts'); if (!host) return;
    Object.keys(charts).forEach(k => { charts[k].destroy(); delete charts[k]; });
    const ids = selIds(), a = S.an, none = ids.length ? '' : 'Chọn ít nhất một pick ở trên để vẽ biểu đồ.';
    const modeTxt = a.mode === 'excess' ? 'vượt trội (pp)' : a.mode === 'bench' ? 'wealth cổ phiếu (đường liền) và benchmark cùng cửa sổ (đường đứt)' : 'wealth cổ phiếu';
    const basis = `${esc(BASIS_LABEL[V.rules.return_basis] || V.rules.return_basis || '')}; benchmark ${esc(V.competition.benchmark_id || '')}`;
    const rankEmpty = (V.rank_history || []).length ? (a.rank === 'members' ? (ids.length ? '' : 'Chọn pick để hiện thành viên tương ứng.') : none) : 'Chưa có snapshot lịch sử hạng (rank_history trống).';
    const risk = V.picks.filter(p => isNum(p.max_drawdown) && isNum(p.stock_return));
    host.innerHTML = `<div class="cc-grid">
      ${chartCard('cc-an-cal', 'Theo lịch: ' + modeTxt, `Mỗi đường bắt đầu từ ngày vào lệnh của pick, không có đoạn trước ngày vào. ${basis}.`, {h: 340, empty: none, foot: srcFoot(), aria: 'Biểu đồ đường theo ngày lịch của các pick đã chọn'})}
      ${chartCard('cc-an-hold', 'Theo phiên giữ: ' + modeTxt, 'Căn theo số phiên kể từ ngày vào (phiên vào = 0, chuẩn hóa 100). Các pick vào lệnh khác ngày nên so sánh cùng độ dài nắm giữ, không cùng ngày lịch; mỗi đường dừng tại phiên giá cuối của pick.', {h: 340, empty: none, foot: srcFoot(), aria: 'Biểu đồ đường theo số phiên giữ'})}
      ${chartCard('cc-an-rank', 'Lịch sử hạng', 'Hạng official/tạm tính tại các mốc as-of đã lưu. Khoảng trống = chưa vào lệnh hoặc chưa đủ điều kiện ở mốc đó, không phải hạng 0. Trục đảo: hạng 1 ở trên.', {h: 320, ctl: seg('rankmode', a.rank, [['picks', 'Pick'], ['members', 'Thành viên']]), empty: rankEmpty, foot: srcFoot(), aria: 'Biểu đồ đường lịch sử hạng'})}
      ${chartCard('cc-an-risk', 'Rủi ro: max drawdown so với lợi suất', 'Mỗi chấm một pick có đủ số (lọc theo bộ lọc không áp dụng ở đây). Chấm đặc: official; rỗng: tạm tính. Đường đứt là mốc 0.', {h: 320, empty: risk.length >= 3 ? '' : 'Chưa đủ dữ liệu (cần ít nhất 3 pick có max drawdown và lợi suất).', foot: srcFoot(), aria: 'Biểu đồ phân tán max drawdown so với lợi suất'})}
      ${chartCard('cc-an-bm', 'Benchmark theo lịch', `${esc(V.competition.benchmark_id || 'Benchmark')} đóng cửa theo phiên (nguyên số liệu, không chuẩn hóa).`, {wide: true, h: 260, empty: (V.benchmark_series || []).length ? '' : 'Chưa có chuỗi benchmark theo lịch.', foot: srcFoot(), aria: 'Biểu đồ đường chỉ số benchmark theo lịch'})}
    </div>`;
    if (ids.length) {
      drawChart('cc-an-cal', lineCfg(ids, 'cal', a.mode));
      drawChart('cc-an-hold', lineCfg(ids, 'hold', a.mode));
    }
    drawRankHistory(ids);
    drawRisk(risk);
    drawBench();
  }

  function drawRankHistory(ids) {
    const h = V.rank_history || []; if (!h.length) return;
    const t = T(), a = S.an, isM = a.rank === 'members';
    if (!isM && !ids.length) return;
    const keys = isM ? [...new Set(ids.map(id => byPick.get(id) && byPick.get(id).member_id).filter(Boolean))] : ids;
    if (!keys.length) return;
    const labels = h.map(x => x.as_of);
    const ds = keys.map(k => {
      const col = isM ? t.pal[keys.indexOf(k) % t.pal.length] : colorOf(k), name = isM ? memName(k) : labelOf(k);
      return {label: name, data: h.map(x => { const r = (isM ? x.members : x.picks) || {}; return isNum(r[k]) ? r[k] : null; }), borderColor: col, backgroundColor: col, borderWidth: 2.2, pointRadius: 4, pointHoverRadius: 6, tension: 0, spanGaps: false, clip: false};
    });
    const maxRank = Math.max(1, ...ds.flatMap(d => d.data.filter(isNum)));
    drawChart('cc-an-rank', {
      type: 'line',
      data: {labels, datasets: ds},
      options: baseOpts(t, {
        interaction: {mode: 'index', intersect: false},
        scales: {x: axis(t, 'Mốc as-of', {ticks: {color: t.ink, font: {size: 12}, callback(v) { return shortDate(this.getLabelForValue(v)); }}}),
          y: axis(t, 'Hạng (1 = tốt nhất)', {reverse: true, min: 1, max: maxRank + 1, ticks: {color: t.ink, font: {size: 12}, precision: 0, stepSize: 1}})},
        plugins: {legend: {labels: {color: t.ink, boxWidth: 14, boxHeight: 3, font: {size: 12}}},
          tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, callbacks: {title: c => fmtDate(c[0].label) || '', label: c => `${c.dataset.label}: hạng ${c.parsed.y}`}}}
      })
    });
  }
  function drawRisk(pts) {
    if (pts.length < 3) return;
    const t = T();
    drawChart('cc-an-risk', {
      type: 'scatter', plugins: [refLine],
      data: {datasets: [{label: 'Pick', data: pts.map(p => ({x: p.max_drawdown * 100, y: p.stock_return * 100})), pointRadius: 6, pointHoverRadius: 8, borderWidth: 2,
        borderColor: pts.map(p => (p.stock_return >= 0 ? t.pos : t.neg)), backgroundColor: pts.map(p => (p.official ? (p.stock_return >= 0 ? t.pos : t.neg) : 'rgba(0,0,0,0)'))}]},
      options: baseOpts(t, {
        scales: {x: axis(t, 'Max drawdown (%)', {ticks: {color: t.ink, font: {size: 12}, callback: v => nf(v, 0, 1)}}), y: axis(t, 'Lợi suất cổ phiếu (%)', {grace: '8%', ticks: {color: t.ink, font: {size: 12}, callback: v => nf(v, 0, 1)}})},
        plugins: {legend: {display: false}, ccRef: {axis: 'y', value: 0, color: t.muted}, tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, callbacks: {
          title: c => { const p = pts[c[0].dataIndex]; return `${p.ticker} · ${p.member_name}`; },
          label: c => { const p = pts[c.dataIndex]; return [`Max drawdown: ${fmtPct(p.max_drawdown)}`, `Lợi suất CP: ${fmtPct(p.stock_return)}`, `Trạng thái: ${(ST[p.status] || [p.status])[0]}`]; }}}}
      })
    });
  }
  function drawBench() {
    const b = V.benchmark_series || []; if (!b.length) return;
    const t = T();
    drawChart('cc-an-bm', {
      type: 'line',
      data: {labels: b.map(x => x.d), datasets: [{label: V.competition.benchmark_id || 'Benchmark', data: b.map(x => (isNum(x.close) ? x.close : null)), borderColor: t.single, backgroundColor: t.single, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false}]},
      options: baseOpts(t, {
        interaction: {mode: 'index', intersect: false},
        scales: {x: axis(t, 'Ngày', {ticks: {color: t.ink, font: {size: 12}, maxTicksLimit: 10, callback(v) { return shortDate(this.getLabelForValue(v)); }}}), y: axis(t, 'Điểm đóng cửa', {grace: '3%', ticks: {color: t.ink, font: {size: 12}, callback: v => nf(v, 0, 0)}})},
        plugins: {legend: {display: false}, tooltip: {backgroundColor: t.tipBg, titleColor: '#fff', bodyColor: '#fff', padding: 10, callbacks: {title: c => fmtDate(c[0].label) || '', label: c => `${c.dataset.label}: ${nf(c.parsed.y, 2, 2)}`}}}
      })
    });
  }

  // ---------- tab 4: Thành viên & Pick ----------
  function renderDetails() {
    const el = document.getElementById('cc-p-details');
    if (!V.members.length && !V.picks.length) { el.innerHTML = '<p class="cc-empty">Chưa có thành viên hoặc pick nào.</p>'; return; }
    if (!S.dm || !byMember.has(S.dm)) S.dm = (V.members.slice().sort((a, b) => (isNum(a.rank) ? a.rank : 1e9) - (isNum(b.rank) ? b.rank : 1e9))[0] || {}).member_id || '';
    if (S.dp && (!byPick.has(S.dp) || byPick.get(S.dp).member_id !== S.dm)) S.dp = '';
    const mine = V.picks.filter(p => p.member_id === S.dm);
    if (!S.dp && mine.length) S.dp = (mine.slice().sort((a, b) => (isNum(a.rank) ? a.rank : 1e9) - (isNum(b.rank) ? b.rank : 1e9))[0]).pick_id;
    el.innerHTML = `
      <section class="card cc-card cc-ctl"><div class="cc-filters">
        <label>Thành viên<select id="cc-dm">${V.members.map(m => `<option value="${esc(m.member_id)}"${m.member_id === S.dm ? ' selected' : ''}>${esc(m.member_name)}${isNum(m.rank) ? ' · hạng ' + m.rank : ''}</option>`).join('')}</select></label>
        <label>Pick<select id="cc-dp">${mine.length ? mine.map(p => `<option value="${esc(p.pick_id)}"${p.pick_id === S.dp ? ' selected' : ''}>${esc(p.ticker)} · ${esc((ST[p.status] || [p.status])[0])}</option>`).join('') : '<option value="">(chưa có pick)</option>'}</select></label>
      </div></section>
      <div id="cc-mdetail"></div><div id="cc-pdetail"></div>`;
    renderMemberDetail(); renderPickDetail();
  }

  function renderMemberDetail() {
    const m = byMember.get(S.dm), host = document.getElementById('cc-mdetail'); if (!m) { host.innerHTML = ''; return; }
    const mine = V.picks.filter(p => p.member_id === m.member_id), ids = mine.filter(p => hasSeries(p.pick_id)).map(p => p.pick_id);
    const kp = (l, v, s) => `<div class="cc-kpi"><span class="cc-kpi-l">${esc(l)}</span><b class="cc-kpi-v">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
    const ties = tieCounts();
    const rows = mine.slice().sort((a, b) => (isNum(a.rank) ? a.rank : 1e9) - (isNum(b.rank) ? b.rank : 1e9)).map(p => `<tr class="${MUTED.has(p.status) ? 'cc-muted' : ''}" data-row-pick="${esc(p.pick_id)}"${rowReason(p) ? ` title="${esc(rowReason(p))}"` : ''}>
      <td class="num">${rankCell(p, ties)}</td><td><button type="button" class="cc-link" data-act="openpick" data-id="${esc(p.pick_id)}">${esc(p.ticker)}</button></td><td>${statusChip(p.status)}${flagBadge(p.flags)}</td>
      <td class="num">${dcell(p, 'entry_session')}</td><td class="num">${pcell(p, 'entry_price', fmtPrice)}</td><td class="num">${pcell(p, 'end_price', fmtPrice)}</td>
      <td class="num">${pcell(p, 'stock_return', v => fmtPct(v), true)}</td><td class="num">${pcell(p, 'benchmark_return', v => fmtPct(v), true)}</td><td class="num">${pcell(p, 'excess_pp', v => fmtPP(v), true)}</td></tr>`).join('');
    host.innerHTML = `<h2 class="cc-h2">Thành viên: ${esc(m.member_name)} ${statusChip(m.status)}${flagBadge(m.flags)}</h2>
      <section class="cc-kpis">
        ${kp('Hạng thành viên', isNum(m.rank) ? esc(m.rank) : na('Chưa có pick hợp lệ để xếp hạng'), isNum(m.metric_value) ? `Metric ${esc(fmtMetric(m.metric_value))}` : '')}
        ${kp('Return TB', numCell(m.raw_mean, v => fmtPct(v), 'Chưa có pick hợp lệ', true), 'Pick hợp lệ')}
        ${kp('Vượt trội TB', numCell(m.excess_mean_pp, v => fmtPP(v), 'Chưa có pick hợp lệ', true))}
        ${kp('Tỷ lệ thắng benchmark', numCell(m.win_rate_vs_benchmark, v => fmtPct(v, 0, false), 'Chưa có pick hợp lệ'))}
        ${kp('Pick hợp lệ / tổng', `${esc(m.count_valid ?? '—')}/${esc(m.count_total ?? '—')}`, `${esc(m.count_pending ?? 0)} chờ/giá cũ/xem xét · ${esc(m.count_excluded ?? 0)} loại`)}
      </section>
      <div class="cc-grid">
        ${chartCard('cc-dm-ch', 'Đường hiệu suất các pick của thành viên', 'Wealth chuẩn hóa (phiên vào = 100) theo ngày lịch; mỗi đường bắt đầu từ ngày vào lệnh. Pick chưa vào lệnh hoặc bị loại không có đường.', {h: 300, wide: true, empty: ids.length ? '' : 'Thành viên chưa có pick nào có chuỗi hiệu suất.', foot: srcFoot(), aria: 'Biểu đồ đường các pick của thành viên'})}
        <article class="card cc-card cc-wide"><div class="cc-card-head"><h3 class="cc-h3">Tất cả pick (kể cả chờ / loại)</h3></div>
          <div class="cc-tblwrap" tabindex="0" role="region" aria-label="Pick của thành viên"><table class="cc-t cc-lb"><caption class="cc-sr">Các pick của ${esc(m.member_name)}</caption><thead><tr><th scope="col" class="num">Hạng</th><th scope="col">Mã</th><th scope="col">Trạng thái</th><th scope="col" class="num">Ngày vào</th><th scope="col" class="num">Giá vào</th><th scope="col" class="num">Giá cuối</th><th scope="col" class="num">Return CP</th><th scope="col" class="num">Return BM</th><th scope="col" class="num">Vượt trội</th></tr></thead><tbody>${rows || '<tr><td colspan="9">Chưa có pick.</td></tr>'}</tbody></table></div></article>
      </div>`;
    if (ids.length) {
      const saved = S.an.color; S.an.color = {}; ids.forEach(id => colorOf(id));
      drawChart('cc-dm-ch', lineCfg(ids, 'cal', 'stock'));
      S.an.color = saved;
    }
  }

  function termsText(terms) {
    if (!terms || typeof terms !== 'object') return '—';
    return Object.entries(terms).map(([k, v]) => `${TERM_LABEL[k] || k}: ${isNum(v) ? nf(v, 0, 4) : v}`).join(' · ') || '—';
  }
  function renderPickDetail() {
    const p = byPick.get(S.dp), host = document.getElementById('cc-pdetail'); if (!p) { host.innerHTML = ''; return; }
    const ties = tieCounts(), has = hasSeries(p.pick_id);
    const fl = (p.flags || []).map(f => `<li class="cc-flag cc-flag-${esc(f.severity || 'info')}">${chip((SEV[f.severity] || [f.severity])[0], (SEV[f.severity] || [0, 'mute'])[1])} <code>${esc(f.code)}</code> ${esc(f.message)}</li>`).join('');
    const un = Object.entries(p.unavailable || {}).map(([k, v]) => `<li><code>${esc(k)}</code>: ${esc(v)}</li>`).join('');
    const ca = (p.corporate_actions || []).map(a => `<tr><td>${esc(ACTION_LABEL[a.type] || a.type)}</td><td class="num">${esc(fmtDate(a.ex_date) || '—')}</td><td>${esc(termsText(a.terms))}</td></tr>`).join('');
    const kv = (l, v) => `<div class="cc-fact"><span>${esc(l)}</span><b>${v}</b></div>`;
    host.innerHTML = `<h2 class="cc-h2">Pick: ${esc(p.ticker)} <small>${esc(p.exchange || '')}</small> ${statusChip(p.status)}${flagBadge(p.flags)}</h2>
      <section class="card cc-card">
        <div class="cc-facts-grid">
          ${kv('Thành viên', `<button type="button" class="cc-link" data-act="openmember" data-id="${esc(p.member_id)}">${esc(p.member_name)}</button>`)}
          ${kv('Hạng', rankCell(p, ties))}
          ${kv('Metric xếp hạng', numCell(p.metric_value, fmtMetric, why(p, 'metric_value')))}
          ${kv('Ngày nộp (gốc)', dcell(p, 'submission_date'))}
          ${kv('Phiên vào lệnh', dcell(p, 'entry_session'))}
          ${kv('Giá vào', pcell(p, 'entry_price', fmtPrice))}
          ${kv('Phiên giá cuối', dcell(p, 'price_session'))}
          ${kv('Phiên định giá', dcell(p, 'valuation_session'))}
          ${kv('Giá cuối / hiện tại', pcell(p, 'end_price', fmtPrice))}
          ${kv('Số phiên giữ', isNum(p.holding_sessions) ? `${esc(fmtInt(p.holding_sessions))} phiên${isNum(p.holding_days) ? ` (${esc(fmtInt(p.holding_days))} ngày)` : ''}` : na(why(p, 'holding_sessions')))}
          ${kv('Return cổ phiếu', pcell(p, 'stock_return', v => fmtPct(v), true))}
          ${kv('Return benchmark', pcell(p, 'benchmark_return', v => fmtPct(v), true))}
          ${kv('Vượt trội (pp)', pcell(p, 'excess_pp', v => fmtPP(v), true))}
          ${kv('Lợi suất tương đối', pcell(p, 'relative_return', v => fmtPct(v), true))}
          ${kv('Max drawdown', pcell(p, 'max_drawdown', v => fmtPct(v)))}
          ${kv('Biến động (độ lệch chuẩn return ngày)', pcell(p, 'volatility', v => fmtPct(v, 2, false)))}
        </div>
        <div class="cc-two">
          <div><h3 class="cc-h3">Luận điểm gốc (đăng ký, nguyên văn)</h3>${p.thesis ? `<blockquote class="cc-thesis">${esc(p.thesis)}</blockquote>` : `<p class="cc-na-p">${na('Không có luận điểm đăng ký')} Không có luận điểm đăng ký trong dữ liệu.</p>`}</div>
          <div><h3 class="cc-h3">Giải thích phiên vào lệnh</h3><p>${p.entry_reason ? esc(p.entry_reason) : na(why(p, 'entry_reason'))}</p><p class="cc-muted">Nguồn giá vào: ${p.entry_price_source ? esc(p.entry_price_source) : na('Chưa có nguồn giá vào')}</p></div>
        </div>
      </section>
      <div class="cc-grid">
        ${chartCard('cc-dp-ch', `Wealth ${p.ticker} và benchmark`, 'Chuẩn hóa phiên vào = 100. Giá vào/giá cuối ở trên là giá đóng cửa thực của phiên (raw); đường wealth là chuỗi chuẩn hóa do engine tính (đã xử lý corporate action), không phải giá thực hiện.', {h: 300, empty: has ? '' : (why(p, 'stock_return') + '. Không dựng biểu đồ từ số giả.'), foot: srcFoot(), aria: `Biểu đồ wealth ${p.ticker} so với benchmark`})}
        <article class="card cc-card">
          <h3 class="cc-h3">Corporate actions</h3>
          ${ca ? `<div class="cc-tblwrap"><table class="cc-t"><caption class="cc-sr">Corporate actions của ${esc(p.ticker)}</caption><thead><tr><th scope="col">Loại</th><th scope="col" class="num">Ngày GDKHQ</th><th scope="col">Điều khoản</th></tr></thead><tbody>${ca}</tbody></table></div>` : '<p class="cc-empty">Không có corporate action ghi nhận trong cửa sổ nắm giữ.</p>'}
          <h3 class="cc-h3">Cờ cảnh báo</h3>${fl ? `<ul class="cc-flags">${fl}</ul>` : '<p class="cc-empty">Không có cờ.</p>'}
          ${un ? `<h3 class="cc-h3">Trường không có giá trị</h3><ul class="cc-un">${un}</ul>` : ''}
          <h3 class="cc-h3">Nguồn dữ liệu</h3>${sourceList()}
        </article>
      </div>`;
    if (has) {
      const t = T();
      drawChart('cc-dp-ch', lineCfg([p.pick_id], 'cal', 'bench', {colorFor: () => t.single, benchColor: t.bench, stockLabel: `Cổ phiếu ${p.ticker}`, benchLabel: `Benchmark ${V.competition.benchmark_id || ''} (cùng cửa sổ)`, showBenchLegend: true}));
    }
  }
  function sourceList() {
    const s = V.data_quality.sources || [];
    if (!s.length) return '<p class="cc-empty">Chưa có thông tin nguồn.</p>';
    return `<ul class="cc-srcs">${s.map(x => `<li><b>${esc(x.label || x.id)}</b><br><small>${esc(x.methodology || '')} · truy xuất ${esc(fmtDT(x.retrieved_at) || '—')} · hash <code title="${esc(x.content_hash || '')}">${esc(trunc(x.content_hash, 12) || '—')}</code></small></li>`).join('')}</ul>`;
  }

  // ---------- tab 5: Admin / Chất lượng dữ liệu (chỉ đọc) ----------
  const GL_KEY = {ticker: 'Mã', last_session: 'Phiên giá cuối', stale_sessions: 'Số phiên cũ', message: 'Ghi chú', severity: 'Mức', code: 'Mã lỗi', entity: 'Đối tượng', id: 'ID', reason: 'Lý do'};
  function genericList(arr, emptyMsg) {
    if (!Array.isArray(arr) || !arr.length) return `<p class="cc-empty">${esc(emptyMsg)}</p>`;
    if (arr.every(x => typeof x !== 'object' || x === null)) return `<ul class="cc-ul">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    const keys = [...new Set(arr.flatMap(x => (x && typeof x === 'object' ? Object.keys(x) : [])))];
    const fv = v => (v == null ? '—' : /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? (fmtDate(v) || esc(v)) : isNum(v) ? nf(v, 0, 4) : typeof v === 'object' ? esc(JSON.stringify(v)) : esc(v));
    return `<div class="cc-tblwrap"><table class="cc-t"><thead><tr>${keys.map(k => `<th scope="col">${esc(GL_KEY[k] || k)}</th>`).join('')}</tr></thead><tbody>${arr.map(x => `<tr>${keys.map(k => `<td>${x && typeof x === 'object' ? fv(x[k]) : (k === keys[0] ? esc(x) : '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const CLI = [
    ['Khởi tạo CSDL', 'python -m competition_engine init-db'],
    ['Tạo cuộc thi và bộ quy tắc', 'python -m competition_engine create-competition\npython -m competition_engine rules-draft\npython -m competition_engine rules-approve'],
    ['Nhập danh sách pick (xem trước rồi xác nhận)', 'python -m competition_engine import-preview <file>\npython -m competition_engine import-commit <import_id>'],
    ['Đồng bộ giá thị trường', 'python -m competition_engine sync --provider csv   # hoặc --provider vnd'],
    ['Tính kết quả', 'python -m competition_engine calculate [--as-of YYYY-MM-DD]'],
    ['Khóa kết quả official và sửa sai có lý do', 'python -m competition_engine finalize\npython -m competition_engine correct'],
    ['Xuất báo cáo', 'python -m competition_engine export --format csv|xlsx|zip'],
    ['Xuất bản dữ liệu cho trang này', 'python -m competition_engine publish --out data/competition'],
    ['Chạy thử toàn bộ bằng dữ liệu mẫu (DEMO)', 'python -m competition_engine demo']
  ];
  function renderAdmin() {
    const el = document.getElementById('cc-p-admin'), r = V.run, ru = V.rules, dq = V.data_quality, cv = dq.coverage || {}, s = V.summary;
    const kv = (l, v) => `<div class="cc-fact"><span>${esc(l)}</span><b>${v}</b></div>`;
    const code = (v, n) => (v ? `<code title="${esc(v)}">${esc(trunc(v, n || 16))}</code>` : na('Chưa có'));
    const sevRank = {error: 0, warning: 1, info: 2};
    const issues = (dq.issues || []).slice().sort((a, b) => (sevRank[a.severity] ?? 9) - (sevRank[b.severity] ?? 9));
    const issueHtml = issues.length ? `<div class="cc-tblwrap" tabindex="0" role="region" aria-label="Danh sách vấn đề dữ liệu"><table class="cc-t"><caption class="cc-sr">Vấn đề dữ liệu</caption><thead><tr><th scope="col">Mức</th><th scope="col">Mã</th><th scope="col">Đối tượng</th><th scope="col">Mô tả</th></tr></thead><tbody>${issues.map(i => `<tr><td>${chip((SEV[i.severity] || [i.severity])[0], (SEV[i.severity] || [0, 'mute'])[1])}</td><td><code>${esc(i.code)}</code></td><td>${esc(i.entity || '—')}</td><td>${esc(i.message)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="cc-empty">Không có vấn đề dữ liệu nào được ghi nhận.</p>';
    const srcHtml = (dq.sources || []).length ? `<div class="cc-tblwrap"><table class="cc-t"><caption class="cc-sr">Nguồn dữ liệu</caption><thead><tr><th scope="col">Nguồn</th><th scope="col">Phương pháp</th><th scope="col">Truy xuất</th><th scope="col">Hash nội dung (SHA-256)</th></tr></thead><tbody>${dq.sources.map(x => `<tr><td><b>${esc(x.label || x.id)}</b><br><small>${esc(x.id || '')}</small></td><td>${esc(x.methodology || '—')}</td><td>${esc(fmtDT(x.retrieved_at) || '—')}</td><td>${code(x.content_hash, 20)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="cc-empty">Chưa có thông tin nguồn.</p>';
    const snapHtml = V.snapshots.length ? `<div class="cc-tblwrap"><table class="cc-t"><caption class="cc-sr">Snapshot</caption><thead><tr><th scope="col">ID</th><th scope="col">Tạo lúc</th><th scope="col">Trạng thái</th><th scope="col">Manifest hash</th><th scope="col">Thay thế</th><th scope="col">Lý do</th></tr></thead><tbody>${V.snapshots.map(x => `<tr><td>${esc(x.id)}</td><td>${esc(fmtDT(x.generated_at) || '—')}</td><td>${statusChip(x.status)}</td><td>${code(x.manifest_hash, 16)}</td><td>${esc(x.supersedes_id || '—')}</td><td>${esc(x.reason || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="cc-empty">Chưa có snapshot nào được lưu. Snapshot official chỉ có sau lệnh finalize.</p>';
    el.innerHTML = `
      <div class="cc-banner cc-banner-REVIEW" role="note"><b class="cc-banner-k">CHỈ ĐỌC</b><span>Trang tĩnh, không có nút ghi. Mọi thao tác (nhập pick, đồng bộ, tính, khóa kết quả) chạy bằng dòng lệnh ở cuối trang; sau đó xuất bản lại dữ liệu để trang này cập nhật.</span></div>
      <div class="cc-grid">
        <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Lần chạy và bộ quy tắc</h3></div><div class="cc-facts-grid">
          ${kv('Run ID', code(r.run_id, 24))}${kv('As-of yêu cầu', esc(fmtDate(r.requested_as_of) || '—'))}${kv('As-of hiệu lực', esc(fmtDate(r.effective_as_of) || '—'))}
          ${kv('Phiên giá', esc(fmtDate(r.price_session) || '—'))}${kv('Phiên kết thúc', esc(fmtDate(r.end_session) || '—'))}${kv('Revision dữ liệu', code(r.data_revision, 24))}
          ${kv('Phiên bản engine', esc(r.engine_version || '—'))}${kv('Tạo lúc', esc(fmtDT(r.generated_at) || '—'))}${kv('Official', r.is_official === true ? chip('Đã khóa', 'ok') : chip('Chưa khóa', 'warn'))}
          ${kv('Snapshot', r.snapshot_id ? esc(r.snapshot_id) : na('Chưa có snapshot official'))}${kv('Manifest hash', code(r.manifest_hash, 20))}${kv('Bộ quy tắc', `${esc(ru.version || '—')} · ${esc(ru.status || '—')}`)}
          ${kv('Hash quy tắc', code(ru.hash, 20))}${kv('Tổng hợp thành viên', esc(AGG_LABEL[ru.member_aggregation] || ru.member_aggregation || '—'))}${kv('Cổ tức tiền mặt', esc(DIV_LABEL[ru.cash_dividend_policy] || ru.cash_dividend_policy || '—'))}
          ${kv('Giá cũ tối đa', isNum(ru.max_stale_sessions) ? esc(ru.max_stale_sessions) + ' phiên' : na())}
        </div></article>
        <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Độ phủ dữ liệu giá</h3></div><div class="cc-facts-grid">
          ${kv('Cần có', isNum(cv.requested) ? esc(fmtInt(cv.requested)) + ' chuỗi' : na())}${kv('Có dữ liệu', isNum(cv.available) ? esc(fmtInt(cv.available)) + ' chuỗi' : na())}
          ${kv('Độ phủ', isNum(s.coverage) ? esc(fmtPct(s.coverage, 1, false)) : na('Chưa tính được'))}${kv('Đồng bộ gần nhất', esc(fmtDT(dq.last_sync) || '—'))}</div>
          <h4 class="cc-h4">Chuỗi còn thiếu</h4>${genericList(cv.missing, 'Không thiếu chuỗi nào.')}
          <h4 class="cc-h4">Giá cũ (stale)</h4>${genericList(dq.stale, 'Không có mã nào dùng giá cũ.')}</article>
      </div>
      <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Vấn đề dữ liệu (${issues.length})</h3></div>${issueHtml}</article>
      <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Nguồn dữ liệu và hash</h3></div>${srcHtml}</article>
      <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Snapshot</h3></div>${snapHtml}</article>
      <article class="card cc-card"><div class="cc-card-head"><h3 class="cc-h3">Hướng dẫn lệnh (CLI)</h3></div>
        <p class="cc-sub">Chạy từ thư mục gốc repo. Thứ tự thường dùng; chi tiết xem competition_engine/docs.</p>
        <ol class="cc-cli">${CLI.map(([t, c]) => `<li><b>${esc(t)}</b><pre><code>${esc(c)}</code></pre><button type="button" class="cc-btn cc-btn-ghost" data-act="copy" data-v="${esc(c)}">Sao chép</button></li>`).join('')}</ol></article>`;
  }

  // ---------- điều hướng & sự kiện ----------
  function openPick(id) { const p = byPick.get(id); if (!p) return; S.dp = id; S.dm = p.member_id; showTab('details'); window.scrollTo({top: 0}); }
  function openMember(id) { if (!byMember.has(id)) return; S.dm = id; S.dp = ''; showTab('details'); window.scrollTo({top: 0}); }

  root.addEventListener('click', e => {
    const tb = e.target.closest('[data-tab]');
    if (tb) { showTab(tb.dataset.tab); return; }
    const b = e.target.closest('[data-act]');
    if (b && b.tagName !== 'INPUT') {
      const act = b.dataset.act, v = b.dataset.v;
      if (act === 'openpick') return openPick(b.dataset.id);
      if (act === 'openmember') return openMember(b.dataset.id);
      if (act === 'lbmode') { S.lbMode = v; S.f.status = ''; return renderLeaderboard(); }
      if (act === 'sort') { const st = S.sort[S.lbMode], k = b.dataset.k; if (st.k === k) st.d = -st.d; else { st.k = k; st.d = 1; } return renderLbTable(); }
      if (act === 'resetsort') { S.sort[S.lbMode] = {k: 'rank', d: 1}; return renderLbTable(); }
      if (act === 'clearf') { S.f = {q: '', status: '', member: '', exchange: ''}; return renderLeaderboard(); }
      if (act === 'csv') return exportCsv();
      if (act === 'scy') { S.scY = v; return renderOverview(); }
      if (act === 'anmode') { S.an.mode = v; return renderAnalytics(); }
      if (act === 'rankmode') { S.an.rank = v; return renderAnCharts(); }
      if (act === 'seltop') { S.an.sel = defaultSel(); S.an.color = {}; S.an.sel.forEach(id => colorOf(id)); renderPickList(); return renderAnCharts(); }
      if (act === 'selnone') { S.an.sel = []; S.an.color = {}; renderPickList(); return renderAnCharts(); }
      if (act === 'copy') { try { navigator.clipboard.writeText(v); b.textContent = 'Đã sao chép'; setTimeout(() => { b.textContent = 'Sao chép'; }, 1500); } catch (err) { b.textContent = 'Không sao chép được'; } return; }
    }
    const tr = e.target.closest('tr[data-row-pick],tr[data-row-member]');
    if (tr && !e.target.closest('button,a,input,select')) {
      if (tr.dataset.rowPick) openPick(tr.dataset.rowPick); else openMember(tr.dataset.rowMember);
    }
  });
  root.addEventListener('input', e => {
    if (e.target.id === 'cc-q') { S.f.q = e.target.value; renderLbTable(); }
    else if (e.target.id === 'cc-aq') { S.an.q = e.target.value; renderPickList(); }
  });
  root.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'cc-fs') { S.f.status = t.value; renderLbTable(); }
    else if (t.id === 'cc-fm') { S.f.member = t.value; renderLbTable(); }
    else if (t.id === 'cc-fe') { S.f.exchange = t.value; renderLbTable(); }
    else if (t.id === 'cc-am') { S.an.member = t.value; renderPickList(); }
    else if (t.id === 'cc-af') { S.an.from = t.value; renderPickList(); }
    else if (t.id === 'cc-at') { S.an.to = t.value; renderPickList(); }
    else if (t.id === 'cc-dm') { S.dm = t.value; S.dp = ''; showTab('details'); }
    else if (t.id === 'cc-dp') { S.dp = t.value; showTab('details'); }
    else if (t.dataset && t.dataset.act === 'selpick') {
      const id = t.value, sel = S.an.sel;
      if (t.checked) { if (sel.length < MAX_SEL) { sel.push(id); colorOf(id); } }
      else { S.an.sel = sel.filter(x => x !== id); delete S.an.color[id]; }
      renderPickList(); renderAnCharts();
    }
  });
  root.addEventListener('keydown', e => {
    const tb = e.target.closest && e.target.closest('[role="tab"]');
    if (!tb) return;
    const ks = TABS.map(t => t[0]); let i = ks.indexOf(tb.dataset.tab);
    if (e.key === 'ArrowRight') i = (i + 1) % ks.length; else if (e.key === 'ArrowLeft') i = (i - 1 + ks.length) % ks.length;
    else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = ks.length - 1; else return;
    e.preventDefault(); showTab(ks[i]); document.getElementById('cc-t-' + ks[i]).focus();
  });

  // đổi giao diện sáng/tối: vẽ lại chart theo màu mới
  let lastTheme = document.documentElement.dataset.theme;
  new MutationObserver(() => {
    if (!V || lastTheme === document.documentElement.dataset.theme) return;
    lastTheme = document.documentElement.dataset.theme;
    S.an.color = {}; if (S.an.sel) S.an.sel.forEach(id => colorOf(id));
    showTab(S.tab, true);
  }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

  boot();
})();
