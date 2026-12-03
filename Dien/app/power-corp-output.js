/* Điện › Bức tranh ngành › 07 Sản lượng điện doanh nghiệp (03/12/2026).
   Chỉ sản lượng phát và sản lượng hợp đồng Qc từng nhà máy theo tháng (triệu kWh), không doanh thu.
   Dữ liệu: data/power-corp-output.js (scripts/build_power_corp_output.py). Thêm doanh nghiệp = thêm một mục trong file dữ liệu. */
(() => {
  'use strict';
  const D = window.POWER_CORP_OUTPUT;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const lab = m => 'T' + +m.slice(5, 7) + '/' + m.slice(2, 4);
  const TYPE = {gas: 'Điện khí', coal: 'Nhiệt điện than', hydro: 'Thủy điện', wind: 'Điện gió', solar: 'Điện mặt trời'};
  
  const mkCard = (id, title, sub, src) => {
    const c = el('div', 'card pp-card'); Object.assign(c.dataset, {blockId: id, updateKind: 'public', cadence: 'monthly', refreshStatus: 'snapshot'});
    c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pp-ctl pco-ctl" role="group" hidden></div><div class="pp-host" id="${id}-host"></div><div class="source-note">Nguồn: ${esc(src)}</div>`;
    return {el: c, host: c.querySelector('.pp-host'), ctl: c.querySelector('.pco-ctl')};
  };
  const draw = (host, key, co, series, o = {}) => {
    if (!window.ChartTypes) { host.textContent = ''; return; }
    const model = {key, categories: co.months.map(lab), series, unit: 'triệu kWh', digits: 0, stackable: !!o.stackable, native: o.native || 'bar', zeroBase: true, aria: o.aria || key};
    ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
  };
  const pillGroup = (box, label, items, get, set) => {
    box.hidden = items.length < 2; box.innerHTML = '';
    items.forEach(([k, t]) => { const b = el('button', '', esc(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(get() === k));
      b.addEventListener('click', () => { set(k); box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }); box.append(b); });
    box.setAttribute('aria-label', label);
  };

  function mount(pane) {
    if (!pane || pane.dataset.pcoDone || !D?.companies) return;
    pane.dataset.pcoDone = '1';
    const codes = Object.keys(D.companies); let code = codes[0], plantId = null;
    const bar = el('div', 'pp-ctl pco-co'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Doanh nghiệp');
    const body = el('div', 'pco-body');
    const mkBar = () => { bar.hidden = codes.length < 2; bar.innerHTML = '<span>Doanh nghiệp</span>'; codes.forEach(c => { const b = el('button', '', esc(c)); b.type = 'button'; b.setAttribute('aria-pressed', String(c === code)); b.addEventListener('click', () => { code = c; plantId = null; mkBar(); paint(); }); bar.append(b); }); };
    pane.append(bar, body);

    function paint() {
      const co = D.companies[code]; body.innerHTML = '';
      const sName = id => co.plants.find(p => p.id === id).name;
      const ser = data => co.plants.map(p => ({name: p.name, color: p.color, values: data[p.id].map(v => fin(v) ? v : null)}));
      const tp = [...new Set(co.plants.map(p => TYPE[p.type] || p.type))].join(', ');
      const head = el('div', 'pco-head', `<b>${esc(co.name)}</b><span>${esc(tp)} · ${co.plants.length} nhà máy · ${esc(lab(co.months[0]))} – ${esc(lab(co.months.at(-1)))}</span>`);
      const hasQc = !!co.qc, src = co.source || D.source;
      const c1 = mkCard('pco-output', 'Sản lượng phát theo nhà máy', 'triệu kWh · theo tháng', src);
      const c2 = hasQc ? mkCard('pco-qc', 'Sản lượng hợp đồng Qc theo nhà máy', 'triệu kWh · theo tháng', src) : null;
      const c3 = mkCard('pco-plant', hasQc ? 'Sản lượng phát và Qc từng nhà máy' : 'Sản lượng phát từng nhà máy', 'triệu kWh · theo tháng', src);
      const grid = el('div', 'grid ' + (hasQc ? 'two ' : '') + 'pco-grid'); grid.append(c1.el); if (c2) grid.append(c2.el);
      body.append(head, grid, c3.el);
      draw(c1.host, `pco-${code}-out`, co, ser(co.output), {stackable: true, native: 'stack', aria: 'Sản lượng phát theo nhà máy'});
      if (c2) draw(c2.host, `pco-${code}-qc`, co, ser(co.qc), {stackable: true, native: 'stack', aria: 'Sản lượng Qc theo nhà máy'});
      plantId = plantId || co.plants[0].id;
      const one = () => draw(c3.host, `pco-${code}-${plantId}`, co, [
        {name: 'Sản lượng phát', color: '#2938A8', values: co.output[plantId]}, ...(hasQc ? [{name: 'Sản lượng Qc', color: '#C98A00', values: co.qc[plantId]}] : [])], {aria: `${sName(plantId)}: sản lượng phát${hasQc ? ' và Qc' : ''}`});
      pillGroup(c3.ctl, 'Nhà máy', co.plants.map(p => [p.id, p.name]), () => plantId, k => { plantId = k; one(); });
      one();
    }
    mkBar(); paint();
  }
  window.PowerCorpOutput = {mount};
  const CSS = `.pco-head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin:0 0 12px}.pco-head b{font-size:16px}.pco-head span{color:var(--muted,#7a8399);font-size:13px}
.pco-co{margin:0 0 12px}.pco-co>span{font-size:12px;color:var(--muted,#7a8399);margin-right:4px}.pco-grid{margin-bottom:14px}
.pco-ctl[hidden],.pco-co[hidden]{display:none}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
})();
