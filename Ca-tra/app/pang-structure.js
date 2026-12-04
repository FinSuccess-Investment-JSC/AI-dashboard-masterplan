/* Cá tra › Tổng quan ngành › Bản đồ ngành: mục 0.2 (cơ cấu thị trường xuất khẩu) và 0.3 (cơ cấu giá thành nuôi), 04/12/2026.
   Dữ liệu: window.PANG_STRUCTURE (data/pangasius-structure.js, nhập tay, có metadata từng kỳ). Gọi từ pang-overview.js: PangStructure(K, MAP).
   Donut Chart.js (giữ Phóng to, Ghép, Chia sẻ ảnh của khung thẻ) + bảng tỷ trọng bên phải; tỷ trọng tính trực tiếp từ kim ngạch. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

window.PangStructure = (K, MAP) => {
  const S = window.PANG_STRUCTURE; if (!S) return;
  const {nf, sg, make, C} = K;
  const yoyTxt = v => fin(v) ? sg(v, Math.abs(v % 1) ? 1 : 0) + '%' : '—';
  const yoyCls = v => !fin(v) ? 'na' : v >= 0 ? 'up' : 'dn';
  const ptxt = (v, t) => fin(v) && t ? nf(v / t * 100, 1) + '%' : '—';
  // Khung donut + cột bên phải; canvas nằm trong .ps-donut để Chart.js co theo ô.
  const layout = c => {
    const host = c.querySelector('.pang-cv'); host.classList.add('ps');
    host.innerHTML = '<div class="ps-donut"><canvas></canvas></div><div class="ps-side"></div>';
    return host.querySelector('.ps-side');
  };
  const centerPlugin = lines => ({id: 'psCenter', afterDraw(ch) {
    const a = ch.chartArea, x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2, ctx = ch.ctx;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach(l => { ctx.font = l.font; ctx.fillStyle = l.color; ctx.fillText(l.text, x, y + l.dy); });
    ctx.restore();
  }});
  const hoverRow = (chart, row, i) => {
    row.addEventListener('mouseenter', () => { const el = [{datasetIndex: 0, index: i}]; chart.setActiveElements(el); chart.tooltip.setActiveElements(el, {x: 0, y: 0}); chart.update(); });
    row.addEventListener('mouseleave', () => { chart.setActiveElements([]); chart.tooltip.setActiveElements([], {x: 0, y: 0}); chart.update(); });
  };

  /* ===== 0.2 Cơ cấu thị trường xuất khẩu ===== */
  {const E = S.exports, P = E.periods.filter(p => p.items?.length && fin(p.total));
   if (P.length) {
    const c = K.card('pg-501', 'Cơ cấu thị trường xuất khẩu cá tra Việt Nam', 'Triệu USD · lũy kế từ đầu năm 2026 · toàn ngành · tỷ trọng tính trên tổng kim ngạch cùng kỳ');
    const side = layout(c);
    const render = key => {
      const p = P.find(x => x.key === key) || P[0], T = p.total, col = it => S.colors[it.key] || S.colors.OTH;
      const ch = K.draw(c, {type: 'doughnut', data: {labels: p.items.map(i => i.label), datasets: [{data: p.items.map(i => i.value), backgroundColor: p.items.map(col), borderColor: '#fff', borderWidth: 2, hoverOffset: 4}]},
        plugins: [centerPlugin([{text: nf(T, 0), font: '800 24px Inter, Arial, sans-serif', color: C.navy, dy: -16}, {text: 'triệu USD · ' + p.label, font: '600 11px Inter, Arial, sans-serif', color: '#6b7686', dy: 4},
          {text: (fin(p.total_yoy) ? sg(p.total_yoy, Math.abs(p.total_yoy % 1) ? 1 : 0) + '%' : '—') + ' YoY', font: '700 13px Inter, Arial, sans-serif', color: !fin(p.total_yoy) ? '#6b7686' : p.total_yoy >= 0 ? '#1a9a6c' : C.red, dy: 24}])],
        options: {cutout: '64%', interaction: {mode: 'nearest', intersect: true}, plugins: {legend: {display: false}, tooltip: {callbacks: {
          title: x => `${p.items[x[0].dataIndex].label} · ${p.label}`,
          label: x => { const it = p.items[x.dataIndex]; return [`Kim ngạch: ${nf(it.value, 0)} triệu USD`, `Tỷ trọng: ${ptxt(it.value, T)}`, `YoY: ${yoyTxt(it.yoy)}`]; },
          footer: () => `Nguồn: ${p.sources.map(s => s.name).join('; ')}`}}}}});
      side.innerHTML = `<div class="ps-th"><span>Thị trường</span><span>Tr. USD</span><span>Tỷ trọng</span><span>YoY</span></div>` +
        p.items.map((it, i) => `<div class="ps-r" data-i="${i}"><span class="ps-n"><i style="background:${col(it)}"></i>${esc(it.label)}</span><span>${nf(it.value, 0)}</span><span>${ptxt(it.value, T)}</span><span class="${yoyCls(it.yoy)}">${yoyTxt(it.yoy)}</span></div>` +
          (it.children || []).map(ch => `<div class="ps-r sub"><span class="ps-n">${esc(ch.label)}</span><span>${nf(ch.value, 0)}</span><span>${ptxt(ch.value, T)}</span><span class="${yoyCls(ch.yoy)}">${yoyTxt(ch.yoy)}</span></div>`).join('')).join('') +
        `<div class="ps-r tot"><span class="ps-n">Tổng cộng</span><span>${nf(T, 0)}</span><span>100%</span><span class="${yoyCls(p.total_yoy)}">${yoyTxt(p.total_yoy)}</span></div>` +
        `<div class="ps-note">${esc(p.calculation_note)}</div>`;
      if (ch) side.querySelectorAll('.ps-r[data-i]').forEach(r => hoverRow(ch, r, Number(r.dataset.i)));
      // Nhận định: kỳ có câu viết sẵn thì dùng; kỳ khác tính từ dữ liệu (thị trường nêu tên lớn nhất, tăng nhanh nhất, giảm sâu nhất).
      let text = p.insight;
      if (!text) {
        const named = p.items.filter(i => i.key !== 'OTH'), top = named.reduce((a, b) => b.value > a.value ? b : a), withY = named.filter(i => fin(i.yoy)),
          best = withY.reduce((a, b) => b.yoy > a.yoy ? b : a), worst = withY.reduce((a, b) => b.yoy < a.yoy ? b : a);
        text = `${top.label} chiếm ${ptxt(top.value, T).replace('.', ',')} kim ngạch xuất khẩu ${p.label}. ${best.label} tăng ${nf(best.yoy, 0)}% YoY` + (worst.yoy < 0 ? `, trong khi ${worst.label} giảm ${nf(-worst.yoy, 0)}%.` : '.');
      }
      K.src(c, 'VASEP; Hải quan');   // chart-source.js rút gọn nguồn (bỏ ngày); kỳ và ngày công bố nằm ở tooltip và dữ liệu
      K.insight(c, text);
    };
    K.seg(c, P.map(p => [p.key, p.label]).reverse(), E.default, render);
    render(E.default);
    MAP.push({q: 'Cá tra Việt Nam xuất khẩu chủ yếu đi đâu?', id: 'pg-q-501', meta: `triệu USD · lũy kế ${P.map(p => p.label).join(', ')} · toàn ngành`, take: ['pg-501']});
   }}

  /* ===== 0.3 Cơ cấu giá thành nuôi ===== */
  {const Q = S.cost; if (Q?.items?.length) {
    const c = K.card('pg-502', 'Cơ cấu giá thành nuôi cá tra thương phẩm', '% giá thành khâu nuôi · không phải giá vốn khâu chế biến và xuất khẩu');
    const side = layout(c), lead = Q.items[0], tot = Q.items.reduce((a, i) => a + i.share, 0);
    K.draw(c, {type: 'doughnut', data: {labels: Q.items.map(i => i.label), datasets: [{data: Q.items.map(i => i.share), backgroundColor: Q.items.map(i => i.color), borderColor: '#fff', borderWidth: 2, hoverOffset: 4}]},
      plugins: [centerPlugin([{text: nf(lead.share, 0) + '%', font: '800 28px Inter, Arial, sans-serif', color: lead.color, dy: -10}, {text: 'Chi phí ' + lead.label.toLowerCase(), font: '600 11px Inter, Arial, sans-serif', color: '#6b7686', dy: 14}])],
      options: {cutout: '64%', interaction: {mode: 'nearest', intersect: true}, plugins: {legend: {display: false}, tooltip: {callbacks: {
        title: x => Q.items[x[0].dataIndex].label,
        label: x => `Tỷ trọng: ${nf(Q.items[x.dataIndex].share, 0)}% giá thành nuôi`,
        footer: () => [Q.label, 'Nguồn: Funan Research (VASEP), 05/2026']}}}}});
    const ch = K.charts['pg-502'];
    side.innerHTML = `<div class="ps-badge">${esc(Q.label)}</div>` + Q.items.map((i, k) => `<div class="ps-cr" data-i="${k}"><div class="ps-cl"><span class="ps-n"><i style="background:${i.color}"></i>${esc(i.label)}</span><b>${nf(i.share, 0)}%</b></div><div class="ps-bar"><s style="width:${i.share / tot * 100}%;background:${i.color}"></s></div></div>`).join('') +
      `<div class="ps-note">Cơ cấu tại khâu nuôi cá thương phẩm, không phải giá vốn khâu chế biến và xuất khẩu; không phải cơ cấu thực tế tháng 11/2026.</div>`;
    if (ch) side.querySelectorAll('.ps-cr').forEach(r => hoverRow(ch, r, Number(r.dataset.i)));
    // Yếu tố tác động và KPI giá gần nhất
    const pr = Q.prices, range = r => `${nf(r.min, 0)}–${nf(r.max, 0)}`;
    c.append(make('div', 'ps-fx', Q.drivers.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')));
    c.append(make('div', 'ps-kpi', pr.rows.map(r => `<div><span class="k">${esc(r.label)}, ${esc(r.spec)}</span><b>${range(r)} <small>${esc(pr.unit)}</small></b></div>`).join('') + `<div class="ps-kp">${esc(pr.area)} · ${esc(pr.period)} · VASEP</div>`));
    K.src(c, 'VASEP; Funan Research');
    K.insight(c, Q.insight);
    MAP.push({q: 'Chi phí nuôi cá tra tập trung vào đâu?', id: 'pg-q-502', meta: '% giá thành nuôi · cơ cấu tham chiếu 05/2026 · VND/kg 21–27/11/2026', take: ['pg-502']});
  }}
};
})();
