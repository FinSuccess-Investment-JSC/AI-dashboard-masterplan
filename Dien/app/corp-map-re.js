/* Bản đồ nhà máy nhóm điện gió và điện mặt trời (Điện › Bức tranh ngành › 06 Sản lượng doanh nghiệp), 07/12/2026.
   Dữ liệu: data/corp-map-re.js (window.CORP_MAP_DATA.re, sinh từ data/power-plants.json + data/solar/potential.json + data/hydro/ree.json + data/hydro/chp.json).
   Đăng ký window.CorpMapGroups.solar = host => CorpMap.mount(host, cfg). Phân biệt gió / mặt trời bằng biểu tượng (cánh quạt / tia nắng) phủ trên bubble
   và chip lọc loại (module tự thêm, không sửa lõi corp-map.js). Màu bubble theo doanh nghiệp chính; trường thiếu = N/A, không bịa số. */
(() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
  const REL = {own: 'sở hữu trực tiếp', subsidiary: 'công ty con', associate: 'công ty liên kết', indirect: 'sở hữu gián tiếp'};
  const NAME = {GEG: 'GEG · Điện Gia Lai', REE: 'REE · Cơ Điện Lạnh', PC1: 'PC1 · Tập đoàn PC1', HDG: 'HDG · Hà Đô', BCG: 'BCG · Bamboo Capital (hủy niêm yết 07/2026)', GEX: 'GEX · GELEX', TTA: 'TTA · Trường Thành',
    PGV: 'PGV · EVNGENCO3', CHP: 'CHP · TĐ Miền Trung', TMP: 'TMP · TĐ Thác Mơ', VSH: 'VSH · Vĩnh Sơn – Sông Hinh', SBH: 'SBH · Sông Ba Hạ', DNH: 'DNH · Đa Nhim – Hàm Thuận', GHC: 'GHC · TĐ Gia Lai', POW: 'POW · PV Power'};
  const COLOR = {GEG: '#2938A8', REE: '#E8710A', PC1: '#0E9F6E', HDG: '#C2185B', BCG: '#7B3FC4', GEX: '#00897B', TTA: '#B8860B', PGV: '#455A64', CHP: '#D32F2F', TMP: '#0288D1', VSH: '#6D4C41', SBH: '#8E9A00', DNH: '#EC6FA2', GHC: '#26A69A', POW: '#8A8F9B'};

  // loại hình: chỉ phân loại khi dữ liệu có căn cứ (tên dự án hoặc cơ chế giá); còn lại ghi "chưa phân loại"
  function typeOf(d) {
    const n = d.name.toLowerCase(), ppa = (d.ppa || '').toLowerCase();
    if (d.kind === 'wind') {
      if (n.includes('ngoài khơi')) return 'Điện gió ngoài khơi';
      if (n.includes('gần bờ') || ppa.includes('trên biển/gần bờ')) return 'Điện gió gần bờ';
      if (ppa.includes('đất liền')) return 'Điện gió trên bờ';
      return 'Điện gió (chưa phân loại trên bờ/gần bờ)';
    }
    if (n.includes('áp mái') || n.includes('mái nhà')) return 'Điện mặt trời mái nhà';
    if (n.includes('nổi')) return 'Điện mặt trời nổi';
    if (n.includes('hồ sông hinh')) return 'Điện mặt trời trên hồ (chưa rõ nổi hay mặt đất)';
    return 'Điện mặt trời mặt đất';
  }
  const eq = (mw, pct) => fin(mw) && fin(pct) ? mw * pct / 100 : null;

  function rowsOf(d, R) {
    const rows = [], pot = d.pot;
    if (pot && (fin(pot.mwp) || fin(pot.mwac))) rows.push(['MWp / MWac', `${fin(pot.mwp) ? nf(pot.mwp, 1) + ' MWp' : 'MWp N/A'} / ${fin(pot.mwac) ? nf(pot.mwac, 1) + ' MWac' : 'MWac N/A'}`]);
    else if (d.kind === 'solar') rows.push(['MWp / MWac', '<span class="cm-na">N/A (dữ liệu chỉ có một con số công suất)</span>']);
    rows.push(['COD', d.cod ? esc(d.cod) : null]);
    rows.push(['Tỉnh', d.prov ? esc(d.prov) + ' <span class="cm-na">(địa giới trước sáp nhập 2025)</span>' : null]);
    rows.push(['Doanh nghiệp / sở hữu', d.owners.map(o => `<b>${esc(o.t)}</b> ${fin(o.pct) ? nf(o.pct, 2) + '%' : 'N/A'} (${esc(REL[o.rel] || 'N/A')})${fin(eq(d.mw, o.pct)) ? ' → ' + nf(eq(d.mw, o.pct), 1) + ' MW quy đổi' : ''}`).join('<br>') +
      (d.owners.length > 1 ? '<span class="cm-na">Chuỗi sở hữu, không cộng dồn; bubble và tổng tính theo ' + esc(d.company) + ' (chủ trực tiếp/hợp nhất cao nhất).</span>' : '')]);
    rows.push(['Cơ chế giá', d.ppa ? esc(d.ppa) : null]);
    if (d.chp) rows.push([`Vận hành ${d.chp.year} (CHP)`, `Sản xuất ${nf(d.chp.gwh, 1)} GWh, thương phẩm ${nf(d.chp.commGwh, 1)} GWh; doanh thu ${nf(d.chp.revBn, 1)} tỷ đồng (≈ ${nf(d.chp.revBn * 1000 / d.chp.commGwh)} đ/kWh, số tính); bị cắt giảm ${nf(d.chp.curtail * 100, 1)}%; bức xạ ${nf(d.chp.ghi)} kWh/m²`]);
    if (d.reeSeg && R[d.reeSeg]) { const s = R[d.reeSeg]; rows.push([`Mảng ${d.reeSeg === 'wind' ? 'gió' : 'mặt trời'} REE`, `Quý ${esc(s.q.replace('Q', ' / Q'))}: ${nf(s.gwh)} GWh, giá bán ${nf(s.price)} đ/kWh (toàn mảng, không tách theo nhà máy)`]); }
    else if (!d.chp) rows.push(['Sản lượng / giá bán', null]);
    if (pot) rows.push(['Tiềm năng nắng', `Mức ${esc(pot.level)} · 90 ngày gần nhất đến ${esc(pot.asof)}: chỉ số ${nf(pot.index, 1)} (100 = TB 5 năm), GHI ${nf(pot.ghi, 1)} kWh/m² (${pot.ghiAnom > 0 ? '+' : ''}${nf(pot.ghiAnom, 1)}% so với TB), sản lượng riêng ${nf(pot.yield, 1)} kWh/kWp, CF ${fin(pot.cf) ? nf(pot.cf, 1) + '%' : 'N/A'}`]);
    else if (d.kind === 'solar') rows.push(['Tiềm năng nắng', '<span class="cm-na">N/A (chưa có trong data/solar/potential.json)</span>']);
    if (d.note) rows.push(['Ghi chú', esc(d.note)]);
    return rows;
  }

  const sunSvg = c => `<svg viewBox="0 0 16 16" width="100%" height="100%"><g stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15M3 3l1.5 1.5M11.5 11.5L13 13M13 3l-1.5 1.5M4.5 11.5L3 13"/></g><circle cx="8" cy="8" r="3" fill="${c}"/></svg>`;
  const windSvg = c => `<svg viewBox="0 0 16 16" width="100%" height="100%"><g fill="${c}" stroke="${c}" stroke-linejoin="round"><path d="M8 7.2 7.2 1.2 8.8 1.2z"/><path d="M8 7.2 13.3 10.2 12.5 11.5z"/><path d="M8 7.2 2.7 10.2 3.5 11.5z"/><path d="M7.4 7.5h1.2l.6 7.5H6.8z" stroke-width=".4"/></g></svg>`;

  function build(D) {
    const all = D.plants.map(d => ({
      id: d.id, name: d.name, company: d.company, lat: d.lat, lon: d.lon, mw: fin(d.mw) ? d.mw : null, status: d.status, type: typeOf(d), approx: !!d.approx, kind: d.kind,
      rows: rowsOf(d, D.ree).concat(d.approx && d.approxWhy ? [['Tọa độ', `<span class="cm-na">${esc(d.approxWhy)}</span>`]] : []),
      src: (d.src || []).map(([t, u]) => [t, /^https?:/.test(u) ? u : null]), d
    }));
    const sum = c => all.filter(p => p.company === c).reduce((s, p) => s + (p.mw || 0), 0);
    const codes = [...new Set(all.map(p => p.company))].sort((a, b) => sum(b) - sum(a));
    const companies = codes.map(c => ({code: c, name: NAME[c] || c, color: COLOR[c] || '#2938A8'}));
    // quy đổi theo % sở hữu của doanh nghiệp chính (chỉ nhà máy đang vận hành, có % và MW)
    const eqLine = companies.map(c => {
      const op = all.filter(p => p.company === c.code && p.status === 'op'), own = p => p.d.owners.find(o => o.t === c.code)?.pct;
      const known = op.filter(p => fin(own(p)) && fin(p.mw)), mwEq = known.reduce((s, p) => s + p.mw * own(p) / 100, 0), mwG = op.reduce((s, p) => s + (p.mw || 0), 0);
      return op.length ? `<b>${esc(c.code)}</b> ${nf(mwG)} MW (quy đổi ${nf(mwEq)} MW${known.length < op.length ? `, ${op.length - known.length} NM chưa có % hoặc MW` : ''})` : '';
    }).filter(Boolean).join(' · ');
    const cfg = {
      title: 'Vị trí nhà máy điện gió và điện mặt trời của doanh nghiệp niêm yết',
      sub: 'Bubble ∝ công suất (MW, 100% nhà máy); màu theo doanh nghiệp chính; cánh quạt = gió, tia nắng = mặt trời. Bấm bubble để xem chi tiết.',
      note: `Nguồn: data/power-plants.json (OpenStreetMap, Global Energy Monitor, Zenodo, EVN, BCTN/BCTC doanh nghiệp, báo chí; kiểm tra 26/11/2026), data/solar/potential.json (NASA POWER, pvlib; chỉ 11 nhà máy), data/hydro/ree.json, data/hydro/chp.json; nền Natural Earth. Mỗi nhà máy gắn một doanh nghiệp chính (chủ trực tiếp/hợp nhất có tỷ lệ cao nhất), nhà máy nhiều chủ không cộng trùng; tổng trên bản đồ là công suất 100% nhà máy. Danh mục mái nhà, dự án chưa có địa điểm công bố không vẽ; tọa độ cấp xã hoặc theo hồ chứa ghi là ước lượng (viền đứt). Đang vận hành theo doanh nghiệp chính (MW 100% và quy đổi theo % sở hữu): ${eqLine}. Chưa có lớp vùng gió / vùng nắng vì repo chưa có dữ liệu tài nguyên dạng lưới.`,
      companies, plants: all.slice(), legend: [], height: 580,
      layers: (map, L) => { map.createPane('cmGlyph'); const pn = map.getPane('cmGlyph'); pn.style.zIndex = 650; pn.style.pointerEvents = 'none'; const g = L.layerGroup(); cfg.__glyph = g; return [{key: 'glyph', name: 'Biểu tượng gió / mặt trời', layer: g, on: true}]; }
    };
    return {cfg, all};
  }

  function enhance(host, handle, cfg, all) {
    let n = 0; const t = setInterval(() => {
      const api = handle.api; if (!api && ++n < 200) return; clearInterval(t); if (!api) return;
      const L = api.L, map = api.map, ctl = host.querySelector('.cm-ctl'), g = cfg.__glyph, T = new Set(['wind', 'solar']);
      const seg = document.createElement('div'); seg.className = 'cm-seg cm-ty'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Loại hình');
      const cnt = k => all.filter(p => p.kind === k).length;
      seg.innerHTML = `<span>Loại</span><button type="button" data-k="wind" aria-pressed="true"><i class="cm-ico">${windSvg('currentColor')}</i>Điện gió (${cnt('wind')})</button><button type="button" data-k="solar" aria-pressed="true"><i class="cm-ico">${sunSvg('currentColor')}</i>Điện mặt trời (${cnt('solar')})</button>`;
      ctl.prepend(seg);
      const pressed = sel => new Set([...host.querySelectorAll(sel + ' button[aria-pressed=true]')].map(b => b.dataset.c || b.dataset.s));
      function glyphs() {
        g.clearLayers(); const co = pressed('.cm-co'), st = pressed('.cm-st'), coAll = host.querySelector('.cm-co').hidden, stAll = host.querySelector('.cm-st').hidden;
        cfg.plants.forEach(p => {
          if (!(coAll || co.has(p.company)) || !(stAll || st.has(p.status)) || !fin(p.lat) || !fin(p.lon)) return;
          const r = Math.max(4.5, Math.min(26, 0.62 * Math.sqrt(p.mw || 0))), s = Math.round(Math.max(10, Math.min(20, r * 1.25))), col = cfg.companies.find(c => c.code === p.company)?.color || '#2938A8', c = p.status === 'op' ? '#ffffff' : col;
          g.addLayer(L.marker([p.lat, p.lon], {interactive: false, keyboard: false, pane: 'cmGlyph', icon: L.divIcon({className: 'cm-gl', iconSize: [s, s], iconAnchor: [s / 2, s / 2], html: p.kind === 'wind' ? windSvg(c) : sunSvg(c)})}));
        });
      }
      function apply() { const keep = all.filter(p => T.has(p.kind)); cfg.plants.length = 0; cfg.plants.push(...keep); api.redraw(); glyphs(); }
      seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; T.has(k) ? T.delete(k) : T.add(k); b.setAttribute('aria-pressed', T.has(k)); apply(); });
      ctl.addEventListener('click', e => { if (e.target.closest('.cm-co,.cm-st')) setTimeout(glyphs, 0); });
      glyphs();
    }, 100);
  }

  const css = `.cm-ico{display:inline-block;width:13px;height:13px}.cm-ty button[aria-pressed=false] .cm-ico{opacity:.45}.cm-gl{background:none;border:0}.cm-gl svg{display:block;filter:drop-shadow(0 0 .6px rgba(0,0,0,.55))}
.pco-solar .cm-pop td .cm-na{display:block;font-size:11px}.pco-solar .cm-pop{max-height:min(420px,60vh);overflow-y:auto;padding-right:6px;font-size:11.5px}.pco-solar .cm-pop th{white-space:normal;min-width:64px;padding-right:6px}.pco-solar .cm-pop td{padding:2px 0 3px}`;
  const sty = document.createElement('style'); sty.textContent = css; document.head.append(sty);

  window.CorpMapGroups = window.CorpMapGroups || {};
  window.CorpMapGroups.solar = host => {
    const D = window.CORP_MAP_DATA && window.CORP_MAP_DATA.re;
    if (!D || !window.CorpMap) { host.innerHTML = '<div class="cm-loading">Chưa có dữ liệu bản đồ nhà máy điện gió và mặt trời.</div>'; return; }
    const {cfg, all} = build(D), h = window.CorpMap.mount(host, cfg);
    if (h) enhance(host, h, cfg, all);
  };
})();
