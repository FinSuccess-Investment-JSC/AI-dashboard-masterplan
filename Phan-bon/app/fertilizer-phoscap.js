/* Phân bón · Bức tranh ngành › 04 Phân lân & DAP › Năng lực sản xuất DAP, MAP và phân lân (02/12/2026, spec người dùng).
   Dữ liệu: FERT_DATA.phos_cap (data/fertilizer/phosphate-capacity.json, tấn/năm; mỗi dòng = một sản phẩm tại một nhà máy/dây chuyền).
   Chỉ dòng verified và conflicting (nguồn chưa thống nhất, đánh dấu) lên chart; dòng unverified ở lại dataset.
   Giá trị = active_capacity_tonnes (công suất đang hoạt động), thiếu thì design_capacity_tonnes; dây chuyền đã dừng (active = 0) không lên chart (21/12/2026).
   Thanh ngang, mỗi sản phẩm một thanh, không chừa chỗ cho sản phẩm doanh nghiệp không làm (dataset grouped:false, mỗi hàng chỉ một chuỗi có số).
   Bộ lọc Tất cả | DAP | MAP | Supe lân | Lân nung chảy; hàng KPI đổi theo bộ lọc. Không cộng công suất khác loại sản phẩm thành tổng ngành.
   FertPhosCap.build(panel) → card data-block-id="pb-p-cap". */
