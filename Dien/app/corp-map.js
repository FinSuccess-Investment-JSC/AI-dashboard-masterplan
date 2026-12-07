/* Điện › Bức tranh ngành › 06 Sản lượng doanh nghiệp: bản đồ vị trí nhà máy của các doanh nghiệp (07/12/2026, theo yêu cầu người dùng).
   Lõi dùng chung cho 3 nhóm (nhiệt điện khí/than, thủy điện, điện gió & mặt trời). Mỗi nhóm có module riêng (corp-map-thermal.js, corp-map-hydro.js,
   corp-map-re.js) tự dựng dữ liệu nhà máy rồi gọi CorpMap.mount(host, cfg). Không dùng ảnh nền (tile): nền Natural Earth từ app/vn-base.js, Hoàng Sa,
   Trường Sa thuộc Việt Nam, giống bản đồ Tổng quan ngành (power-plant-map.js).

   cfg = {
     title, sub, note,                       // tiêu đề thẻ, dòng phụ, ghi chú nguồn dưới bản đồ
     companies: [{code, name, color}],       // doanh nghiệp (chip lọc + màu bubble)
     plants: [{id, name, company, lat, lon, mw, status, type, approx, rows, src, extra}],
        // status: 'op' (vận hành, tô đặc) | 'con' (đang xây, viền rỗng) | 'plan' (quy hoạch, viền đứt); mw = null → hiện N/A, chấm nhỏ cố định
        // approx: true = tọa độ ước lượng (vẽ viền đứt + ghi chú trong popup); rows: [[nhãn, giá trị]] hiện trong popup; src: [[nhãn, url]]
        // lat/lon thiếu → không vẽ, nhưng vẫn đếm vào "chưa có tọa độ" ở dòng tổng hợp
     layers: (map, L, api) => [{key, name, layer, on}],   // lớp phụ (sông, đường ống, ...) có nút bật/tắt
     legend: [[màu, nhãn]], view: [[lat0, lon0], [lat1, lon1]], height: 520,
     sizeUnit: 'MW', onSelect: plant => {}
   }
   Trả về api {map, L, redraw(), select(id)}. Chỉ vẽ dữ liệu có thật; trường thiếu ghi N/A, không điền số giả. */
