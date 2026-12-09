/* Đấu thầu — trình hiển thị dùng chung FSProcurementView (một bản duy nhất cho trang preview Dau-thau/ và sub-tab
   "Trúng thầu" của Xay-dung/, Dien/).
     FSProcurementView.mount(host, {sector: 'Xay-dung', base: '../data/procurement/'})  → Promise
     - sector: khóa ngành trong dữ liệu (sectors/{sector}.json). Có sector → chỉ hiện ngành đó (không có thanh chọn ngành),
       danh sách gói thầu chỉ gồm mã của ngành, không ghi tham số vào URL. Không có sector → trang preview đủ các ngành.
     - base: thư mục data/procurement/ tính từ trang. verify: kiểm sha256 (mặc định theo ?verify=1 trên URL).
     - Trang preview tự gắn vào phần tử có [data-pq-auto] (data-pq-base = base).
   Chỉ đọc số qua FSProcurement (data/procurement/loader.js), một dataset_version cho cả trang (client dùng chung theo base).
   Không có số cứng theo mã trong tệp này. Mọi chuỗi từ dữ liệu đi qua esc(); link ngoài chỉ nhận http(s).
   Thiếu số → "—" (title "Chưa có dữ liệu"), không bao giờ hiển thị 0 thay cho số thiếu.
   Link nguồn bấm được: NGOẠI LỆ có chủ đích so với DASHBOARD_WORKFLOW §59 (người dùng chốt 09/12/2026, AI_WORKSPACE/DECISIONS.md):
   người đọc phải mở được bài báo/BCTN/CBTT gốc của từng gói thầu để tự kiểm số trong mẫu thu thập. host được gắn
   data-fs-keep-links nên source-label.js của trang ngành không gỡ href bên trong khối này (phần còn lại của trang vẫn theo §59). */