(() => {
'use strict';
const D = window.FERT_DATA;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const dL = s => { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split('-').reverse().join('/') : s; };
const GROUPS = ['DAP', 'MAP', 'Supe lân', 'Lân nung chảy'];
const COL = {'DAP': '#BD9237', 'MAP': '#547CB4', 'Supe lân': '#639DA3', 'Lân nung chảy': '#812D58'};
const SHORT = {'ddv': 'DAP Đình Vũ – Hải Phòng', 'dap2': 'DAP số 2 – Lào Cai', 'dgc': 'Đức Giang – Lào Cai', 'las_lamthao': 'Lâm Thao – Phú Thọ',
  'vaf': 'Văn Điển – Hà Nội', 'nfc': 'Phân lân Ninh Bình', 'sfg_longthanh': 'Long Thành – Đồng Nai'};
const nameOf = r => (r.ticker ? r.ticker + ' · ' : '') + (SHORT[r.plant_id] || r.plant_name) + (r.verification_status === 'conflicting' ? ' *' : '');
// Công suất dùng để vẽ và cộng: công suất đang hoạt động, chưa rõ thì công suất thiết kế (hoặc cận dưới khi chỉ có khoảng).
const V = r => typeof r.active_capacity_tonnes === 'number' ? r.active_capacity_tonnes : typeof r.design_capacity_tonnes === 'number' ? r.design_capacity_tonnes : r.capacity_min_tonnes;
const rng = r => typeof r.capacity_min_tonnes === 'number' && typeof r.capacity_max_tonnes === 'number' && r.capacity_max_tonnes !== r.capacity_min_tonnes ? `${nf(r.capacity_min_tonnes / 1000)}–${nf(r.capacity_max_tonnes / 1000)}` : null;

// Nhãn giá trị ở cuối thanh ngang (chỉ bật cho chart này qua options.plugins.pbEnd).
const endPlugin = {id: 'pbEnd', afterDatasetsDraw(ch) {
  if (!ch.options.plugins.pbEnd?.show) return;
  const c = ch.ctx; c.save(); c.font = '600 11.5px Inter,Arial,sans-serif'; c.fillStyle = '#334155'; c.textBaseline = 'middle'; c.textAlign = 'left';
  ch.data.datasets.forEach((d, k) => { if (!ch.isDatasetVisible(k)) return; ch.getDatasetMeta(k).data.forEach((p, i) => { const v = d.data[i]; if (typeof v === 'number') c.fillText(nf(v), p.x + 5, p.y); }); });
  c.restore();
}};
let registered = false;

function build(panel) {
  const PC = D && D.phos_cap; if (!PC) return null;
  const all = (PC.lines || []).filter(r => r.verification_status !== 'unverified' && typeof V(r) === 'number' && V(r) > 0 && GROUPS.includes(r.product_group));
  const c = document.createElement('div'); c.className = 'card pp-card fs-share-host fb-pc';
  c.dataset.blockId = 'pb-p-cap'; c.dataset.updateKind = 'static'; c.dataset.cadence = 'event'; c.dataset.refreshStatus = 'loaded';
  c.innerHTML = `<div class="chart-title">Công suất thiết kế phân bón gốc phosphate theo nhà máy<button class="chart-info-button fb-info-btn" type="button" aria-expanded="false" aria-label="Cách đọc, cách tính">ⓘ</button></div>
    <div class="chart-sub">nghìn tấn thành phẩm/năm · công suất thiết kế, không phải sản lượng</div>
    <div class="fb-info" hidden>Mỗi thanh là một sản phẩm tại một nhà máy hoặc dây chuyền. Tỷ trọng là tỷ trọng công suất thiết kế, không phải thị phần tiêu thụ hay sản lượng. Không cộng công suất DAP, MAP, supe lân và lân nung chảy thành một tổng ngành. DAP 64% của DDV là sản phẩm nâng cấp trên dây chuyền DAP hiện hữu, không tính thêm công suất. Công suất DAP của DGC lấy từ báo cáo VNDIRECT 02/06/2025.</div>
    <div class="fb-pc-bar"><div class="fb-gm-seg" role="group" aria-label="Nhóm sản phẩm">${['Tất cả', ...GROUPS].map((g, i) => `<button type="button" data-v="${g}" aria-pressed="${!i}">${g}</button>`).join('')}</div></div>
    <div class="fb-pc-kpi"></div><div class="pp-host" id="pb-p-cap-host"></div>
    <div class="pw-src">* nguồn chưa thống nhất, số tham chiếu · Nguồn: FinSuccess tổng hợp</div>`;
  panel.append(c);
  const ib = c.querySelector('.fb-info-btn'); ib.addEventListener('click', () => { const i = c.querySelector('.fb-info'); i.hidden = !i.hidden; ib.setAttribute('aria-expanded', String(!i.hidden)); });
  const host = c.querySelector('.pp-host'), kpi = c.querySelector('.fb-pc-kpi');
  let cur = 'Tất cả', rows = [];

  function kpis(g) {
    const t = r => V(r) / 1000;
    const tile = (l, v, u, s) => `<div><small>${esc(l)}</small><b>${v}</b>${u ? `<span>${esc(u)}</span>` : ''}${s ? `<em>${esc(s)}</em>` : ''}</div>`;
    if (g === 'Tất cả') {
      const dap = all.filter(r => r.product_group === 'DAP'), tot = dap.reduce((s, r) => s + t(r), 0), vin = dap.filter(r => r.parent_group === 'Vinachem').reduce((s, r) => s + t(r), 0);
      const map = all.find(r => r.product_group === 'MAP' && r.ticker === 'DDV');
      kpi.innerHTML = tile('Tổng công suất DAP', nf(tot), 'nghìn tấn/năm') + tile('Số nhà sản xuất DAP', nf(new Set(dap.map(r => r.plant_id)).size), '')
        + tile('Công suất DAP thuộc Vinachem', nf(vin / tot * 100, 1) + '%', '', 'DDV, DAP số 2') + (map ? tile('MAP mới của DDV', nf(t(map)), 'nghìn tấn/năm', 'công bố ' + dL(map.data_as_of)) : '');
      return;
    }
    const R = all.filter(r => r.product_group === g), tot = R.reduce((s, r) => s + t(r), 0), top = R.slice().sort((a, b) => V(b) - V(a))[0];
    const hi = R.reduce((s, r) => s + (typeof r.capacity_max_tonnes === 'number' ? r.capacity_max_tonnes : V(r)) / 1000, 0);
    kpi.innerHTML = tile(g === 'DAP' ? 'Tổng công suất DAP' : 'Tổng các nhà máy trên chart', hi > tot ? `${nf(tot)}–${nf(hi)}` : nf(tot), 'nghìn tấn/năm', R.some(r => r.verification_status === 'conflicting') ? 'gồm số chưa thống nhất' : '') + tile('Số doanh nghiệp sản xuất', nf(new Set(R.map(r => r.company_name)).size), '')
      + tile('Nhà sản xuất lớn nhất', nf(t(top)), 'nghìn tấn/năm', (tie => tie.length > 1 ? tie.map(r => r.ticker || nameOf(r)).join(', ') + ' (bằng nhau)' : nameOf(top))(R.filter(r => V(r) === V(top)))) + (R.length > 1 ? tile('Tỷ trọng nhà sản xuất lớn nhất', nf(t(top) / tot * 100, 1) + '%', '', 'trong các nhà máy trên chart') : '');
  }

  // Tooltip, lưới, nhãn cuối thanh: vá vào chart Chart.js mỗi lần ChartTypes vẽ lại (đổi Bảng/Tùy chỉnh).
  function patch() {
    const cv = host.querySelector('canvas'), ch = cv && window.Chart && Chart.getChart(cv);
    if (!ch || ch.$pbPatched || ch.options.indexAxis !== 'y') return;
    ch.$pbPatched = true;
    ch.data.datasets.forEach(d => { d.grouped = false; d.maxBarThickness = 22; });
    const o = ch.options; o.plugins.ctValueLabels = {show: false}; o.plugins.pbEnd = {show: true}; o.layout = {padding: {right: 44}};
    if (o.scales.x) { o.scales.x.grid = {display: false}; o.scales.x.border = {display: false}; }
    o.interaction = {mode: 'nearest', axis: 'y', intersect: false};
    o.plugins.tooltip.filter = x => typeof x.raw === 'number';
    o.plugins.tooltip.callbacks = {
      title: x => { const r = rows[x[0].dataIndex]; return r ? r.company_name + (r.ticker ? ` (${r.ticker})` : '') : ''; },
      label: x => { const r = rows[x.dataIndex]; if (!r) return ''; return [`${r.product_group}${r.product_grade ? ' ' + r.product_grade : ''}: ${rng(r) || nf(V(r) / 1000)} nghìn tấn/năm`]; },
      afterLabel: x => { const r = rows[x.dataIndex]; if (!r) return ''; return [r.plant_name + (r.province ? ' · ' + r.province : ''), r.operating_status ? 'Tình trạng: ' + r.operating_status : '', r.verification_status === 'conflicting' ? 'Nguồn chưa thống nhất, số tham chiếu' : '',
        (u => u ? `Sản lượng ${u[0]}: ${nf(r.actual_production_tonnes[u[0]] / 1000)} nghìn tấn (${nf(u[1] * 100, 1)}% công suất)` : '')(Object.entries(r.utilization_rate || {}).sort().at(-1)),
        r.publication_date || r.data_as_of ? 'Công bố: ' + dL(r.publication_date || r.data_as_of) : '', 'Nguồn: ' + (r.source_name || '')].filter(Boolean); }};
    ch.update('none');
  }
  new MutationObserver(() => patch()).observe(host, {childList: true, subtree: true});

  function draw() {
    if (!registered && window.Chart) { Chart.register(endPlugin); registered = true; }
    let R = all.filter(r => cur === 'Tất cả' || r.product_group === cur);
    if (cur === 'Tất cả') {
      const mx = {}; R.forEach(r => { mx[r.company_name] = Math.max(mx[r.company_name] || 0, V(r)); });
      R = R.slice().sort((a, b) => mx[b.company_name] - mx[a.company_name] || a.company_name.localeCompare(b.company_name) || V(b) - V(a));
    } else R = R.slice().sort((a, b) => V(b) - V(a));
    rows = R;
    const groups = GROUPS.filter(g => R.some(r => r.product_group === g));
    const model = {key: 'pb-p-cap', categories: R.map(r => nameOf(r) + (cur === 'Tất cả' ? ' — ' + r.product_group : '')),
      series: groups.map(g => ({name: g, color: COL[g], kind: 'bar', values: R.map(r => r.product_group === g ? V(r) / 1000 : null)})),
      unit: 'nghìn tấn/năm', digits: 0, native: 'hbar', zeroBase: true, aria: 'Công suất thiết kế phân bón gốc phosphate theo nhà máy'};
    kpis(cur);
    if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, 'hbar'); });
    setTimeout(patch, 0);
  }
  c.querySelector('.fb-pc-bar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; cur = b.dataset.v;
    c.querySelectorAll('.fb-pc-bar button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw();
  });
  draw();
  return c;
}
window.FertPhosCap = {build};
})();