(() => {
  'use strict';
  const LEAF_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
  const LEAF_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
  const ST = {op: 'Đang vận hành', con: 'Đang xây dựng', plan: 'Quy hoạch', div: 'Đã thoái vốn'};
  const radius = mw => fin(mw) ? Math.max(4.5, Math.min(26, 0.62 * Math.sqrt(mw))) : 4;   // diện tích bubble ∝ MW

  function load(url, css) {
    return new Promise((ok, no) => {
      if (css) { if (document.querySelector(`link[href="${url}"]`)) return ok(); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url; l.onload = ok; l.onerror = no; document.head.append(l); return; }
      if (document.querySelector(`script[src="${url}"]`) && (url !== LEAF_JS || window.L)) return ok();
      const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = no; document.head.append(s);
    });
  }
  const here = () => { const s = document.querySelector('script[src*="corp-map.js"]'); return s ? s.src.replace(/corp-map\.js.*$/, '') : 'app/'; };

  function mount(host, cfg) {
    if (!host || host.dataset.cmReady) return null; host.dataset.cmReady = '1';
    host.innerHTML = '<div class="cm-loading">Đang tải bản đồ…</div>';
    const need = [load(LEAF_CSS, true), load(LEAF_JS)];
    if (!window.GAS_BASE) need.push(load(here() + 'vn-base.js'));
    let api = null;
    Promise.all(need).then(() => { api = build(host, cfg); host.__cm = api; })
      .catch(e => { console.error('[corp-map]', e); host.innerHTML = '<div class="cm-loading">Không tải được thư viện bản đồ (Leaflet, cdnjs) hoặc nền bản đồ.</div>'; });
    return {get api() { return api; }};
  }

  function build(host, cfg) {
    const L = window.L, plants = cfg.plants || [], companies = cfg.companies || [];
    const color = Object.fromEntries(companies.map(c => [c.code, c.color])), cname = Object.fromEntries(companies.map(c => [c.code, c.name || c.code]));
    const S = {co: new Set(companies.map(c => c.code)), st: new Set(['op', 'con', 'plan', 'div'].filter(s => plants.some(p => p.status === s))), layers: {}};
    // Thành viên doanh nghiệp: mặc định theo p.company; cfg.match(p, code) cho phép một nhà máy thuộc nhiều doanh nghiệp (vd. REE theo lợi ích kinh tế, không theo chủ tài sản)
    const codesOf = p => companies.map(c => c.code).filter(c => S.co.has(c) && (cfg.match ? cfg.match(p, c) : p.company === c));
    const noGeo = plants.filter(p => !fin(p.lat) || !fin(p.lon));
    host.innerHTML = `<div class="card pp-card cm-card" data-no-recap="1" data-no-fold="1">
      <div class="chart-title">${esc(cfg.title || 'Vị trí nhà máy')}</div>${cfg.sub ? `<div class="chart-sub">${esc(cfg.sub)}</div>` : ''}
      <div class="cm-ctl"><div class="cm-seg cm-co" role="group" aria-label="Doanh nghiệp"></div><div class="cm-seg cm-st" role="group" aria-label="Trạng thái"></div><div class="cm-seg cm-ly" role="group" aria-label="Lớp bản đồ"></div></div>
      <div class="cm-wrap"><div class="cm-map" style="height:${cfg.height || 520}px"></div><div class="cm-legend"></div></div>
      <div class="cm-sum"></div><div class="source-note cm-note">${cfg.note || ''}</div></div>`;
    const el = host.querySelector('.cm-map');
    const map = L.map(el, {zoomSnap: 0.25, minZoom: 5, maxZoom: 12, attributionControl: false, maxBounds: [[3.5, 99.5], [25.5, 121]], maxBoundsViscosity: 0.8, zoomControl: true});
    map.fitBounds(cfg.view || [[8.2, 102.0], [23.6, 110.5]]);
    L.control.attribution({prefix: false}).addAttribution('Natural Earth · OpenStreetMap').addTo(map);
    L.geoJSON(window.GAS_BASE, {interactive: false, style: f => f.properties.role === 'nb' ? {color: '#c6ccda', weight: 0.6, fillColor: '#eef0f5', fillOpacity: 1} : {color: '#9aa6c4', weight: 0.8, fillColor: '#ffffff', fillOpacity: 1}}).addTo(map);
    [[16.45, 112.05, 'QĐ. Hoàng Sa (Việt Nam)'], [9.6, 114.3, 'QĐ. Trường Sa (Việt Nam)']].forEach(([la, lo, t]) => L.marker([la, lo], {interactive: false, icon: L.divIcon({className: 'cm-isl', html: esc(t), iconSize: null})}).addTo(map));
    const layer = L.layerGroup().addTo(map);
    const group = host.closest('.pco-thermal') ? 'thermal' : host.closest('.pco-hydro') ? 'hydro' : 'solar';
    const api = {map, L, host, setCompanies: codes => { S.co = new Set(codes && codes.length ? codes : companies.map(c => c.code)); host.querySelectorAll('.cm-co button[data-c]').forEach(b => b.setAttribute('aria-pressed', String(S.co.has(b.dataset.c)))); draw(); },
      redraw: () => draw(), select: id => { const p = plants.find(x => x.id === id); if (p?.__m) { map.setView([p.lat, p.lon], Math.max(map.getZoom(), 8)); p.__m.openPopup(); } }};

    // lớp phụ do nhóm cung cấp (sông, đường ống, vùng...)
    const extra = (cfg.layers ? cfg.layers(map, L, api) : []) || [];
    const lyBox = host.querySelector('.cm-ly');
    extra.forEach(x => { S.layers[x.key] = x.on !== false; if (S.layers[x.key]) x.layer.addTo(map); });
    lyBox.innerHTML = extra.length ? '<span>Lớp</span>' + extra.map(x => `<button type="button" data-k="${esc(x.key)}" aria-pressed="${S.layers[x.key]}">${esc(x.name)}</button>`).join('') : '';
    lyBox.hidden = !extra.length;
    lyBox.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = extra.find(y => y.key === b.dataset.k); S.layers[x.key] = !S.layers[x.key]; b.setAttribute('aria-pressed', S.layers[x.key]); S.layers[x.key] ? x.layer.addTo(map) : map.removeLayer(x.layer); });

    const coBox = host.querySelector('.cm-co'), stBox = host.querySelector('.cm-st');
    coBox.innerHTML = '<span>Doanh nghiệp</span><button type="button" class="cm-act" data-act="all">Chọn tất cả</button><button type="button" class="cm-act" data-act="none">Bỏ chọn tất cả</button>' + companies.map(c => `<button type="button" data-c="${esc(c.code)}" aria-pressed="true" style="--c:${esc(c.color)}"><i></i>${esc(c.code)}</button>`).join('');
    coBox.hidden = companies.length < 2;  // cả 3 nhóm đều có chip doanh nghiệp kèm Chọn/Bỏ chọn tất cả; thanh chọn phía trên (nhiệt điện, gió & mặt trời) và Monitor (thủy điện) đặt lại lựa chọn này
    stBox.innerHTML = '<span>Trạng thái</span>' + ['op', 'con', 'plan', 'div'].filter(s => plants.some(p => p.status === s)).map(s => `<button type="button" data-s="${s}" aria-pressed="${S.st.has(s)}">${ST[s]}</button>`).join('');
    stBox.hidden = stBox.querySelectorAll('button').length < 2;
    const notify = () => window.dispatchEvent(new CustomEvent('corp-co-ui', {detail: {group, codes: [...S.co]}}));  // chỉ khi người dùng bấm chip trên bản đồ; chart bên dưới nghe để đồng bộ hai chiều
    coBox.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.act) { S.co = new Set(b.dataset.act === 'all' ? companies.map(x => x.code) : []); coBox.querySelectorAll('button[data-c]').forEach(x => x.setAttribute('aria-pressed', String(S.co.has(x.dataset.c)))); draw(); notify(); return; }  // chọn/bỏ chọn tất cả để xem từng doanh nghiệp
      const c = b.dataset.c; S.co.has(c) ? S.co.delete(c) : S.co.add(c); b.setAttribute('aria-pressed', S.co.has(c)); draw(); notify(); });
    stBox.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset.s; S.st.has(s) ? S.st.delete(s) : S.st.add(s); b.setAttribute('aria-pressed', S.st.has(s)); draw(); });

    const popup = p => `<div class="cm-pop"><b>${esc(p.name)}</b><div class="cm-pop-sub">${esc(cname[p.company] || p.company || '')} · ${ST[p.status] || 'N/A'}${p.type ? ' · ' + esc(p.type) : ''}</div>
      <table data-no-fold="1">${[['Công suất', fin(p.mw) ? nf(p.mw, p.mw % 1 ? 1 : 0) + ' ' + (cfg.sizeUnit || 'MW') : 'N/A'], ...(p.rows || [])].map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v == null || v === '' ? '<span class="cm-na">N/A</span>' : v}</td></tr>`).join('')}</table>
      ${p.approx ? '<div class="cm-pop-warn">Tọa độ là ước lượng theo địa danh, chưa xác minh bằng nguồn công bố.</div>' : ''}
      ${(p.src || []).length ? `<div class="cm-pop-src">${p.src.map(([t, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)).join(' · ')}</div>` : ''}</div>`;

    function draw() {
      layer.clearLayers();
      const vis = plants.filter(p => codesOf(p).length && S.st.has(p.status) && fin(p.lat) && fin(p.lon));
      const seenXY = {}; vis.forEach(p => { const k = p.lat.toFixed(4) + ',' + p.lon.toFixed(4); p.__dup = seenXY[k] = (seenXY[k] || 0) + 1; });  // cùng một điểm: nhích hiển thị, không đổi dữ liệu
      vis.slice().sort((a, b) => (b.mw || 0) - (a.mw || 0)).forEach(p => {  // vẽ nhà máy lớn trước, nhỏ sau để không bị che
        const ms = (cfg.markStyle && cfg.markStyle(p, S)) || {}, col = ms.color || color[p.company] || '#2938A8', r = radius(p.mw), solid = p.status === 'op', dash = p.status === 'plan' || p.approx || p.status === 'div' || ms.dash;
        const off = p.__dup > 1 ? 0.04 * (p.__dup - 1) : 0;
        const m = L.circleMarker([p.lat + off, p.lon + off], {radius: r, color: col, weight: p.status === 'op' ? 1.2 : 2, dashArray: dash ? '3 3' : null, fillColor: col, fillOpacity: solid ? 0.62 : (p.status === 'con' ? 0.12 : 0.05)}).addTo(layer);
        m.bindTooltip(`${esc(p.name)} · ${fin(p.mw) ? nf(p.mw, p.mw % 1 ? 1 : 0) + ' ' + (cfg.sizeUnit || 'MW') : 'N/A'}`, {direction: 'top', className: 'cm-tip'});
        m.bindPopup(popup(p), {maxWidth: 340}); m.on('click', () => cfg.onSelect && cfg.onSelect(p)); p.__m = m;
      });
      // tổng hợp theo doanh nghiệp
      const by = {}, uniq = new Set(); plants.filter(p => S.st.has(p.status)).forEach(p => { const cs = codesOf(p); if (!cs.length) return; uniq.add(p); cs.forEach(c => { const o = by[c] ||= {n: 0, mw: 0, nomw: 0}; o.n++; fin(p.mw) ? o.mw += p.mw : o.nomw++; }); });
      const tot = [...uniq].reduce((a, p) => ({n: a.n + 1, mw: a.mw + (fin(p.mw) ? p.mw : 0)}), {n: 0, mw: 0});
      const mwf = v => nf(v, v % 1 ? 1 : 0), custom = cfg.summary ? cfg.summary(S, [...uniq], noGeo) : null;
      host.querySelector('.cm-sum').innerHTML = custom || (`<b>${nf(tot.n)}</b> nhà máy · <b>${mwf(tot.mw)}</b> ${cfg.sizeUnit || 'MW'}` + (companies.length > 1 ? ' — ' + companies.filter(c => by[c.code]).map(c => `<span style="color:${esc(c.color)}"><b>${esc(c.code)}</b></span> ${nf(by[c.code].n)} NM / ${mwf(by[c.code].mw)} ${cfg.sizeUnit || 'MW'}${by[c.code].nomw ? ` (+${by[c.code].nomw} chưa có công suất)` : ''}`).join(' · ') : '') + (cfg.match && companies.length > 1 ? ' <span class="cm-na">(một nhà máy có thể thuộc nhiều doanh nghiệp theo chuỗi sở hữu; tổng tính theo nhà máy duy nhất)</span>' : '') + (noGeo.length ? ` · <span class="cm-na">${noGeo.length} nhà máy chưa có tọa độ nên không vẽ</span>` : ''));
      host.dispatchEvent(new Event('cm-redrawn'));  // để module nhóm tô lại marker (vd. tô theo lưu vực)
    }
    host.querySelector('.cm-legend').innerHTML = `<div class="cm-lg-t">Chú giải</div>${companies.map(c => `<div><i style="background:${esc(c.color)}"></i>${esc(c.name || c.code)}</div>`).join('')}
      ${(cfg.legend || []).map(([c, t]) => `<div><i style="background:${esc(c)}"></i>${esc(t)}</div>`).join('')}
      <div class="cm-lg-t">Cỡ bubble ∝ công suất</div><div class="cm-sz">${[50, 200, 1000].map(v => `<span><i style="width:${2 * radius(v)}px;height:${2 * radius(v)}px"></i>${nf(v)}</span>`).join('')}</div>
      <div class="cm-lg-t">Kiểu viền</div><div><i class="cm-s-op"></i>Vận hành</div><div><i class="cm-s-con"></i>Đang xây</div><div><i class="cm-s-plan"></i>Quy hoạch / tọa độ ước lượng</div>`;
    new ResizeObserver(() => map.invalidateSize()).observe(el);
    draw();
    window.addEventListener('corp-co', e => { if (e.detail && e.detail.group === group && host.isConnected) api.setCompanies(e.detail.codes); });
    if (window.CorpCo && group in window.CorpCo) api.setCompanies(window.CorpCo[group]);   // đồng bộ lựa chọn đã có trước khi bản đồ tải xong
    return api;
  }

  /* Gắn vào ô nhóm của tab 06 (power-corp-output.js gọi window.CorpMapGroups[nhóm](pane) lần đầu mở nhóm). */
  const css = `.cm-card{margin:0 0 14px}.cm-loading{padding:40px 0;text-align:center;color:var(--muted,#7a8399);font-size:13px}
.cm-ctl{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px}.cm-seg{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px}.cm-seg>span{font:700 11px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--muted,#7a8399);margin-right:4px}
.cm-seg button{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:999px;padding:3px 10px;font:600 12px Inter,sans-serif;cursor:pointer}
.cm-seg button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}.cm-seg button.cm-act{background:transparent;color:#2938A8;border-style:dashed}.cm-seg button.cm-act:hover{background:rgba(41,56,168,.08)}.cm-co button i{width:9px;height:9px;border-radius:50%;background:var(--c);border:1.5px solid #fff}
.cm-wrap{position:relative;border:1px solid var(--line,#e3e7f0);border-radius:12px;overflow:hidden;background:#f7f8fb}.cm-map{width:100%;background:#f7f8fb}
.cm-legend{position:absolute;right:10px;top:10px;z-index:500;background:rgba(255,255,255,.94);border:1px solid var(--line,#e3e7f0);border-radius:10px;padding:8px 10px;font:500 11px Inter,sans-serif;color:var(--ink2,#3b4256);max-width:210px;max-height:calc(100% - 20px);overflow:auto}
.cm-legend>div{display:flex;align-items:center;gap:6px;margin:2px 0}.cm-legend i{display:inline-block;width:10px;height:10px;border-radius:50%}.cm-lg-t{font:700 10px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--muted,#7a8399);margin:6px 0 2px!important}
.cm-sz{display:flex;align-items:flex-end;gap:8px}.cm-sz span{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:10px}.cm-sz i{background:#9aa6c4!important;opacity:.5}
.cm-s-op{background:#2938A8!important;opacity:.62}.cm-s-con{border:2px solid #2938A8;background:transparent!important}.cm-s-plan{border:2px dashed #2938A8;background:transparent!important}
.cm-sum{font-size:12.5px;color:var(--ink2,#3b4256);margin:8px 0 2px;line-height:1.6}.cm-na{color:var(--muted,#7a8399)}
.cm-isl{font:600 10.5px Inter,sans-serif;color:#7a8399;white-space:nowrap;transform:translate(-50%,-50%)}.cm-tip{font:600 11.5px Inter,sans-serif}
.cm-pop{font:500 12px Inter,sans-serif;min-width:230px}.cm-pop b{font-size:13px;color:#1D2678}.cm-pop-sub{color:#7a8399;margin:1px 0 6px}.cm-pop table{border-collapse:collapse;width:100%}
.cm-pop table th,.cm-pop table td{font:500 12px Inter,sans-serif;line-height:1.4;padding:2px 8px 2px 0;border:0;background:none;vertical-align:top}.cm-pop table th{font-weight:600;color:#7a8399;white-space:nowrap}.cm-pop-warn{margin-top:6px;color:#9a6a00;font-size:11px}.cm-pop-src{margin-top:6px;font-size:11px}
@media (max-width:900px){.cm-legend{position:static;max-width:none;border-radius:0;border:0;border-top:1px solid var(--line,#e3e7f0)}}`;
  const sty = document.createElement('style'); sty.textContent = css; document.head.append(sty);
  window.CorpMap = {mount};
  window.CorpMapGroups = window.CorpMapGroups || {};   // {thermal|hydro|solar: pane => void}, do module từng nhóm đăng ký
})();
