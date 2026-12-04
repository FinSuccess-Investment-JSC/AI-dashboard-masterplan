/* Hàng không · 2.5 Thị phần nội địa theo hãng (04/12/2026).
   Chỉ tiêu: thị phần vận chuyển hành khách nội địa theo SỐ LƯỢT KHÁCH (không phải số chuyến, ghế hay doanh thu).
   Nguồn: báo cáo thường niên Vietjet 2024 (bảng 2017–2024) và 2025 (biểu đồ CAAV), đọc trực tiếp PDF; chuỗi VNA Group (BCTN Vietnam Airlines)
   có phạm vi khác nên chỉ nằm ở bảng chi tiết, không đưa vào cơ cấu 100%.
   Ô không có số (BCTN in "-") bỏ trống, không gán 0. 2025: Pacific nằm trong "Khác" nên có chế độ gộp Pacific + khác xuyên suốt chuỗi. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const r1 = v => Math.round(v * 10) / 10;
const OBS = () => (window.AVIATION_DATA || {}).obs || [];
const COL = {'Vietjet Air': '#d1583f', 'Vietnam Airlines': '#2938A8', 'Pacific Airlines': '#8997D6', 'Bamboo Airways': '#27af95', 'Khác': '#6b7686', 'Pacific và các hãng khác': '#6b7686'};
const ORDER = ['Vietjet Air', 'Vietnam Airlines', 'Pacific Airlines', 'Bamboo Airways', 'Khác'];
const ST = {mode: 'stack', group: 'merged'};
let HOST = null, TABLE = null;

const data = () => OBS().filter(o => o.metric_id === 'dom_share');
const years = () => [...new Set(data().map(o => o.period_label))].sort();
const get = (n, y) => data().find(o => o.segment === n && o.period_label === y);

function series() {
  const Y = years(), out = [];
  const col = (n, f) => Y.map(y => f(y));
  if (ST.group === 'merged') {
    ['Vietjet Air', 'Vietnam Airlines', 'Bamboo Airways'].forEach(n => out.push({name: n, color: COL[n], values: col(n, y => get(n, y)?.value ?? null)}));
    out.push({name: 'Pacific và các hãng khác', color: COL['Pacific và các hãng khác'], values: col('x', y => { const k = get('Khác', y), p = get('Pacific Airlines', y); return k ? r1(k.value + (p ? p.value : 0)) : null; })});
  } else {
    ORDER.forEach(n => { const v = col(n, y => get(n, y)?.value ?? null); if (v.some(x => x != null)) out.push({name: n, color: COL[n], values: v}); });
  }
  return out;
}
const srcOfYear = y => [...new Set(data().filter(o => o.period_label === y).map(o => `${o.source_name} (${o.source_page})`))];

function draw() {
  const Y = years(), S = series(), line = ST.mode === 'line';
  const tip = i => {
    const y = Y[i], p = Y[i - 1], l = [];
    if (p && +p === +y - 1) {
      const d = S.map(s => Number.isFinite(s.values[i]) && Number.isFinite(s.values[i - 1]) ? `${s.name}: ${sg(s.values[i] - s.values[i - 1])}` : null).filter(Boolean);
      if (d.length) l.push('Thay đổi so ' + p + ' (điểm %): ' + d.join(' · '));
    }
    if (y === '2025' && ST.group === 'detail') l.push('2025: Pacific, VASCO, Sun PhuQuoc, Vietravel nằm trong "Khác"; Pacific chưa tách riêng');
    const tot = S.reduce((a, s) => a + (s.values[i] || 0), 0); if (Math.abs(tot - 100) > 0.05) l.push(`Tổng các hãng: ${nf(tot)}% (làm tròn ở nguồn)`);
    srcOfYear(y).forEach(x => l.push('Nguồn: ' + x));
    return l;
  };
  const model = {categories: Y, series: S.map(s => line ? {...s, kind: 'line'} : s), unit: '%', digits: 1, time: true, tip, aria: 'Thị phần nội địa theo hãng, % số lượt khách',
    key: HOST.id + (line ? '-line' : '-stack'), barScale: 1.4, zeroBase: true, types: ['stack', 'line'], stackable: true};
  if (line) model.native = 'line';
  else Object.assign(model, {native: 'stack', yMax: 100, yMaxHard: 100, labels: true, labelsInside: true, series: S.map(s => ({...s, labelMin: 4}))});
  if (window.ChartTypes) ChartTypes.mount(HOST, model, () => { HOST.innerHTML = ChartTypes.render(model, model.native); });
}

function ctl() {
  HOST.parentElement.querySelectorAll(':scope > .dem-ctl').forEach(x => x.remove());
  const bar = document.createElement('div'); bar.className = 'rf-ctl dem-ctl';
  [{label: 'Kiểu', cur: ST.mode, key: 'mode', opts: [['stack', 'Cơ cấu 100%'], ['line', 'Xu hướng (đường)']]},
   {label: 'Nhóm hãng', cur: ST.group, key: 'group', opts: [['merged', 'Gộp Pacific + khác'], ['detail', 'Chi tiết']]}].forEach(g => {
    const w = document.createElement('div'); w.className = 'dem-g';
    const l = document.createElement('span'); l.className = 'dem-gl'; l.textContent = g.label; w.append(l);
    g.opts.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rf-tog' + (g.cur === v ? ' on' : ''); b.textContent = t;
      b.addEventListener('click', () => { if (ST[g.key] === v) return; ST[g.key] = v; ctl(); draw(); }); w.append(b); });
    bar.append(w);
  });
  HOST.before(bar);
}

// Bảng dữ liệu gốc: từng điểm kèm phạm vi, nguồn (mở được tài liệu), trang, ngày công bố, loại số
function table() {
  if (!TABLE) return;
  const rows = OBS().filter(o => o.metric_id === 'dom_share' || o.metric_id === 'dom_share_vna_group')
    .sort((a, b) => (a.metric_id === b.metric_id ? 0 : a.metric_id === 'dom_share' ? -1 : 1) || (a.period_label < b.period_label ? 1 : a.period_label > b.period_label ? -1 : ORDER.indexOf(a.segment) - ORDER.indexOf(b.segment)));
  const head = ['Kỳ', 'Hãng', 'Thị phần (%)', 'Lượt khách (triệu)', 'Phạm vi', 'Nguồn (mở tài liệu)', 'Trang', 'Ngày công bố', 'Loại số', 'Ghi chú'];
  let last = null, h = '<thead><tr>' + head.map(x => `<th>${x}</th>`).join('') + '</tr></thead><tbody>';
  rows.forEach(o => {
    if (o.metric_id !== last) { last = o.metric_id; h += `<tr class="ds-grp"><td colspan="${head.length}">${o.metric_id === 'dom_share' ? 'Chuỗi các hãng nội địa (cơ cấu 100%)' : 'Chuỗi tham chiếu VNA Group theo BCTN Vietnam Airlines (phạm vi khác, không cộng với các hãng trên)'}</td></tr>`; }
    h += `<tr><td>${esc(o.period_label)}</td><td>${esc(o.segment)}</td><td>${nf(o.value, 1)}</td><td>${Number.isFinite(o.passengers) ? nf(o.passengers, 2) : '—'}</td><td>${esc(o.coverage || '')}</td>`
      + `<td><a href="${esc(o.source_url)}" target="_blank" rel="noopener">${esc(o.source_name || 'Tài liệu gốc')}</a></td><td>${esc(o.source_page || '')}</td><td>${esc((o.published_at || '').split('-').reverse().join('/'))}</td><td>${esc(o.status || '')}</td><td>${esc(o.note || '')}</td></tr>`;
  });
  TABLE.innerHTML = h + '</tbody>';
}

function register(c) {
  const host = document.getElementById(c.id); if (!host) return null;
  HOST = host; TABLE = c.table ? document.getElementById(c.table) : null;
  if (!data().length) { host.innerHTML = '<p class="rf-note dem-empty">Chưa có dữ liệu thị phần.</p>'; return null; }
  ctl(); draw(); table();
  return {period: years().at(-1)};
}
window.HK_DSH = {register};
})();
