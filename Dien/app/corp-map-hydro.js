/* Bản đồ nhà máy nhóm thủy điện (Điện › 06 Sản lượng doanh nghiệp › Thủy điện). Dữ liệu: data/corp-map-hydro.js (window.CORP_MAP_DATA.hydro, dựng 07/12/2026).
   Đăng ký window.CorpMapGroups.hydro = pane => CorpMap.mount(pane, cfg). Lớp phụ: lưu vực thượng lưu đập (HydroBASINS), bậc thang có nguồn, đập/hồ chứa EVN, nhãn lưu vực;
   thêm chip "Tô màu theo: Doanh nghiệp | Lưu vực" (không sửa lõi corp-map.js: tô lại marker sau mỗi lần lõi vẽ). Không vẽ đường sông vì chưa có dữ liệu sông tải sẵn. */
(() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
  const NA = null;
  const REL = {own: 'chủ nhà máy', subsidiary: 'công ty con', associate: 'công ty liên kết', indirect: 'gián tiếp'};
  const KIND = {generated: 'sản lượng phát', commercial: 'sản lượng thương phẩm'};
  const VERDICT = {ok: 'Đã đối chiếu ≥2 nguồn', fixed: 'Đã sửa tọa độ', conflict: 'Các nguồn mâu thuẫn', single: 'Chỉ một nguồn (ước lượng)', approx: 'Tọa độ cấp xã/địa danh (ước lượng)', missing: 'Chưa có tọa độ'};
  const link = (t, u) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
  const mon = m => `T${m}`;
  const LVL = {sourced: 'có nguồn', partial: 'một phần có nguồn', inferred: 'suy ra, cần xác nhận'};
  const shortBasin = b => String(b || '').replace(/ \(gồm.*$/, '');
  // Hệ sinh thái REE (07/12/2026): lọc theo lợi ích kinh tế p.ree (data/power/ree-hydro-plants.json), không theo chủ tài sản p.company.
  const OWN = {subsidiary: ['Công ty con', '#2938A8'], associate: ['Công ty liên kết', '#E0A526'], indirect_associate: ['Liên kết gián tiếp', '#E8744F'], minority_investment: ['Đầu tư thiểu số', '#7C8AA5']};
  const ownOf = p => OWN[p.ree && p.ree.ownership_type] || null;
  const reeOnly = S => S.co.size === 1 && S.co.has('REE');
  const reeRows = p => {
    const r = p.ree; if (!r) return [];
    const o = ownOf(p), out = [['Lợi ích kinh tế REE', `<b>${nf(r.effective_pct, r.effective_pct % 1 ? 2 : 0)}%</b>${o ? ' · ' + esc(o[0]) : ''} → <b>${nf(r.attributable_mw, 2)} MW</b> quy đổi / ${nf(r.capacity_mw, r.capacity_mw % 1 ? 1 : 0)} MW<br><span class="cm-na">Tỷ lệ lợi ích kinh tế cuối cùng của REE, không phải tỷ lệ quyền biểu quyết.</span>`],
      ['Chủ tài sản', esc(r.asset_owner) + (r.company_code && r.company_code !== r.asset_owner ? ` (${esc(r.company_code)})` : '')],
      ['Địa phương', esc(r.locality_reference) + (r.province_legacy && r.province_legacy !== r.province_current ? `<br><span class="cm-na">${esc(r.province_current)} (trước sáp nhập: ${esc(r.province_legacy)})</span>` : '')]];
    if (!r.in_user_dataset) out.push(['Phạm vi dữ liệu', '<span class="cm-na">Ngoài dataset REE 07/12/2026; giữ từ dữ liệu sẵn có của hệ thống.</span>']);
    return out;
  };

  function owners(p) {
    const hs = p.holders || [];
    if (!hs.length) return NA;
    const lines = hs.map(([t, pct, rel, note]) => {
      const q = fin(pct) && fin(p.mw) ? pct / 100 * p.mw : null;
      const mwq = fin(q) ? ` → ${nf(q, q < 10 ? 2 : 1)} MW` : '';
      const head = rel === 'own' ? `<b>${esc(t)}</b> ${fin(pct) ? nf(pct, pct % 1 ? 2 : 0) + '%' : 'N/A'} (${REL.own})` : `${esc(t)} ${fin(pct) ? nf(pct, 2) + '%' : 'N/A'} (${REL[rel] || esc(rel || 'N/A')}${rel ? ' của chủ nhà máy' : ''})`;
      return head + mwq + (note && rel !== 'own' ? ` <span class="cm-na">${esc(note)}</span>` : '');
    });
    let h = lines.join('<br>');
    if (p.parents && p.parents.length) h += `<br><span class="cm-na">Cổ đông lớn của chủ nhà máy: ${p.parents.map(([t, v]) => `${esc(t)} ${nf(v, 2)}%`).join('; ')}</span>`;
    return h + '<br><span class="cm-na">% theo nguồn đã nêu; MW quy đổi = % × công suất nhà máy; các bên không cộng dồn.</span>';
  }

  function reservoirRows(p, R) {
    if (!p.resv || !p.resv.length) return [['Hồ chứa EVN', 'N/A (EVN không công bố mực nước hồ này)']];
    const out = [];
    p.resv.forEach(k => {
      const r = R[k] || {};
      const pos = fin(r.level) && fin(r.hc) && fin(r.hdbt) && r.hdbt > r.hc ? (r.level - r.hc) / (r.hdbt - r.hc) * 100 : null;
      const ym = r.month ? `T${+r.month.slice(5)}/${r.month.slice(0, 4)}` : 'N/A';
      out.push([p.resv.length > 1 ? `Hồ ${k}` : 'Hồ chứa EVN',
        `${esc(k)}: MNDBT ${nf(r.hdbt, 1)} m · MNC ${nf(r.hc, 1)} m<br>Mực nước TB ${ym}${fin(r.n) ? ` (${r.n}/${r.days} ngày có số)` : ''}: <b>${nf(r.level, 1)} m</b>${fin(pos) ? ` · ${nf(pos, 0)}% khoảng MNC–MNDBT (theo cao trình, không phải dung tích)` : ''}`]);
    });
    const r0 = R[p.resv[0]] || {};
    if (r0.wet) {
      const w = r0.wet.map(([m, v]) => `${mon(m)} (${nf(v, 0)})`).join(', '), dr = r0.dry.map(([m, v]) => `${mon(m)} (${nf(v, 0)})`).join(', ');
      out.push(['Nước về hồ', `TB nhiều năm ${esc(r0.nyear)}: ${nf(r0.annual_mean, 0)} m³/s${fin(r0.inflow) ? `; gần nhất T${+r0.month.slice(5)}/${r0.month.slice(0, 4)}: ${nf(r0.inflow, 0)} m³/s` : ''}<br>Cao nhất: ${w} m³/s<br>Thấp nhất: ${dr} m³/s<br><span class="cm-na">Tính từ nước về bình quân tháng của EVN, 2020–2025 (tháng có ≥20 ngày số); hồ ${esc(p.resv[0])}</span>`]);
    }
    if (p.dam_km) Object.entries(p.dam_km).forEach(([k, km]) => { const r = R[k]; if (r && r.dam) out.push([`Đập ${k}`, `${nf(r.dam[0], 4)}; ${nf(r.dam[1], 4)} · cách tọa độ nhà máy ${nf(km, 1)} km${r.basin_km2 ? ` · lưu vực thượng lưu ${nf(r.basin_km2, 0)} km²` : ''}`]); });
    return out;
  }

  function genRows(p) {
    const out = [];
    out.push(['SL thiết kế', fin(p.design_gwh) ? `${nf(p.design_gwh, p.design_gwh % 1 ? 1 : 0)} GWh/năm` : NA]);
    const g = p.gen;
    if (g) {
      const kind = KIND[g.kind] ? ` (${KIND[g.kind]})` : '';
      out.push(['SL gần nhất', `<b>${nf(g.gwh, 1)} GWh</b> — ${esc(g.label)}${kind}${g.stale ? ' <span class="cm-na">(số cũ, chưa có kỳ gần hơn)</span>' : ''}`]);
      if (g.scope) out.push(['Phạm vi', esc(g.scope)]);
      out.push(['Cùng kỳ trước', fin(g.prev) ? `${nf(g.prev, 1)} GWh — ${esc(g.prev_label)}${g.prev > 0 ? ` · ${g.gwh >= g.prev ? '+' : ''}${nf((g.gwh / g.prev - 1) * 100, 1)}%` : ''}` : NA]);
      if (g.freq === '12T' && fin(p.mw) && !g.company_level) out.push(['Hệ số tải', `${nf(g.gwh * 1000 / (p.mw * 8760) * 100, 0)}% (sản lượng ÷ công suất ÷ 8.760 giờ)`]);
      if (p.gen_note) out.push(['Ghi chú SL', esc(p.gen_note)]);
    } else out.push(['SL gần nhất', p.gen_note ? esc(p.gen_note) : NA]);
    if (p.ree_port) {
      const ys = Object.keys(p.ree_port.out).sort().slice(-3);
      out.push(['Model REE', `${ys.map(y => `${y}: ${nf(p.ree_port.out[y], 0)}`).join(' · ')} GWh${p.mhp ? ' (cả cụm Mường Hum + Bản Xèo)' : ''}<br><span class="cm-na">Số từ model REE-Fisc của người dùng, chưa đối chiếu độc lập; REE sở hữu ${nf(p.ree_port.pct * 100, 1)}% theo model</span>`]);
    }
    return out;
  }

  function plantRows(p, R) {
    const tx = p.units ? `${p.units}${p.units_note ? ` (${esc(p.units_note)})` : ''}` : (p.units_note ? esc(p.units_note) : NA);
    const reg = p.resv && p.resv.length ? 'Hồ chứa' + (p.regime ? ` · ${esc(p.regime)}` : '') : (p.regime ? esc(p.regime) : NA);
    const rows = [
      ...reeRows(p),
      ['Sở hữu', owners(p)],
      ['Số tổ máy', tx],
      ['Sông', p.river && p.river !== 'N/A' ? esc(p.river) : NA],
      ['Lưu vực', p.basin && p.basin !== 'Chưa xác minh' ? esc(p.basin) : NA],
    ];
    if (p.cascade) rows.push(['Bậc thang', p.cascade]);
    rows.push(['Tỉnh', p.prov ? esc(p.prov) : NA], ['COD', p.cod ? esc(p.cod) : NA], ['Loại / điều tiết', reg], ['Dung tích hồ', fin(p.vol_mcm) ? `${nf(p.vol_mcm, 1)} triệu m³ (hữu ích)` : NA]);
    rows.push(...reservoirRows(p, R), ...genRows(p));
    if (p.mw_note) rows.push(['Ghi chú MW', esc(p.mw_note)]);
    const c = p.coord || {};
    rows.push(['Tọa độ', `<b>${esc(VERDICT[c.verdict] || '')}</b>: ${esc(c.note || '')}${(c.checks || []).length ? `<details><summary>Các nguồn đã đối chiếu (${c.checks.length})</summary>${c.checks.map(([s, la, lo]) => `${esc(s)}: ${nf(la, 4)}; ${nf(lo, 4)}`).join('<br>')}${c.maxkm ? `<br>Lệch tối đa giữa các nguồn: ${nf(c.maxkm, 1)} km` : ''}</details>` : ''}`]);
    return rows;
  }

  function build(d) {
    const R = d.reservoirs, byId = Object.fromEntries(d.plants.map(p => [p.id, p]));
    const bcol = Object.fromEntries(d.basins.map(b => [b.name, b.color]));
    d.cascades.forEach(c => c.order.forEach((id, i) => {
      const p = byId[id]; if (!p) return;
      const names = c.order.map(x => (byId[x] ? byId[x].name : x).replace(/^Thủy điện /, '')).join(' → ');
      p.cascade = `${esc(c.name)} (thượng → hạ lưu, ${LVL[c.level]}): bậc ${i + 1}/${c.order.length}<br><span class="cm-na">${esc(names)}. ${esc(c.note)}</span> ${c.src.map(([t, u]) => link(t, u)).join(' · ')}`;
    }));
    const plants = d.plants.map(p => ({id: p.id, name: p.name, company: p.company, lat: p.lat, lon: p.lon, mw: p.mw, status: p.status, approx: p.approx, basin: p.basin, ree: p.ree,
      type: p.basin && p.basin !== 'Chưa xác minh' ? shortBasin(p.basin) : 'lưu vực chưa xác minh', rows: plantRows(p, R), src: p.src}));
    const nBasin = n => d.plants.filter(p => p.basin === n).length;
    const LEG = [['#1D2678', 'Nét đứt: bậc thang thượng → hạ lưu'], ['#222B45', 'Ô vuông: đập hồ chứa (OSM)'], ['#C6CCDA', 'Vùng mờ: lưu vực thượng lưu đập']];
    const legHtml = LEG.map(([c, t]) => `<div><i style="background:${esc(c)}"></i>${esc(t)}</div>`).join('');

    return {
      title: 'Vị trí nhà máy thủy điện của các doanh nghiệp theo dõi',
      sub: `${d.plants.length} nhà máy của ${d.companies.length} doanh nghiệp, gồm công ty con và liên kết; mỗi nhà máy chỉ vẽ một lần, gán cho doanh nghiệp nắm vốn trực tiếp lớn nhất trong nhóm; riêng chip REE lọc theo lợi ích kinh tế của REE nên gồm cả nhà máy do công ty khác đứng tên (VSH, TBC, TMP, SBH, CHP, SHP...). Bấm bubble để xem sở hữu, sông và lưu vực, hồ chứa, sản lượng, nguồn tọa độ.`,
      note: `Nguồn: tọa độ OpenStreetMap, Wikidata, GEM wiki, vi.wikipedia (đối chiếu từng nhà máy trong popup); sở hữu theo BCTN/BCTC doanh nghiệp (power-plants.json, power-hydro-assets.json); sản lượng theo báo cáo doanh nghiệp (data/hydro) và bản tin PGV; hồ chứa theo ${link('EVN', d.sources.evn[1])} đến ${esc(d.evn_asof || 'N/A')}; lưu vực thượng lưu đập theo ${link('HydroBASINS', d.sources.geo[1][1])} (Lehner & Grill 2013), chưa đối chiếu với diện tích công bố của từng hồ. `
        + `<b>Hạn chế:</b> chưa vẽ đường sông vì chưa có dữ liệu sông tải sẵn; nét đứt chỉ nối nhà máy theo thứ tự bậc thang đã có nguồn (xem popup), không phải dòng sông; ô vuông là đập theo OSM, nhiều nhà máy nằm cách đập vài km; bubble viền đứt là tọa độ ước lượng (tâm xã hoặc chỉ một nguồn); nhà máy chưa có công suất hiện chấm nhỏ; Đrây H'Linh 2 chưa có tọa độ nên không vẽ.`,
      companies: d.companies,
      plants,
      match: (p, c) => c === 'REE' ? !!p.ree : p.company === c,
      markStyle: (p, S) => reeOnly(S) && p.ree ? {color: (ownOf(p) || ['', '#7C8AA5'])[1], dash: !p.ree.in_user_dataset} : null,
      summary: (S, list, noGeo) => {
        if (!reeOnly(S)) return null;
        const ds = list.filter(p => p.ree && p.ree.in_user_dataset), ext = list.filter(p => p.ree && !p.ree.in_user_dataset);
        const mw = ds.reduce((a, p) => a + (fin(p.mw) ? p.mw : 0), 0), q = ds.reduce((a, p) => a + (p.ree && fin(p.ree.attributable_mw) ? p.ree.attributable_mw : 0), 0);
        const by = {}; ds.forEach(p => { const t = p.ree.ownership_type; by[t] = (by[t] || 0) + 1; });
        const noXY = ds.filter(p => !fin(p.lat) || !fin(p.lon));
        return `Dataset REE 07/12/2026: <b>${nf(ds.length)}</b> nhà máy · <b>${nf(mw, mw % 1 ? 1 : 0)}</b> MW (100% công suất) · <b>${nf(q, 2)}</b> MW quy đổi theo lợi ích kinh tế REE`
          + `<br>` + Object.entries(OWN).filter(([k]) => by[k]).map(([k, [t, c]]) => `<span style="color:${c}"><b>●</b></span> ${esc(t)} ${by[k]}`).join(' · ')
          + (ext.length ? ` · <span class="cm-na">ngoài dataset (viền đứt): ${ext.map(p => esc(p.name.replace(/^Thủy điện /, ''))).join(', ')}</span>` : '')
          + (noXY.length ? `<br><span class="cm-na">${noXY.length} nhà máy chưa có tọa độ nên không vẽ: ${noXY.map(p => esc(p.name.replace(/^Thủy điện /, ''))).join(', ')}</span>` : '')
          + `<br><span class="cm-na">Công suất theo công ty (VSH, TMP, CHP) là tổng của các nhà máy; bản đồ chỉ cộng theo từng nhà máy, không cộng trùng.</span>`;
      },
      legend: LEG,
      view: [[10.4, 102.4], [23.4, 109.9]], height: 580,
      layers: (map, L, api) => {
        [['cmHBasin', 350], ['cmHLine', 380]].forEach(([n, z]) => { map.createPane(n).style.zIndex = z; });
        const gB = L.layerGroup(), gC = L.layerGroup(), gD = L.layerGroup(), gL = L.layerGroup();
        d.basin_polys.forEach(f => {
          const col = bcol[f.basin] || '#9AA6C4';
          L.polygon(f.rings.map(r => r.map(([x, y]) => [y, x])), {pane: 'cmHBasin', color: col, weight: 1.4, opacity: .85, fillColor: col, fillOpacity: .15, interactive: false}).addTo(gB);
        });
        d.cascades.forEach(c => {
          const pts = c.order.map(id => byId[id]).filter(p => p && fin(p.lat)).map(p => [p.lat, p.lon]);
          if (pts.length < 2) return;
          const names = c.order.map(x => (byId[x] ? byId[x].name : x).replace(/^Thủy điện /, '')).join(' → ');
          const line = L.polyline(pts, {pane: 'cmHLine', color: '#1D2678', weight: 2.6, opacity: c.level === 'inferred' ? .55 : .9, dashArray: c.level === 'inferred' ? '2 6' : '7 5'}).addTo(gC);
          line.bindTooltip(`<b>Bậc thang ${esc(c.name)}</b> (${LVL[c.level]})<br>${esc(names)}`, {sticky: true, className: 'cm-tip'});
          line.bindPopup(`<div class="cm-pop"><b>Bậc thang ${esc(c.name)}</b><div class="cm-pop-sub">Thứ tự thượng → hạ lưu · ${LVL[c.level]}</div>${esc(names)}<div class="cm-pop-warn" style="color:#7a8399">${esc(c.note)}</div><div class="cm-pop-src">${c.src.map(([t, u]) => link(t, u)).join(' · ')}</div></div>`, {maxWidth: 320});
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const ang = Math.atan2(-(b[0] - a[0]), (b[1] - a[1]) * Math.cos(mid[0] * Math.PI / 180)) * 180 / Math.PI;   // 0° = hướng đông, quay thuận chiều kim đồng hồ
            L.marker(mid, {interactive: false, keyboard: false, icon: L.divIcon({className: 'cm-arr', html: `<span style="transform:rotate(${ang.toFixed(0)}deg)">▶</span>`, iconSize: [14, 14]})}).addTo(gC);
          }
        });
        const seen = {};
        Object.entries(R).forEach(([k, r]) => { if (!r.dam) return; const key = r.dam[0] + ',' + r.dam[1]; (seen[key] = seen[key] || {names: [], r, ll: [r.dam[0], r.dam[1]]}).names.push(k); });
        Object.values(seen).forEach(o => {
          const rows = o.names.map(k => { const q = R[k], ym = q.month ? `T${+q.month.slice(5)}/${q.month.slice(0, 4)}` : 'N/A'; return `<tr><th>${esc(k)}</th><td>MNDBT ${nf(q.hdbt, 1)} · MNC ${nf(q.hc, 1)} m<br>TB ${ym}: ${nf(q.level, 1)} m</td></tr>`; }).join('');
          L.marker(o.ll, {icon: L.divIcon({className: 'cm-dam', html: '<i></i>', iconSize: [10, 10]})}).addTo(gD)
            .bindTooltip(`Đập ${o.names.join(', ')}`, {direction: 'top', className: 'cm-tip'})
            .bindPopup(`<div class="cm-pop"><b>Đập / hồ ${esc(o.names.join(', '))}</b><div class="cm-pop-sub">Mực nước EVN (bình quân tháng gần nhất)</div><table>${rows}<tr><th>Tọa độ đập</th><td>${nf(o.ll[0], 4)}; ${nf(o.ll[1], 4)}</td></tr>${o.r.basin_km2 ? `<tr><th>Lưu vực thượng lưu</th><td>${nf(o.r.basin_km2, 0)} km² (HydroBASINS)</td></tr>` : ''}</table><div class="cm-pop-src">${esc(o.r.dam[3] || '')}</div></div>`, {maxWidth: 340});
        });
        d.basins.filter(b => b.name !== 'Chưa xác minh').forEach(b => {
          const ps = d.plants.filter(p => p.basin === b.name && fin(p.lat)); if (!ps.length) return;
          const la = ps.reduce((s, p) => s + p.lat, 0) / ps.length, lo = ps.reduce((s, p) => s + p.lon, 0) / ps.length;
          L.marker([la, lo], {interactive: false, keyboard: false, icon: L.divIcon({className: 'cm-bsn', html: `<span style="color:${b.color}">${esc(shortBasin(b.name))}</span>`, iconSize: null})}).addTo(gL);
        });
        // chip "Tô màu theo": lõi chỉ tô theo doanh nghiệp, nên tô lại marker sau mỗi lần lõi vẽ (chip lọc chạy trước, handler này gắn sau)
        setTimeout(() => {
          const host = api.host, ctl = host.querySelector('.cm-ctl'), leg = host.querySelector('.cm-legend'); if (!ctl || !leg) return;
          const seg = document.createElement('div'); seg.className = 'cm-seg cm-mode'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Tô màu bubble');
          seg.innerHTML = '<span>Tô màu theo</span><button type="button" data-m="co" aria-pressed="true">Doanh nghiệp</button><button type="button" data-m="bs" aria-pressed="false">Lưu vực</button>';
          ctl.insertBefore(seg, ctl.firstChild);
          let mode = 'co'; const orig = leg.innerHTML, cut = orig.indexOf('<div class="cm-lg-t">Cỡ bubble');
          const paint = () => { if (mode === 'bs') plants.forEach(p => { if (p.__m) { const c = bcol[p.basin] || '#9AA6C4'; p.__m.setStyle({color: c, fillColor: c}); } }); };
          const setLegend = () => {
            leg.innerHTML = mode === 'co' ? orig : '<div class="cm-lg-t">Lưu vực (số nhà máy)</div>' + d.basins.filter(b => nBasin(b.name)).map(b => `<div><i style="background:${esc(b.color)}"></i>${esc(shortBasin(b.name))} (${nBasin(b.name)})</div>`).join('') + legHtml + (cut > 0 ? orig.slice(cut) : '');
          };
          seg.addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m;
            seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            if (mode === 'co') api.redraw(); else paint();
            setLegend();
          });
          ['.cm-co', '.cm-st'].forEach(s => { const e = host.querySelector(s); if (e) e.addEventListener('click', paint); });
          host.addEventListener('cm-redrawn', paint);  // lọc từ thanh doanh nghiệp bên ngoài cũng giữ màu theo lưu vữc
        }, 0);
        return [{key: 'basin', name: 'Lưu vực thượng lưu đập', layer: gB, on: true}, {key: 'casc', name: 'Bậc thang (có nguồn)', layer: gC, on: true},
                {key: 'dam', name: 'Đập / hồ chứa EVN', layer: gD, on: true}, {key: 'lbl', name: 'Nhãn lưu vực', layer: gL, on: true}];
      },
    };
  }

  const css = `.cm-dam i{display:block;width:9px;height:9px;background:#222B45;border:1.5px solid #fff;border-radius:1px;box-shadow:0 0 0 1px rgba(34,43,69,.35)}
.cm-arr span{display:block;width:14px;height:14px;line-height:14px;text-align:center;font-size:11px;color:#1D2678;text-shadow:0 0 2px #fff,0 0 2px #fff}
.cm-bsn{white-space:nowrap;transform:translate(-50%,-50%);font:700 11px Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;opacity:.85;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff;pointer-events:none}
.cm-pop{min-width:300px;max-height:380px;overflow:auto;padding-right:4px}.cm-pop th{white-space:normal!important;width:84px;min-width:84px}.cm-pop details{margin-top:4px;font-size:11px;color:#7a8399}.cm-pop details summary{cursor:pointer;color:#2938A8}.cm-pop td{line-height:1.4}`;
  const sty = document.createElement('style'); sty.textContent = css; document.head.append(sty);

  window.CorpMapGroups = window.CorpMapGroups || {};
  window.CorpMapGroups.hydro = pane => {
    const d = window.CORP_MAP_DATA && window.CORP_MAP_DATA.hydro;
    if (!d) { pane.innerHTML = '<div class="cm-loading">Chưa có dữ liệu bản đồ nhà máy thủy điện.</div>'; return null; }
    return window.CorpMap.mount(pane, build(d));
  };
})();
