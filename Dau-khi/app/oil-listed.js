/* Dầu khí · Tài chính ngành › 02 Doanh nghiệp niêm yết (01/12/2026, người dùng chốt ba mục đích của tab Tài chính ngành):
   01 cộng gộp theo khâu / cả ngành (oil-finance.js) · 02 so sánh TỪNG DOANH NGHIỆP với nhau bằng bộ chỉ tiêu đặc trưng của ngành
   (KHÔNG có định giá) · 03 chỉ định giá (peer-valuation.js + oil-valuation.js).
   02/12/2026 (người dùng): "thay vì cho chọn thì cứ hiện chart ra, phân chia theo các phần tương ứng" → mỗi chỉ tiêu MỘT chart xu hướng
   theo kỳ kiểu Stock dashboard (app/company-trend.js, mount với metric cố định), xếp theo mục: Lõi chung (mọi mã, mặc định bật 5 mã lớn
   mỗi khâu một mã) rồi từng khâu (chỉ mã của khâu). Danh sách chỉ tiêu = CompanyTrend.XMATRIX.OIL_FIN; 2 chart mỗi hàng, chart lẻ cuối mục
   trải hết hàng. Mỗi chart giữ Đường/Cột/Miền, 1N–5N, trục Từ 0/Vừa dữ liệu, chú giải bấm thêm bớt. Bản cũ (lưới xếp hạng SVG, chart một
   khối có thanh chỉ tiêu) bỏ cùng ngày. Bảng "Số vận hành" (OIL_MANUAL, peer-valuation.js dựng ở 03) dời xuống cuối 02. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const CORE_DEFAULT = ['PVS', 'GAS', 'PVT', 'BSR', 'PLX'];  // Lõi chung: mỗi khâu một mã lớn, các mã khác bật qua chú giải

function build(host) {
  const D = window.OIL_FIN, CT = window.CompanyTrend, Q = window.COMPANY_QUARTERLY;
  if (!D || !CT?.XMATRIX?.OIL_FIN || !Q || host.querySelector('.ol3')) return;
  // Chart một khối có thanh chỉ tiêu (financial-comparison.js dựng, oil-frame.js đưa lên đầu 02): thay bằng lưới dưới, ẩn không xóa.
  host.querySelectorAll('.company-trend:not(.ct-fixed)').forEach(n => { n.hidden = true; n.classList.add('of-hidden-legacy'); });
  const ALL = D.companies.map(c => c.ticker), tickersOf = ids => D.companies.filter(c => ids.includes(c.group)).map(c => c.ticker);
  const wrap = el('div', 'ol3 of-wide');  // of-wide: .of-body là lưới 2 cột, khối này trải hết hàng wrap.dataset.blockId = 'dau-khi-listed-trends'; wrap.dataset.updateKind = 'derived'; wrap.dataset.cadence = 'quarterly';
  wrap.append(el('div', 'ol3-head', `<div class="chart-title">So sánh 12 doanh nghiệp theo kỳ: lõi chung + chỉ tiêu riêng từng khâu</div>
    <div class="chart-sub">Mỗi chỉ tiêu một chart, theo quý từ BCTC hợp nhất (TTM cho số phát sinh, cuối quý cho số dư) · mục khâu chỉ vẽ mã của khâu · bấm chú giải để thêm bớt mã. Định giá ở sub-tab 03.</div>`));
  let n = 0;
  CT.XMATRIX.OIL_FIN.forEach(([sec, keys, gs], si) => {
    const ts = gs ? tickersOf(gs) : ALL, metrics = keys;  // 07/12/2026: bỏ 5 chart chung (biên gộp, biên ròng, doanh thu, lãi gộp, lãi ròng) vì 01 đã có theo khâu
    const h = el('div', 'ol2-sec', `<h3 class="subhead">${esc(sec)}</h3><span>${esc(ts.join(', '))}${gs ? ' · chỉ tiêu riêng của khâu' : ' · ' + ts.length + ' mã, mặc định bật ' + CORE_DEFAULT.join(', ')}</span>`), g = el('div', 'ol3-grid');
    metrics.forEach(k => { const card = CT.mount(g, {sector: 'oil', metric: k, only: ts, compact: true, nosave: true, selected: gs ? ts : CORE_DEFAULT.filter(t => ts.includes(t))}); if (card) { card.classList.add('fs-share-host'); g.append(card); n++; } });
    if (g.children.length) { h.id = 'ol3-s' + si; wrap.append(h, g); }
  });
  if (!n) return;
  // 02/12/2026 (người dùng chọn ý 2): thanh nhảy nhanh theo mục, dính dưới thanh sub-tab; tô mục đang xem khi cuộn.
  const jump = el('div', 'ol3-jump'); jump.setAttribute('role', 'navigation'); jump.setAttribute('aria-label', 'Đi tới mục');
  wrap.querySelectorAll('.ol2-sec').forEach(h => { const b = el('button', '', esc(h.querySelector('h3').textContent.replace('Dịch vụ thượng nguồn', 'Thượng nguồn').replace('Vận tải dầu khí', 'Vận tải').replace('Phân phối xăng dầu', 'Phân phối').replace('Hóa dầu & thương mại khác', 'Hóa dầu & TM'))); b.type = 'button'; b.dataset.to = h.id;
    b.addEventListener('click', () => { const top = h.getBoundingClientRect().top + scrollY - (jump.getBoundingClientRect().bottom - h.getBoundingClientRect().top > 0 ? 0 : 0) - jump.offsetHeight - 80; scrollTo({top, behavior: 'smooth'}); }); jump.append(b); });
  // Thanh sub-tab 01/02/03 cuộn khuất khi xuống sâu: thêm lối sang 01 và 03 ở cuối thanh nhảy (02/12/2026, người dùng tưởng mất tab Định giá).
  jump.append(el('span', 'ol3-sep'));
  [['fin', '01 Lợi nhuận theo khâu'], ['valuation', '03 Định giá & Consensus']].forEach(([k, t]) => { const b = el('button', 'ol3-tab', t + ' →'); b.type = 'button';
    b.addEventListener('click', () => { document.getElementById(`of-mt14-${k}-tab`)?.click(); scrollTo({top: (document.querySelector('.majorpane[data-tab="mt14"]')?.getBoundingClientRect().top || 0) + scrollY - 70, behavior: 'instant'}); }); jump.append(b); });
  wrap.querySelector('.ol3-head').after(jump);
  const secs = [...wrap.querySelectorAll('.ol2-sec')], mark = () => { const y = jump.getBoundingClientRect().bottom + 40; let cur = secs[0]; secs.forEach(s => { if (s.getBoundingClientRect().top <= y) cur = s; }); jump.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.to === cur?.id))); };
  addEventListener('scroll', mark, {passive: true}); setTimeout(mark, 100);
  wrap.append(el('div', 'pw-src', `Nguồn: BCTC hợp nhất quý (WiData), cùng bộ số với sub-tab 01 (dựng ${esc((D.built_at || '').slice(0, 10))}). ROE, ROCE dùng mẫu số bình quân đầu–cuối 4 quý; chưa loại giao dịch mẹ – con (GAS – CNG, PVT – PVP, PLX – PLC). Thiếu số kỳ đó thì không vẽ.`));
  // 07/12/2026 (người dùng: gọn theo góc nhìn nhà đầu tư): thẻ chữ thuần dau-khi-32..35 ẩn (không xóa); giữ dau-khi-31 (tồn kho PLX so với Brent).
  ['dau-khi-32', 'dau-khi-33', 'dau-khi-34', 'dau-khi-35'].forEach(id => { const n = host.querySelector(`[data-block-id="${id}"]`); if (n) { n.hidden = true; n.classList.add('of-hidden-legacy'); } });
  host.prepend(wrap); grabManual(host, wrap);
  setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
}
// Bảng "Số vận hành" (OIL_MANUAL) do peer-valuation.js dựng trong sub-tab 03: số vận hành thuộc so sánh doanh nghiệp, không thuộc định giá → dời sang 02, đặt sau lưới chart.
function grabManual(host, after) {
  const grab = () => { const m = document.querySelector('#of-mt14-valuation .pv-manual, .pv-manual'); if (m && !host.contains(m)) { m.classList.add('of-wide'); const anchor = after || host.querySelector('.ol3'); anchor && host.contains(anchor) ? anchor.after(m) : host.append(m); } };
  grab(); new MutationObserver(grab).observe(document.body, {childList: true, subtree: true});
}
const css = `.ol3-jump{position:sticky;top:var(--ol3-top,58px);z-index:6;display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px;padding:8px 0;background:var(--bg,#f7f8fc)}.ol3-jump button{border:1px solid #d6dbe8;background:#fff;color:#3b4256;border-radius:999px;padding:5px 12px;font:600 12.5px Inter,sans-serif;cursor:pointer}.ol3-sep{width:1px;align-self:stretch;background:#d6dbe8;margin:0 4px}.ol3-jump .ol3-tab{border-style:dashed;color:#1D2678}.ol3-jump button[aria-current=true]{background:#1D2678;border-color:#1D2678;color:#fff}.ol2-sec h3.subhead{margin:0;font:700 14px Inter,sans-serif;color:#1D2678}html[data-theme=dark] .ol3-jump{background:#0b1030}html[data-theme=dark] .ol3-jump button{background:#131a3d;color:#dfe6f7;border-color:#2c3670}
.company-trend:not(.ct-fixed){display:none!important}/* 02/12/2026: chart một khối có thanh chỉ tiêu lặp với lưới từng chỉ tiêu; có thể được dựng sau build() nên ẩn bằng CSS */
.ol3{display:block!important;grid-template-columns:none!important;min-width:0}.ct-fixed .company-trend-metrics{display:none!important}.ct-fixed .ct-quick{display:none!important}.ct-fixed .ct-field{display:none!important}.ol3-head{margin-bottom:4px}.ol3-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:6px}@media(max-width:900px){.ol3-grid{grid-template-columns:1fr}}
.ol3-grid>.card:last-child:nth-child(odd){grid-column:1/-1}.ol3-grid>.card.company-trend{margin:0;min-width:0}.ol3-grid .ct-fixed .chart-title{font-size:14px}.ol3-grid .ct-fixed .ct-controls{gap:6px 10px}
.ol2-sec{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:18px 0 8px;padding-top:12px;border-top:1px solid #e3e7f2}.ol3-head+.ol2-sec{margin-top:6px;padding-top:0;border-top:0}
.ol2-sec b{font:700 14px Inter,sans-serif;color:#1D2678}.ol2-sec span{font-size:12px;color:#7a8399}html[data-theme=dark] .ol2-sec{border-color:#2c3670}html[data-theme=dark] .ol2-sec b{color:#dfe6f7}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
let tries = 0;
// Nhãn 3 sub-tab của Tài chính ngành (07/12/2026). Gốc nằm ở oil-frame.js (mảng subs trong financePane); đổi ở đây để không phải sửa file khung.
function relabel() {
  const L = {fin: ['Lợi nhuận theo khâu', 'Ai kiếm được tiền ở khâu nào của chuỗi dầu khí: doanh thu, lợi nhuận, biên, hiệu quả vốn, đầu tư, tồn kho, tiền ròng và dòng tiền, cộng gộp theo khâu từ BCTC hợp nhất quý.'],
    listed: ['Từng doanh nghiệp', 'So từng doanh nghiệp với nhau: nhóm, biên gộp theo quý, xu hướng các chỉ tiêu chính, số vận hành và tồn kho PLX so với giá Brent. Định giá ở 03.']};
  Object.entries(L).forEach(([k, [t, d]]) => { const b = document.getElementById(`of-mt14-${k}-tab`); if (b && b.dataset.leanLabel !== t) { b.dataset.leanLabel = t; [...b.childNodes].filter(n => n.nodeType === 3).forEach(n => n.remove()); b.append(t); }
    const p = document.querySelector(`#of-mt14-${k} > .pp-head`); if (p) { const h = p.querySelector('h2'), q = p.querySelector('p'); if (h) h.textContent = t; if (q) q.textContent = d; } });
  const sub = document.querySelector('.majorpane[data-tab="mt14"] .sectionhead p'); if (sub) sub.textContent = 'Số liệu tài chính của 12 doanh nghiệp dầu khí niêm yết: lợi nhuận theo khâu, từng doanh nghiệp, định giá và consensus.';
}
function mount() { relabel(); const host = document.querySelector('#of-mt14-listed .of-body'); if (host && window.CompanyTrend && window.OIL_FIN && window.IndustryFin) { build(host); return true; } return false; }
const tick = () => { if (mount() || tries++ > 50) return; setTimeout(tick, 400); };
window.addEventListener('oil:frame', () => { tries = 0; tick(); });
if (document.querySelector('#of-mt14-listed .of-body')) tick();
})();