(() => {
  'use strict';
  if (window.FSProcurementView) return;

  // ---------- định dạng & an toàn ----------
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const num = v => typeof v === 'number' && Number.isFinite(v);
  const NA = '<span class="pq-na" title="Chưa có dữ liệu">—</span>';
  const naWhy = why => `<span class="pq-na" title="${esc(why || 'Chưa có dữ liệu')}">—</span>`;
  const f1 = v => v.toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const ty = vnd => (num(vnd) ? vnd / 1e9 : null);                 // VND → tỷ đồng
  const tyHtml = vnd => (num(vnd) ? `<span class="pq-n">${esc(f1(vnd / 1e9))}</span>` : NA);
  const pct = (share, d = 0) => (num(share) ? (share * 100).toLocaleString('vi-VN', {maximumFractionDigits: d}) + '%' : null);
  const pctHtml = (share, d = 0, why) => (num(share) ? `<span class="pq-n">${esc(pct(share, d))}</span>` : naWhy(why));
  const intHtml = v => (num(v) ? `<span class="pq-n">${esc(v.toLocaleString('vi-VN'))}</span>` : NA);
  const dmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? [m[3], m[2], m[1]].join('/') : null; };
  const dmyHtml = s => (dmy(s) ? esc(dmy(s)) : NA);
  const safeUrl = u => (/^https?:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : null);
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'nguồn'; } };

  const SRC_LABEL = {B: 'B · tra cứu e-GP thủ công', C: 'C · công bố thông tin, BCTN, báo chí', M: 'M · nhập tay có chứng từ'};
  const WIN_REASON = {
    'known_results<3': 'Dưới 3 hồ sơ dự thầu có kết quả — chưa đủ mẫu để tính',
    non_egp_bids_only_selection_bias: 'Chỉ có hồ sơ dự thầu từ báo chí (không có mã e-GP) → lệch mẫu, chủ yếu là gói trượt; không tính',
    no_bids: 'Chưa có hồ sơ dự thầu trong mẫu'
  };
  const YOY_REASON = {
    no_known_values_prior: 'năm trước chưa có giá trị biết', no_known_values_current: 'năm này chưa có giá trị biết',
    partial_year: 'năm chưa trọn', no_data: 'chưa có dữ liệu', not_current_year: 'không phải năm hiện tại', no_data_current_year: 'năm hiện tại chưa có dữ liệu'
  };
  const SMALL_REASON = {'n_known_value<5': 'dưới 5 gói có giá trị', 'n_buyers<3': 'dưới 3 bên mời thầu'};
  const DATE_BASIS = {approved_date: 'ngày phê duyệt KQ', published_date: 'ngày công bố', contract_sign_date: 'ngày ký HĐ', package_ref_year: 'chỉ biết năm', unknown: 'chưa rõ ngày'};
  const ALLOC = {known_sole_winner: 'Trúng độc lập: phân bổ = cả gói', known_share_value: 'Phần việc có bằng chứng (BCTN/CBTT)', partial_share_unknown: 'Chỉ biết một phần phần việc', share_unknown: 'Liên danh, chưa rõ phần việc', unknown_award_value: 'Chưa biết giá trúng'};
  const reasonText = (map, code) => (code == null ? '' : map[code] || ('lý do: ' + code));
  const winHtml = (rate, code) => (num(rate) ? `<span class="pq-n">${esc(pct(rate, 1))}</span>`
    : `${naWhy(reasonText(WIN_REASON, code) || 'Chưa có dữ liệu')}<small class="pq-why">${esc(reasonText(WIN_REASON, code) || 'Chưa có dữ liệu')}</small>`);
  const small = code => String(code || '').split(',').map(c => SMALL_REASON[c] || c).join(', ');

  // ---------- trạng thái thiếu dữ liệu ----------
  const errText = e => (window.FSProcurement && FSProcurement.isError(e) ? e.message + ' · mã ' + e.code : `Lỗi không xác định: ${e && e.message ? e.message : e}`);
  function gapHtml(e, what) {
    return `<div class="data-gap pq-gap" role="alert"><b>Thiếu dữ liệu${what ? ' — ' + esc(what) : ''}.</b> ${esc(errText(e))}. Không hiển thị số cũ hoặc số của phiên bản khác.</div>`;
  }

  function sourcesHtml(list) {
    const items = (Array.isArray(list) ? list : []).map((s, i) => {
      const u = safeUrl(s && s.url), q = s && s.quote ? String(s.quote) : '';
      const label = u ? hostOf(u) : 'nguồn ' + (i + 1);
      return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(q || u)}">${esc(label)}</a>` : `<span title="${esc(q)}">${esc(label)}</span>`;
    });
    return items.length ? `<span class="pq-links">${items.join('')}</span>` : NA;
  }
  function fallbackTable(m) {
    return `<div class="pq-tbl"><table><thead><tr><th>Năm</th>${m.series.map(s => `<th>${esc(s.name)} (${esc(m.unit)})</th>`).join('')}</tr></thead><tbody>${m.categories.map((c, i) => `<tr><td>${esc(c)}</td>${m.series.map(s => `<td class="num">${num(s.values[i]) ? esc(f1(s.values[i])) : NA}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  // Ô số gắn sẵn data-fsv-spark: sector-visuals.js của trang ngành gắn sparkline vào mọi .kpi có số trùng giá trị cuối của một chuỗi
  // bất kỳ trên trang (ô "Giá trị phân bổ" từng bị gắn nhầm); ô của khối đấu thầu không có chuỗi theo thời gian để vẽ.
  // data-pq-block (không dùng data-block-id): khối dựng lúc chạy, không đăng ký vào registry block của trang ngành.
  const card = (id, inner, extra = '') => `<article class="card pq-card${extra}" data-pq-block="${esc(id)}" data-update-kind="document" data-cadence="irregular" data-refresh-status="loaded">${inner}</article>`;

  let seq = 0;
  function mount(host, opts) {
    if (!host) return Promise.resolve(null);
    if (host._pqMount) return host._pqMount;          // mỗi khối chỉ dựng một lần (mở lại sub-tab không tải lại)
    opts = opts || {};
    const sector = opts.sector || null;
    const params = new URLSearchParams(location.search);
    const urlState = opts.urlState != null ? !!opts.urlState : !sector;   // trang ngành có router riêng: không ghi ?ma= ?nam=
    const base = opts.base || '../data/procurement/';
    const verify = opts.verify != null ? !!opts.verify : params.get('verify') === '1';
    const uid = 'pq' + (++seq);
    host.classList.add('pq-root');
    // Ngoại lệ §59 (xem đầu tệp): source-label.js bỏ qua link nằm trong [data-fs-keep-links].
    host.setAttribute('data-fs-keep-links', '');
    // Dải tóm tắt tab (tab-recap.js) không tự tính "so kỳ trước" từ mẫu thu thập.
    host.setAttribute('data-no-recap', '');
    // Tiêu đề nhóm dùng h3: theme chung ép mọi .majorpane h2 màu navy cả ở giao diện tối (chữ chìm trên nền tối).
    host.innerHTML = `<div data-pq="update"></div>
      <section class="card pq-headcard" data-pq="head" aria-label="Phiên bản và độ phủ dữ liệu"><div class="pq-loading">Đang tải dữ liệu…</div></section>
      ${sector ? '' : '<nav class="pane-subtabs pq-tabs" role="tablist" aria-label="Ngành" data-pq="tabs"></nav>'}
      <div data-pq="panes"></div>
      <h3 class="pq-h">Doanh nghiệp</h3>
      <div data-pq="drill"></div>`;
    const $ = k => host.querySelector(`[data-pq="${k}"]`);
    const blk = id => host.querySelector(`[data-pq-block="${CSS.escape(id)}"]`);
    const setUrl = (k, v) => { if (!urlState) return; try { const u = new URL(location.href); u.searchParams.set(k, v); history.replaceState(history.state, '', u); } catch (e) { /* chỉ là tiện ích */ } };

    let P = null;           // client đã khóa dataset_version
    const asOfText = () => dmy(P.asOf()) || '—';
    // Dòng nguồn chung: link bấm được tới đúng tệp JSON của phiên bản đang khóa + ngày dữ liệu + lịch cập nhật.
    function srcRow(keys, note) {
      const links = keys.filter(k => P.fileUrl(k)).map(k => `<a href="${esc(P.fileUrl(k))}" target="_blank" rel="noopener">${esc(k)}.json</a>`).join(', ');
      const layers = P.sources().map(s => esc(s)).join(', ') || '—';
      return `<div class="pw-src pq-src">Nguồn: Finsuccess Data Center (${links || '—'}) · lớp nguồn ${layers}${note ? ' · ' + note : ''} · Dữ liệu đến ${esc(asOfText())} · Phiên bản <code>${esc(P.datasetVersion())}</code> · Cập nhật: theo công bố, không cố định</div>`;
    }
    // Dòng nguồn theo khuôn .pw-src của trang ngành (không dùng .source-note: stock-dom.js gắn .src và brand.css ẩn đi).
    // chart-source.js / power-chart-source.js bỏ qua khối đã có .pw-src con, nhưng rút gọn lại MỌI .pw-src (bỏ ngày, phiên bản)
    // trừ khi data-tidied = nội dung hiện tại → đánh dấu sau mỗi lần dựng để giữ đủ ngày dữ liệu, phiên bản, lịch cập nhật.
    const put = (el, html) => { el.innerHTML = html; el.querySelectorAll('.pq-src').forEach(n => { n.dataset.tidied = n.innerHTML; }); };

    // ---------- đầu khối: phiên bản, độ phủ, cảnh báo mẫu ----------
    // g: độ phủ toàn bộ (trang preview) hoặc của riêng ngành (trang ngành). kpis=false: trang ngành đã có hàng ô số của ngành.
    function renderHead(m, cov, g, scopeLabel, kpis) {
      const srcs = (Array.isArray(m.sources) ? m.sources : []).map(s => `<li>${esc(SRC_LABEL[s] || s)}</li>`).join('');
      const warns = (Array.isArray(cov.warnings) ? cov.warnings : []).map(w => `<li>${esc(w)}</li>`).join('');
      const pub = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(m.published_at || ''));
      put($('head'), `
        <div class="pq-meta">
          <div><span>Phiên bản dữ liệu</span><code>${esc(m.dataset_version)}</code></div>
          <div><span>Dữ liệu đến</span><b>${esc(dmy(m.data_as_of) || '—')}</b></div>
          <div><span>Xuất bản</span><b>${pub ? esc(dmy(pub[1]) + ' ' + pub[2] + ' UTC') : NA}</b></div>
          <div><span>Lớp nguồn</span><ul class="pq-srcs">${srcs || '<li>—</li>'}</ul></div>
        </div>
        <div class="pq-warn" role="note">
          <b>Số liệu là mẫu đã thu thập từ công bố thông tin, BCTN và báo chí — chưa phải toàn bộ kết quả trúng thầu; YoY phản ánh mẫu thu thập.</b>
          <span>${scopeLabel ? esc(scopeLabel) + ': ' : ''}độ phủ giá trị ${pctHtml(g.value_coverage)} · độ phủ phân bổ ${pctHtml(g.allocation_coverage)} · ${intHtml(g.n_dated)} KQ có ngày cụ thể / ${intHtml(g.n_year_only)} chỉ biết năm / ${intHtml(g.n_undated)} chưa rõ năm (tổng ${intHtml(g.n_awards)} KQ; ${intHtml(g.n_egp)} có mã e-GP).</span>
          ${m.coverage_note ? `<span class="pq-muted">${esc(m.coverage_note)}</span>` : ''}
          ${warns ? `<ul>${warns}</ul>` : ''}
        </div>
        ${kpis ? `<section class="grid kpis pq-kpis" aria-label="Độ phủ dữ liệu">
          <div class="kpi" data-fsv-spark="off"><div class="label">Kết quả trúng thầu trong mẫu</div><div class="value">${intHtml(g.n_awards)}</div><div class="sub">${intHtml(g.n_known_value)} có giá trị</div></div>
          <div class="kpi" data-fsv-spark="off"><div class="label">Độ phủ giá trị</div><div class="value">${pctHtml(g.value_coverage)}</div><div class="sub">KQ biết giá trúng / tổng KQ</div></div>
          <div class="kpi" data-fsv-spark="off"><div class="label">Độ phủ phân bổ</div><div class="value">${pctHtml(g.allocation_coverage)}</div><div class="sub">KQ biết phần của doanh nghiệp</div></div>
          <div class="kpi" data-fsv-spark="off"><div class="label">Có ngày cụ thể</div><div class="value">${intHtml(g.n_dated)}</div><div class="sub">${intHtml(g.n_year_only)} chỉ biết năm · ${intHtml(g.n_undated)} chưa rõ năm</div></div>
        </section>` : ''}
        ${srcRow(sector ? ['coverage', 'sectors/' + sector] : ['coverage', 'company_index'])}`);
    }
    // Độ phủ của một ngành: số đếm theo ngày cộng từ coverage.by_ticker, tổng KQ và tỷ lệ phủ lấy từ hàng "all" của sectors/{ngành}.
    function sectorCoverage(cov, sec) {
      const by = (cov && cov.by_ticker) || {}, tickers = Array.isArray(sec.tickers) ? sec.tickers : [];
      const all = (sec.rows || []).find(r => r.period === 'all') || {};
      const sumK = k => { let s = 0, any = false; tickers.forEach(t => { const v = (by[t] || {})[k]; if (num(v)) { s += v; any = true; } }); return any ? s : null; };
      return {n_awards: num(all.n_awards) ? all.n_awards : sumK('n_awards'), n_known_value: num(all.n_known_value) ? all.n_known_value : sumK('n_known_value'),
        value_coverage: all.value_coverage, allocation_coverage: all.allocation_coverage,
        n_dated: sumK('n_dated'), n_year_only: sumK('n_year_only'), n_undated: sumK('n_undated'), n_egp: sumK('n_egp')};
    }

    // ---------- chart năm theo mã ----------
    function annualCard(c) {
      const T = c.ticker, id = 'pq-annual-' + T;
      const rows = (c.annual || []).filter(r => num(r.year)).sort((a, b) => a.year - b.year);
      const undated = c.coverage && num(c.coverage.n_undated) ? c.coverage.n_undated : null;
      const partial = rows.filter(r => r.is_partial_year).map(r => r.year);
      const sub = `tỷ đồng · theo năm trúng thầu${partial.length ? ` · ${esc(partial.join(', '))} chưa trọn năm` : ''}${num(undated) && undated > 0 ? ` · ${esc(undated)} KQ chưa rõ năm không vào chart` : ''}`;
      const body = rows.length ? `<div class="pq-chart" data-pq-chart></div>` : `<div class="pq-empty">Chưa có kết quả có năm trong mẫu.</div>`;
      return {html: card(id, `<h3 class="chart-title">${esc(T)} · Giá trị gói có tham gia và giá trị phân bổ</h3><p class="chart-sub">${sub}</p>${body}${srcRow(['companies/' + T], 'giá trị gói có tham gia ≠ doanh thu')}`), mount: () => rows.length && mountAnnual(id, T, rows)};
    }
    function mountAnnual(id, T, rows) {
      const box = blk(id), el = box && box.querySelector('[data-pq-chart]'); if (!el) return;
      const byYear = new Map(rows.map(r => [String(r.year), r]));
      const model = {
        key: uid + '-' + id, categories: rows.map(r => String(r.year)), unit: 'tỷ đồng', digits: 1, time: true, aria: `${T}: giá trị gói có tham gia và giá trị phân bổ theo năm, tỷ đồng`,
        series: [
          {name: 'Giá trị gói có tham gia', color: '#2938A8', values: rows.map(r => ty(r.participated_value_sum))},
          {name: 'Giá trị phân bổ', color: '#59C5C8', values: rows.map(r => ty(r.allocated_value_sum))}
        ]
      };
      // Tooltip: số KQ có giá trị / tổng KQ của đúng năm đang trỏ, YoY kèm lý do khi trống.
      el.addEventListener('ct:render', () => {
        const cv = el.querySelector('canvas'), ch = cv && window.Chart && Chart.getChart(cv); if (!ch) return;
        const cb = ch.config.options.plugins.tooltip.callbacks;
        cb.afterLabel = ctx => {
          const r = byYear.get(String(ctx.label)); if (!r) return '';
          return ctx.datasetIndex === 0 ? '  có giá trị ' + r.n_known_value + '/' + r.n_awards + ' KQ' : '  có phân bổ ' + r.n_allocated_known + '/' + r.n_awards + ' KQ';
        };
        cb.footer = items => {
          const r = items[0] && byYear.get(String(items[0].label)); if (!r) return '';
          const yoy = num(r.yoy) ? `YoY tham gia ${(r.yoy >= 0 ? '+' : '') + f1(r.yoy * 100)}% (phản ánh mẫu)` : `YoY —: ${reasonText(YOY_REASON, r.yoy_reason) || 'chưa có dữ liệu'}`;
          return (r.is_partial_year ? 'Năm chưa trọn · ' : '') + yoy;
        };
        ch.update('none');
      });
      if (window.ChartTypes) {
        ChartTypes.mount(el, model, () => { el.innerHTML = fallbackTable(model); });
      } else {
        el.innerHTML = fallbackTable(model) + '<p class="pq-muted">Không tải được thư viện chart; hiển thị dạng bảng.</p>';
      }
    }

    // ---------- bảng tóm tắt (peers) ----------
    function peersCard(key, peers, label) {
      const id = 'pq-peers-' + key;
      const periods = [...new Set(peers.rows.map(r => String(r.period)))].sort((a, b) => (a === 'all' ? -1 : b === 'all' ? 1 : a.localeCompare(b)));
      const opts2 = periods.map(p => `<option value="${esc(p)}">${p === 'all' ? 'Mọi năm (kể cả chưa rõ năm)' : esc(p)}</option>`).join('');
      const html = card(id, `<h3 class="chart-title">${esc(label)} · Tóm tắt theo mã</h3>
        <p class="chart-sub">tỷ đồng · số đếm và tổng chỉ gồm KQ trong mẫu <label class="pq-sel">Kỳ <select data-pq-period>${opts2}</select></label></p>
        <div class="pq-tbl" data-pq-peers-body></div>${srcRow(['peers/' + key])}`, ' pq-wide');
      return {html, mount: () => {
        const el = blk(id); if (!el) return;
        const body = el.querySelector('[data-pq-peers-body]'), sel = el.querySelector('[data-pq-period]');
        const draw = () => {
          const rows = peers.rows.filter(r => String(r.period) === sel.value);
          body.innerHTML = rows.length ? `<table><thead><tr><th>Mã</th><th class="num">Số KQ</th><th class="num">Có giá trị</th><th class="num">Tổng tham gia</th><th class="num">Tổng phân bổ</th><th class="num">Độ phủ phân bổ</th><th class="num">Chiết khấu TB</th><th class="num">Top-1 khách hàng</th><th class="num">Tỷ lệ thắng</th></tr></thead><tbody>${rows.map(r => `<tr>
            <td><b>${esc(r.ticker)}</b>${r.small_sample ? ' <span class="pq-badge pq-badge-warn" title="Mẫu nhỏ">mẫu nhỏ</span>' : ''}</td>
            <td class="num">${intHtml(r.n_awards)}</td>
            <td class="num">${num(r.n_known_value) && r.n_awards > 0 ? `${intHtml(r.n_known_value)}/${intHtml(r.n_awards)}` : NA}</td>
            <td class="num">${tyHtml(r.participated_value_sum)}</td>
            <td class="num">${tyHtml(r.allocated_value_sum)}</td>
            <td class="num">${pctHtml(r.allocation_coverage)}</td>
            <td class="num">${num(r.mean_discount_pct) ? `<span class="pq-n" title="${esc(r.n_discount_pairs)} cặp giá">${esc(f1(r.mean_discount_pct))}%</span>` : NA}</td>
            <td class="num">${pctHtml(r.top1_share, 1)}</td>
            <td class="num pq-win">${winHtml(r.win_rate, r.win_rate_reason)}</td></tr>`).join('')}</tbody></table>`
            : '<div class="pq-empty">Không có kết quả trong kỳ này.</div>';
        };
        sel.addEventListener('change', draw); draw();
      }};
    }

    // ---------- tập trung khách hàng ----------
    function concCard(c) {
      const T = c.ticker, id = 'pq-conc-' + T;
      const cc = (Array.isArray(c.customer_concentration) ? c.customer_concentration : []).find(r => r.period === 'all');
      if (!cc) return card(id, `<h3 class="chart-title">${esc(T)} · Tập trung khách hàng</h3><div class="pq-empty">Chưa có dữ liệu.</div>${srcRow(['companies/' + T])}`);
      const buyers = (cc.top_buyers || []).map(b => {
        const w = num(b.share) ? Math.max(0, Math.min(100, b.share * 100)) : 0;
        return `<li><div class="pq-bn"><span>${esc(b.buyer_name)}</span><b>${pctHtml(b.share, 1)}</b></div><div class="pq-bar" aria-hidden="true"><i style="width:${w.toFixed(1)}%"></i></div><small>${tyHtml(b.value)} tỷ · ${intHtml(b.n_awards)} KQ</small></li>`;
      }).join('');
      return card(id, `<h3 class="chart-title">${esc(T)} · Tập trung khách hàng (mọi năm)</h3>
        <p class="chart-sub">tỷ trọng theo giá trị gói có tham gia · ${intHtml(cc.n_known_value)}/${intHtml(cc.n_awards)} KQ có giá trị, ${intHtml(cc.n_buyers)} bên mời thầu${cc.small_sample ? ` · <span class="pq-badge pq-badge-warn">mẫu nhỏ: ${esc(small(cc.small_sample_reason))}</span>` : ''}</p>
        <div class="pq-mini"><div><span>Top-1</span><b>${pctHtml(cc.top1_share, 1)}</b></div><div><span>Top-3</span><b>${pctHtml(cc.top3_share, 1)}</b></div><div><span>HHI</span><b>${num(cc.hhi) ? `<span class="pq-n">${esc(cc.hhi.toLocaleString('vi-VN', {maximumFractionDigits: 2}))}</span>` : NA}</b></div></div>
        <ol class="pq-buyers">${buyers || '<li>—</li>'}</ol>${srcRow(['companies/' + T])}`);
    }

    // ---------- pipeline ----------
    function pipelineCard(key, label, pipe) {
      const id = 'pq-pipe-' + key;
      const rows = (pipe.rows || []).filter(r => r.sector === key);
      const note = String(pipe.note || '').split(' / ')[0];
      const body = rows.length ? `<div class="pq-tbl"><table><thead><tr><th>Mã</th><th>Gói thầu</th><th>Bên mời thầu</th><th>Mở thầu</th><th class="num">Giá dự thầu</th><th class="num">Giá gói / dự toán</th><th>Kết quả</th><th>Nguồn</th></tr></thead><tbody>${rows.map(r => `<tr>
        <td><b>${esc(r.ticker)}</b></td><td class="pq-name">${esc(r.package_name)}</td><td>${esc(r.buyer_name) || NA}</td><td>${dmyHtml(r.open_date)}</td>
        <td class="num">${tyHtml(r.bid_price)}</td><td class="num">${num(r.package_price) ? tyHtml(r.package_price) : tyHtml(r.estimate_price)}</td>
        <td>${r.bid_result === 'unknown' || r.pipeline_status === 'result_pending_or_unknown' ? 'Chờ / chưa rõ' : esc(r.bid_result)}</td><td>${sourcesHtml(r.sources)}</td></tr>`).join('')}</tbody></table></div>`
        : '<div class="pq-empty">Chưa có gói đang chờ kết quả trong mẫu.</div>';
      return card(id, `<h3 class="chart-title">${esc(label)} · Gói thầu chưa có kết quả</h3><p class="chart-sub">tỷ đồng · ${esc(note || 'không dự báo giá trị')}</p>${body}${srcRow(['pipeline'])}`, ' pq-wide');
    }

    // ---------- nội dung một ngành ----------
    async function renderSector(pane, key, label, idxByTicker, pipe) {
      if (!pane || pane.dataset.loaded) return;
      pane.dataset.loaded = '1';
      pane.innerHTML = '<div class="pq-loading">Đang tải…</div>';
      try {
        const [sec, peers] = await Promise.all([P.getSector(key), P.getPeers(key)]);
        const tickers = (sec.tickers || []).filter(t => idxByTicker.has(t));
        const withData = tickers.filter(t => (idxByTicker.get(t).n_awards || 0) > 0);
        const empty = tickers.filter(t => !withData.includes(t));
        const comps = await Promise.all(withData.map(t => P.getCompany(t)));
        const all = (sec.rows || []).find(r => r.period === 'all') || {};
        const charts = comps.map(annualCard), peer = peersCard(key, peers, label);
        put(pane, `
          <section class="grid kpis pq-kpis" aria-label="Tổng hợp ${esc(label)}">
            <div class="kpi" data-fsv-spark="off"><div class="label">Số KQ (mọi năm)</div><div class="value">${intHtml(all.n_awards)}</div><div class="sub">${intHtml(all.n_known_value)} có giá trị · ${esc((sec.tickers || []).join(', '))}</div></div>
            <div class="kpi" data-fsv-spark="off"><div class="label">Giá trị gói có tham gia</div><div class="value">${tyHtml(all.participated_value_sum)}</div><div class="sub">tỷ đồng · độ phủ ${pctHtml(all.value_coverage)}</div></div>
            <div class="kpi" data-fsv-spark="off"><div class="label">Giá trị phân bổ</div><div class="value">${tyHtml(all.allocated_value_sum)}</div><div class="sub">tỷ đồng · độ phủ ${pctHtml(all.allocation_coverage)}</div></div>
          </section>
          ${srcRow(['sectors/' + key], 'số tổng ngành')}
          ${empty.length ? `<p class="pq-muted pq-nores">Chưa có kết quả trong mẫu: ${esc(empty.join(', '))}.</p>` : ''}
          <h3 class="pq-h">Theo năm</h3>
          <div class="pq-grid">${charts.map(c => c.html).join('') || '<div class="pq-empty">Chưa có mã nào có kết quả trong mẫu.</div>'}</div>
          <h3 class="pq-h">So sánh</h3>
          <div class="pq-grid">${peer.html}</div>
          <h3 class="pq-h">Khách hàng</h3>
          <div class="pq-grid">${comps.map(concCard).join('') || '<div class="pq-empty">Chưa có dữ liệu.</div>'}</div>
          <h3 class="pq-h">Pipeline</h3>
          <div class="pq-grid">${pipelineCard(key, label, pipe)}</div>`);
        charts.forEach(c => c.mount()); peer.mount();
      } catch (e) {
        pane.innerHTML = gapHtml(e, label);
        delete pane.dataset.loaded;
      }
    }

    // ---------- drill-down doanh nghiệp ----------
    function roleHtml(a) {
      if (a.role === 'sole') return 'Độc lập';
      const r = {lead: 'đứng đầu', member: 'thành viên', unknown: 'chưa rõ vai trò'}[a.consortium_role] || 'chưa rõ vai trò';
      return `<span title="${esc(a.winner_name || '')}">Liên danh · ${esc(r)}</span>`;
    }
    function dateHtml(a) {
      const basis = DATE_BASIS[a.date_basis] || a.date_basis || 'chưa rõ ngày';
      if (dmy(a.date)) return `${esc(dmy(a.date))}<small class="pq-why">${esc(basis)}</small>`;
      if (num(a.year)) return `${esc(a.year)}<small class="pq-why">${esc(basis)}</small>`;
      return `${naWhy('Chưa rõ ngày')}<small class="pq-why">${esc(basis)}</small>`;
    }
    function idHtml(a) {
      return a.identity_status === 'egp'
        ? `<span class="pq-badge pq-badge-egp" title="${esc(a.package_ref)}">e-GP</span>`
        : `<span class="pq-badge" title="Chưa có số TBMT e-GP; khóa tạm: ${esc(a.package_ref)}">Khóa tạm</span>`;
    }
    function packagesHtml(j) {
      const list = Array.isArray(j.awards) ? j.awards : [];
      if (!list.length) return '<div class="pq-empty">Không có kết quả trong tệp này.</div>';
      return `<div class="pq-tbl"><table class="pq-pk"><thead><tr><th>Gói thầu</th><th>Bên mời thầu</th><th>Vai trò</th><th class="num">Giá trúng (cả gói)</th><th class="num">Phân bổ</th><th>Ngày · căn cứ</th><th>Khóa</th><th>Nguồn</th></tr></thead><tbody>${list.map(a => `<tr>
        <td class="pq-name">${esc(a.package_name) || NA}${a.needs_review ? ' <span class="pq-badge pq-badge-warn" title="Nhóm doanh nghiệp hoặc dữ kiện cần rà soát">cần rà soát</span>' : ''}</td>
        <td>${esc(a.buyer_name) || NA}</td>
        <td>${roleHtml(a)}</td>
        <td class="num">${a.award_value_status === 'known' ? tyHtml(a.award_value) : naWhy('Chưa biết giá trúng')}${num(a.discount_pct) ? `<small class="pq-why">giảm ${esc(f1(a.discount_pct))}% so ${a.discount_basis === 'estimate_price' ? 'dự toán' : 'giá gói'}</small>` : ''}</td>
        <td class="num">${num(a.allocated_value) ? `<span title="${esc(ALLOC[a.allocation_status] || '')}">${tyHtml(a.allocated_value)}</span>` : naWhy(ALLOC[a.allocation_status] || 'Chưa có dữ liệu')}</td>
        <td>${dateHtml(a)}</td>
        <td>${idHtml(a)}</td>
        <td>${sourcesHtml(a.sources)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    function renderDrill(idx, onlyTickers) {
      const el = $('drill');
      const comps = (idx.companies || []).filter(c => !onlyTickers || onlyTickers.includes(c.ticker))
        .sort((a, b) => (b.n_awards || 0) - (a.n_awards || 0) || String(a.ticker).localeCompare(String(b.ticker)));
      if (!comps.length) { el.innerHTML = '<div class="pq-empty">Chưa có doanh nghiệp trong mẫu.</div>'; return; }
      const want = urlState ? String(params.get('ma') || '').toUpperCase() : '';
      const first = comps.find(c => c.ticker === want) || comps.find(c => (c.n_awards || 0) > 0) || comps[0];
      put(el, card('pq-drill', `<h3 class="chart-title">Danh sách gói thầu theo doanh nghiệp</h3>
        <div class="pq-ctl"><label>Mã <select data-pq-t>${comps.map(c => `<option value="${esc(c.ticker)}"${c === first ? ' selected' : ''}>${esc(c.ticker)} · ${esc(c.sector_label_vi || c.sector)}${(c.n_awards || 0) > 0 ? '' : ' (chưa có KQ trong mẫu)'}</option>`).join('')}</select></label>
        <label>Năm <select data-pq-y></select></label></div>
        <div data-pq-sum></div><div data-pq-list aria-live="polite"></div><div data-pq-src></div>`, ' pq-wide'));
      const selT = el.querySelector('[data-pq-t]'), selY = el.querySelector('[data-pq-y]');
      const sum = el.querySelector('[data-pq-sum]'), list = el.querySelector('[data-pq-list]'), src = el.querySelector('[data-pq-src]');
      let seqY = 0, wantY = urlState ? params.get('nam') : null;
      const loadYear = async () => {
        const t = selT.value, y = selY.value, my = ++seqY;
        if (!y) { list.innerHTML = '<div class="pq-empty">Chưa có kết quả trúng thầu trong mẫu.</div>'; put(src, srcRow(['company_index'])); return; }
        list.innerHTML = '<div class="pq-loading">Đang tải…</div>';
        try {
          const j = await P.getPackages(t, y === 'undated' ? 'undated' : Number(y));
          if (my !== seqY) return;
          list.innerHTML = `<p class="pq-muted">${intHtml(j.n_awards)} KQ ${y === 'undated' ? 'chưa rõ năm' : 'năm ' + esc(y)}. Giá trúng là giá cả gói (liên danh tính cả gói); phân bổ chỉ gồm phần có bằng chứng.</p>` + packagesHtml(j);
          put(src, srcRow(['packages/' + t + '/' + y], 'link từng dòng là bài/tài liệu gốc'));
        } catch (e) { if (my === seqY) { list.innerHTML = gapHtml(e, `${t} ${y}`); src.innerHTML = ''; } }
        setUrl('ma', t); setUrl('nam', y);
      };
      const pickTicker = () => {
        const t = selT.value, c = comps.find(x => x.ticker === t) || {};
        const years = P.packageYears(t);
        selY.innerHTML = years.map(y => `<option value="${esc(y)}">${y === 'undated' ? 'Chưa rõ năm' : esc(y)}</option>`).join('');
        const ys = years.map(String);
        // Mặc định: năm trọn gần nhất (trước năm của as_of), nếu không có thì năm gần nhất.
        const asOfY = Number(String(P.asOf() || '').slice(0, 4));
        const dated = ys.filter(y => y !== 'undated');
        selY.value = ys.includes(wantY) ? wantY : (dated.filter(y => Number(y) < asOfY).pop() || dated.pop() || ys[0] || '');
        wantY = null;
        selY.disabled = !years.length;
        sum.innerHTML = `<div class="pq-mini pq-mini-wide">
          <div><span>Số KQ</span><b>${intHtml(c.n_awards)}</b></div>
          <div><span>Ngày cụ thể / chỉ năm / chưa rõ năm</span><b>${intHtml(c.n_dated)} / ${intHtml(c.n_year_only)} / ${intHtml(c.n_undated)}</b></div>
          <div><span>Có mã e-GP</span><b>${intHtml(c.n_egp)}</b></div>
          <div><span>Tổng tham gia (mọi năm)</span><b>${tyHtml(c.participated_value_sum)} <small>tỷ</small></b></div>
          <div><span>Tỷ lệ thắng</span><b>${winHtml(c.win_rate, c.win_rate_reason)}</b></div></div>`;
        loadYear();
      };
      selT.addEventListener('change', pickTicker); selY.addEventListener('change', loadYear);
      pickTicker();
    }

    // ---------- khởi động ----------
    async function init() {
      if (!window.FSProcurement) { host.innerHTML = gapHtml(new Error('Không tải được loader.js'), 'loader'); return null; }
      try {
        P = await FSProcurement.load({base, verify});
        const m = await P.getManifest();
        const [cov, idx, pipe] = await Promise.all([P.getCoverage(), P.getCompanyIndex(), P.getPipeline()]);
        const idxByTicker = new Map((idx.companies || []).map(c => [c.ticker, c]));
        const nAll = s => ((s.rows || []).find(r => r.period === 'all') || {}).n_awards || 0;
        const labelOf = s => ((s.rows || [])[0] || {}).sector_label_vi || s.sector;
        const panesEl = $('panes');
        if (sector) {
          // Trang ngành: chỉ một ngành; mã của ngành chưa có KQ ghi rõ "chưa có kết quả trong mẫu".
          const sec = await P.getSector(sector);
          renderHead(m, cov, sectorCoverage(cov, sec), 'Ngành ' + labelOf(sec), false);
          panesEl.innerHTML = `<div class="pq-pane" id="${uid}-pane-${esc(sector)}"></div>`;
          await renderSector(panesEl.firstElementChild, sector, labelOf(sec), idxByTicker, pipe);
          renderDrill(idx, Array.isArray(sec.tickers) ? sec.tickers : []);
        } else {
          renderHead(m, cov, (cov.global && cov.global.global) || {}, '', true);
          const keys = P.sectorKeys();
          const secs = await Promise.all(keys.map(k => P.getSector(k)));
          const present = secs.filter(s => nAll(s) > 0).sort((a, b) => nAll(b) - nAll(a));
          const absent = secs.filter(s => !present.includes(s));
          const tabs = $('tabs');
          const paneOf = k => document.getElementById(uid + '-pane-' + k);
          tabs.innerHTML = present.map((s, i) => `<button type="button" class="tabbtn" role="tab" id="${uid}-tab-${esc(s.sector)}" aria-controls="${uid}-pane-${esc(s.sector)}" aria-selected="${i ? 'false' : 'true'}" tabindex="${i ? -1 : 0}" data-sector="${esc(s.sector)}">${esc(labelOf(s))} <small>${esc((s.tickers || []).filter(t => (idxByTicker.get(t) || {}).n_awards > 0).join(', '))}</small></button>`).join('');
          panesEl.innerHTML = present.map((s, i) => `<div class="pq-pane" role="tabpanel" id="${uid}-pane-${esc(s.sector)}" aria-labelledby="${uid}-tab-${esc(s.sector)}"${i ? ' hidden' : ''}></div>`).join('')
            + (absent.length ? `<p class="pq-muted">Chưa có kết quả trong mẫu: ${absent.map(s => `${esc(labelOf(s))} (${esc((s.tickers || []).join(', '))})`).join('; ')}.</p>` : '');
          if (!present.length) panesEl.innerHTML = '<div class="pq-empty">Chưa có ngành nào có kết quả trong mẫu.</div>';
          const select = key => {
            tabs.querySelectorAll('[role=tab]').forEach(b => { const on = b.dataset.sector === key; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
            panesEl.querySelectorAll('.pq-pane').forEach(p => { p.hidden = p.id !== uid + '-pane-' + key; });
            const s = present.find(x => x.sector === key);
            if (s) renderSector(paneOf(key), key, labelOf(s), idxByTicker, pipe);
            setUrl('nganh', key);
          };
          tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) select(b.dataset.sector); });
          tabs.addEventListener('keydown', e => {
            const bs = [...tabs.querySelectorAll('[role=tab]')], i = bs.indexOf(document.activeElement); if (i < 0) return;
            const j = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: bs.length - 1}[e.key]; if (j == null) return;
            e.preventDefault(); const b = bs[(j + bs.length) % bs.length]; b.focus(); select(b.dataset.sector);
          });
          const want = urlState ? params.get('nganh') : null;
          if (present.length) select(present.some(s => s.sector === want) ? want : present[0].sector);
          renderDrill(idx, null);
        }
        P.checkForUpdate().then(v => {
          if (v) $('update').innerHTML = `<div class="pq-warn">Đã có phiên bản dữ liệu mới <code>${esc(v)}</code>. Khối này vẫn hiển thị phiên bản <code>${esc(P.datasetVersion())}</code>; tải lại trang để xem bản mới.</div>`;
        });
        return P;
      } catch (e) {
        host.innerHTML = gapHtml(e, 'đấu thầu');
        host._pqMount = null;            // lần gọi mount sau thử lại (không giữ số cũ)
        return null;
      }
    }
    host._pqMount = init();
    return host._pqMount;
  }

  window.FSProcurementView = {mount};

  // Trang preview Dau-thau/: tự dựng vào [data-pq-auto].
  const autoboot = () => document.querySelectorAll('[data-pq-auto]').forEach(h => mount(h, {base: h.dataset.pqBase || undefined}));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoboot); else autoboot();
})();
