/* Điện › Bức tranh ngành › 06 Sản lượng doanh nghiệp (03/12/2026).
   Chart so sánh các năm theo tháng (T1–T12), chọn chỉ tiêu (sản lượng phát / Qc) và nhà máy (cộng các nhà máy đang chọn).
   Chỉ sản lượng điện, không doanh thu. Dữ liệu: data/power-corp-output.js (scripts/build_power_corp_output.py); thêm doanh nghiệp = thêm một mục trong file dữ liệu. */
(() => {
  'use strict';
  const D = window.POWER_CORP_OUTPUT;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const lab = m => 'T' + +m.slice(5, 7) + '/' + m.slice(2, 4);
  const TYPE = {gas: 'Điện khí', coal: 'Nhiệt điện than', hydro: 'Thủy điện', wind: 'Điện gió', solar: 'Điện mặt trời'};
  const YEAR_COLOR = {2023: '#9AA3C7', 2024: '#3A3AA0', 2025: '#86C5C5', 2026: '#7A2850'};
  const MONTHS = Array.from({length: 12}, (_, i) => 'T' + (i + 1));

  function mount(pane, only) {  // only='solar': chỉ phần điện mặt trời của các doanh nghiệp nhiệt điện (vd. Điện mặt trời Vĩnh Tân 2 của PGV)
    if (!pane || pane.dataset.pcoDone || !D?.companies) return;
    pane.dataset.pcoDone = '1';
    const kindOk = p => only === 'solar' ? p.type === 'solar' : (p.type !== 'hydro' && p.type !== 'solar');
    const codes = Object.keys(D.companies).filter(c => D.companies[c].plants.some(kindOk));
    if (!codes.length) return;
    let code = codes[0], metric = 'output', picked = null;
    const bar = el('div', 'pp-ctl pco-co'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Doanh nghiệp');
    const body = el('div', 'pco-body');
    // Hai nhóm: Nhiệt điện (POW, PGV) và Thủy điện (Hydropower Generation Monitor, power-hydro-monitor.js)
    const group = el('div', 'pp-ctl pco-group'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Nhóm doanh nghiệp');
    const thermal = el('div', 'pco-thermal'), hydro = el('div', 'pco-hydro'), solar = el('div', 'pco-solar'); hydro.hidden = true; solar.hidden = true;
    // Nhóm điện gió & mặt trời: thanh chọn doanh nghiệp (Tất cả / CHP / REE / PGV) vừa chọn khối sản lượng vừa lọc bản đồ; giữ vị trí cuộn.
    const soBar = (w, w2, w3) => {
      const opts = [['all', 'Tất cả', null], ['CHP', 'CHP', [w]], ['REE', 'REE', [w2]], ['PGV', 'PGV', [w3]]], sb = el('div', 'pp-ctl pco-co pco-so-co'); sb.setAttribute('role', 'group'); sb.setAttribute('aria-label', 'Doanh nghiệp');
      const pick = (k, silent) => { const se = document.scrollingElement, t0 = sb.getBoundingClientRect().top; [w, w2, w3].forEach(x => { x.hidden = k !== 'all' && !opts.find(o => o[0] === k)[2].includes(x); });
        sb.innerHTML = '<span>Doanh nghiệp</span>'; opts.forEach(([c, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(c === k)); b.addEventListener('click', () => pick(c)); sb.append(b); });
        const codes = k === 'all' ? null : [k]; if (!silent) { (window.CorpCo = window.CorpCo || {}).solar = codes; window.dispatchEvent(new CustomEvent('corp-co', {detail: {group: 'solar', codes}})); }
        se.scrollTop += sb.getBoundingClientRect().top - t0; };
      solar.__pick = pick; pick('all'); const head = solar.querySelector('.pco-head'); head ? head.after(sb) : solar.prepend(sb);
    };
    // Chip doanh nghiệp trên bản đồ điều khiển ngược lại thanh chọn: nhiệt điện chỉ đổi khi bản đồ đang chọn đúng một doanh nghiệp có chart; gió & mặt trời chọn khối tương ứng, nhiều hơn một thì về "Tất cả".
    if (!only) window.addEventListener('corp-co-ui', e => {
      const g = e.detail?.group, codes0 = e.detail?.codes || [];
      if (g === 'thermal' && codes0.length === 1 && codes.includes(codes0[0]) && codes0[0] !== code) { code = codes0[0]; metric = 'output'; picked = null; mkBar(); quiet = true; try { paint(); } finally { quiet = false; } }
      if (g === 'solar' && solar.dataset.done && solar.__pick) { const k = codes0.length === 1 && ['CHP', 'REE', 'PGV'].includes(codes0[0]) ? codes0[0] : 'all'; solar.__pick(k, true); }
    });
    const setGroup = g => { thermal.hidden = g !== 'thermal'; hydro.hidden = g !== 'hydro'; solar.hidden = g !== 'solar'; if (g === 'solar' && !solar.dataset.done) { solar.dataset.done = '1'; solar.append(el('div', 'pco-head', '<b>Điện gió và điện mặt trời</b><span>CHP (Cư Jút) và REE · số liệu vận hành lịch sử</span>')); const w = el('div'); solar.append(w); window.PowerChp?.mount(w, 'chp-cu-jut'); const w2 = el('div', 'pco-ree'); w2.style.marginTop = '22px'; solar.append(w2); window.PowerRee?.mountRenew(w2); const w3 = el('div', 'pco-sol-thermal'); w3.style.marginTop = '22px'; solar.append(w3); mount(w3, 'solar'); soBar(w, w2, w3); } group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === g))); if (g === 'hydro') window.PowerHydroMonitor?.mount(hydro); { const pane = {thermal, hydro, solar}[g], mk = window.CorpMapGroups?.[g]; if (mk && pane && !pane.dataset.cm) { pane.dataset.cm = '1'; const h = el('div', 'cm-host'); pane.prepend(h); if (g === 'thermal') pane.prepend(bar); if (g === 'solar') { const sb = solar.querySelector('.pco-so-co'); if (sb) pane.prepend(sb); } try { mk(h); } catch (e) { console.error('[corp-map]', g, e); } } } window.dispatchEvent(new Event('resize')); };  /* bản đồ nhà máy (corp-map.js): mỗi nhóm đăng ký window.CorpMapGroups[nhóm] */
    [['thermal', 'Nhiệt điện'], ['hydro', 'Thủy điện'], ['solar', 'Điện gió & mặt trời']].forEach(([g, tx]) => { const b = el('button', '', tx); b.type = 'button'; b.dataset.g = g; b.setAttribute('aria-pressed', String(g === 'thermal')); b.addEventListener('click', () => setGroup(g)); group.append(b); });
    if (only) { pane.append(bar, body); } else { pane.append(group, thermal, hydro, solar); thermal.append(bar, body); }
    if (!only) queueMicrotask(() => setGroup('thermal'));  // mở nhóm mặc định: dựng bản đồ nhiệt điện
    const mkBar = () => { bar.hidden = codes.length < 2; bar.innerHTML = '<span>Doanh nghiệp</span>'; codes.forEach(c => { const b = el('button', '', esc(c)); b.type = 'button'; b.setAttribute('aria-pressed', String(c === code)); b.addEventListener('click', () => { code = c; metric = 'output'; picked = null; mkBar(); paint(); }); bar.append(b); }); };

    // Chọn doanh nghiệp dựng lại cả khối chart nên trang bị co lại rồi nhảy lên đầu: giữ chiều cao tối thiểu và neo vị trí khối `body` trong khung nhìn.
    let quiet = false;  // đang đồng bộ từ chip của bản đồ: không đẩy ngược lại bản đồ
    function paint() {
      const se = document.scrollingElement, t0 = body.getBoundingClientRect().top; body.style.minHeight = body.offsetHeight + 'px';
      try { paintInner(); } finally { se.scrollTop += body.getBoundingClientRect().top - t0; requestAnimationFrame(() => { body.style.minHeight = ''; }); }
      if (!only && !quiet) { (window.CorpCo = window.CorpCo || {}).thermal = [code]; window.dispatchEvent(new CustomEvent('corp-co', {detail: {group: 'thermal', codes: [code]}})); }  // bản đồ theo doanh nghiệp đang chọn
    }
    function paintInner() {
      const co0 = D.companies[code], co = {...co0, plants: co0.plants.filter(kindOk)};  // nhóm nhiệt điện: phần thủy điện (Buôn Kuốp, VSH…) chuyển sang nhóm Thủy điện
      body.innerHTML = '';
      const hasQc = !!co.qc; picked = picked || new Set(co.plants.map(p => p.id));
      const tp = [...new Set(co.plants.map(p => TYPE[p.type] || p.type))].join(', ');
      const head = el('div', 'pco-head', `<b>${esc(co.name)}</b><span>${esc(tp)} · ${co.plants.length} nhà máy · ${esc(lab(co.months[0]))} – ${esc(lab(co.months.at(-1)))}</span>`);
      const card = el('div', 'card pp-card'); Object.assign(card.dataset, {noRecap: '1', blockId: 'pco-yoy', updateKind: 'public', cadence: 'monthly', refreshStatus: 'snapshot'});
      card.innerHTML = '<div class="chart-title"></div><div class="chart-sub">triệu kWh · theo tháng, so sánh các năm</div><div class="pp-ctl pco-metric" role="group" aria-label="Chỉ tiêu"></div><div class="pp-ctl pco-plants" role="group" aria-label="Nhà máy"></div><div class="pp-host" id="pco-yoy-host"></div><div class="source-note"></div>';
      body.append(head, card);
      const title = card.querySelector('.chart-title'), mBox = card.querySelector('.pco-metric'), pBox = card.querySelector('.pco-plants'), host = card.querySelector('#pco-yoy-host'), note = card.querySelector('.source-note');
      const metrics = [['output', 'Sản lượng phát'], ...(hasQc ? [['qc', 'Sản lượng Qc']] : [])];

      const draw = () => {
        const data = metric === 'qc' ? co.qc : co.output;
        const years = [...new Set(co.months.map(m => m.slice(0, 4)))];
        const est = new Set(co.estimated || []);
        const estMonths = new Set([...est].map(e => +e.slice(5)));
        const cats = MONTHS.map((m, k) => estMonths.has(k + 1) ? m + '*' : m);  // * = tháng có số ước tính ở ít nhất một năm
        const series = years.map(y => ({name: y, color: YEAR_COLOR[y] || '#7a8399',
          conf: MONTHS.map((_, k) => !est.has(`${y}-${String(k + 1).padStart(2, '0')}`)),  // false = số ước tính, vẽ cột nhạt
          values: MONTHS.map((_, k) => {
          const i = co.months.indexOf(`${y}-${String(k + 1).padStart(2, '0')}`);
          if (i < 0) return null;
          let s = 0, n = 0; co.plants.forEach(p => { if (picked.has(p.id)) { const v = data[p.id][i]; if (fin(v)) { s += v; n++; } } });
          return n ? Math.round(s * 10) / 10 : null;
        })}));
        const names = co.plants.filter(p => picked.has(p.id)).map(p => p.name);
        title.textContent = `${metric === 'qc' ? 'Sản lượng Qc' : 'Sản lượng phát'} theo tháng (triệu kWh)`;
        const model = {key: `pco-${code}-${metric}-${[...picked].sort().join('+')}`, categories: cats, series, unit: 'triệu kWh', digits: 0, stackable: false, native: 'bar', zeroBase: true, aria: `${co.name}: ${title.textContent}. ${names.join(', ')}`};
        if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, 'bar'); }); else host.textContent = '';
        note.textContent = 'Nguồn: ' + (co.source || D.source) + (co.estimate_note ? '. ' + co.estimate_note + ' (cột nhạt, tháng có dấu *)' : '');
      };
      const pills = (box, items, isOn, toggle) => { box.innerHTML = ''; items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(isOn(k))); b.addEventListener('click', () => { toggle(k); pills(box, items, isOn, toggle); draw(); }); box.append(b); }); };
      pills(mBox, metrics, k => k === metric, k => { metric = k; });
      mBox.hidden = metrics.length < 2;
      pills(pBox, co.plants.map(p => [p.id, p.name]), k => picked.has(k), k => { if (picked.has(k)) { if (picked.size > 1) picked.delete(k); } else picked.add(k); });
      draw();
    }
    mkBar(); paint();
  }
  window.PowerCorpOutput = {mount};
  const CSS = `.pco-head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin:0 0 12px}.pco-head b{font-size:16px}.pco-head span{color:var(--muted,#7a8399);font-size:13px}
.pco-co{margin:0 0 12px}.pco-co>span{font-size:12px;color:var(--muted,#7a8399);margin-right:4px}.pco-co[hidden],.pco-metric[hidden]{display:none}
.pco-group{margin:0 0 14px}.pco-group button{font-size:13px;padding:6px 16px}.pco-group button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}.pco-hydro[hidden],.pco-thermal[hidden],.pco-solar[hidden]{display:none}
.pco-plants button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
})();
