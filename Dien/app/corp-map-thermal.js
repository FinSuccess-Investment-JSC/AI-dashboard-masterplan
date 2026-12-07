/* Bản đồ nhà máy nhiệt điện khí/LNG/than của POW và PGV (Điện › 06 Sản lượng doanh nghiệp › Nhiệt điện), 07/12/2026.
   Dữ liệu: data/corp-map-thermal.js. Sản lượng 12 tháng gần nhất cộng từ data/power-corp-output.json (window.POWER_CORP_OUTPUT). */
(() => {
  'use strict';
  const nf = (v, d = 0) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : 'N/A';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  function output12(p) {
    const D = window.POWER_CORP_OUTPUT;
    if (!D || !p.outs.length) return null;
    const parts = []; let total = 0, ok = true, span = '';
    p.outs.forEach(([co, id, label]) => {
      const c = D.companies?.[co], a = c?.output?.[id];
      if (!a) { ok = false; return; }
      const n = a.length, last = a.slice(n - 12);
      if (last.some(v => typeof v !== 'number')) ok = false;
      const s = last.reduce((x, v) => x + (typeof v === 'number' ? v : 0), 0);
      total += s; parts.push([label, s]); span = `${c.months[n - 12]} đến ${c.months[n - 1]}`;
    });
    return parts.length ? {total, parts, span, ok} : null;
  }

  function build() {
    const d = window.CORP_MAP_DATA?.thermal;
    if (!d) return null;
    const plants = d.plants.map(p => {
      const o = output12(p);
      const rows = [
        ['Nhiên liệu', esc(p.type)],
        ['Tổ máy', esc(p.units)],
        ['COD', esc(p.cod)],
        ['Tỉnh', esc(p.prov)],
        ['Sở hữu', esc(p.stake)],
        ['SL 12 tháng', o ? `<b>${nf(o.total)}</b> triệu kWh (${esc(o.span)})${o.ok ? '' : ' · một số tháng chưa có số liệu (tổ máy mới), không cộng'}${o.parts.length > 1 ? '<br>' + o.parts.map(([l, v]) => `${esc(l)}: ${nf(v)}`).join(' · ') : ''}` : 'N/A (chưa có số liệu tháng trong tab)'],
        ['Nguồn nhiên liệu', esc(p.fuel)]
      ];
      if (p.note) rows.push(['Ghi chú', esc(p.note)]);
      return {id: p.id, name: p.name, company: p.company, lat: p.lat, lon: p.lon, mw: p.mw, status: p.status, type: p.type, approx: !!p.approx, rows, src: p.src};
    });
    return {
      title: 'Bản đồ nhà máy nhiệt điện của POW và PGV',
      sub: 'Vị trí và quy mô công suất nhà máy khí, LNG, than; cỡ bubble theo MW, màu theo doanh nghiệp. Bấm vào bubble để xem tổ máy, COD, tỷ lệ sở hữu, sản lượng 12 tháng và nguồn nhiên liệu.',
      note: 'Nguồn: data/power-plants.json (OpenStreetMap, Global Energy Monitor, báo cáo thường niên và BCTC của POW, PGV); sản lượng từ số liệu tháng của doanh nghiệp. Công suất là công suất lắp đặt cả nhà máy, chưa nhân tỷ lệ sở hữu; Phú Mỹ và Nhơn Trạch gộp một bubble vì các tổ máy cách nhau dưới 300 m (cụm Phú Mỹ chỉ gồm PM1, PM2.1, PM2.1 MR, PM4 của PGV). Tên tỉnh theo địa giới trước sáp nhập 2025. Chưa vẽ đường ống khí và kho LNG vì chưa có tọa độ công bố đáng tin. Nhà máy cùng khu không thuộc POW/PGV hoặc không có trong số liệu sản lượng của hai doanh nghiệp (Phú Mỹ 2.2 và 3: BOT, PGV chỉ vận hành; Mông Dương 2, Vĩnh Tân 1: BOT; Vĩnh Tân 4) không vẽ. Nhà máy quy hoạch hoặc có tọa độ gần đúng vẽ viền đứt.',
      companies: d.companies,
      plants,
      legend: [],
      view: [[8.4, 103.6], [22.0, 109.8]],
      height: 540
    };
  }

  window.CorpMapGroups = window.CorpMapGroups || {};
  window.CorpMapGroups.thermal = pane => { const cfg = build(); if (cfg && window.CorpMap) { pane.setAttribute('data-no-fold', ''); return window.CorpMap.mount(pane, cfg); }  /* table-fold.js gấp bảng popup thành "Bảng số liệu" nếu không có data-no-fold */ pane.innerHTML = '<div class="cm-loading">Chưa có dữ liệu bản đồ nhiệt điện.</div>'; return null; };
})();
