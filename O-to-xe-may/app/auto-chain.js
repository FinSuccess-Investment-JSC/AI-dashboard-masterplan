/* Ô tô – Xe máy · Tổng quan ngành (28/11/2026):
   - 00 Bản đồ ngành (#chAutoChain, thẻ oto-01): sơ đồ chuỗi giá trị 5 khâu + nhánh hậu mãi + nhánh sở hữu vốn VEA + lớp hệ sinh thái.
     Bộ lọc Toàn ngành / Ô tô / Xe máy / Xe điện; chế độ luồng hàng hóa / luồng tiền; bấm mã để sáng các khâu; rê/bấm khâu xem kinh tế học, KPI, rủi ro.
   Số: window.AUTO_MODEL (scripts/build_auto_model.py: BCTC hợp nhất VNDirect + data/auto/business-model.json). Thiếu số thì bỏ ô, không ước.
   30/11/2026: 00 dùng ChevronChain (app/value-chain-chevron.js + app/auto-chain-data.js); bỏ mục 01 Mô hình kiếm tiền (oto-05) theo yêu cầu. */
(() => {
'use strict';
if (document.body.dataset.pkg !== 'auto') return;
const AM = window.AUTO_MODEL || {}, F = AM.fin || {}, DOC = AM.doc || {}, FS = AM.fs || {};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const link = ([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n);
const FSRC = ['BCTC hợp nhất (VNDirect finfo)', FS.url || 'https://dstock.vndirect.com.vn/'];

/* ======================= 00 Bản đồ ngành =======================
   Phần vẽ: app/value-chain-chevron.js (ChevronChain, dùng chung). Dữ liệu công đoạn, mũi tên, ma trận: app/auto-chain-data.js.
   Ở đây chỉ cấp số thật (BCTC VNDirect, data/auto/business-model.json, ô số tài liệu trong auto-config.js) và liên kết sang 1.1. */
function chainMap(host) {
  const spec = window.AUTO_CHAIN_SPEC; if (!spec || !window.ChevronChain) return;
  host.className = ''; host.innerHTML = '';
  const v25 = F.VEA?.['2025'] || {}, dv = DOC.vea?.dividends_by_jv;
  const dy = dv ? Object.keys(dv.rows).filter(k => /^\d{4}$/.test(k)).sort().at(-1) : null;
  const dsum = dy ? dv.rows[dy].reduce((a, b) => a + (b || 0), 0) : null;
  const jv = DOC.vea?.jv || [];
  const ownership = jv.length && fin(v25.assoc) && fin(dsum) ? {
    holder: 'VEA', sub: 'Tổng Công ty Máy động lực và Máy nông nghiệp Việt Nam',
    children: jv.map(j => ({name: j.name, short: j.short, pct: j.pct, seg: j.seg, note: j.note.split(' · ')[0]})),
    acc: {label: 'Lãi liên doanh ghi nhận 2025', value: nf(v25.assoc) + ' tỷ'},
    cash: {label: `Cổ tức tiền nhận ${dy}`, value: nf(dsum) + ' tỷ'},
    note: `Lãi liên doanh = lợi nhuận sau thuế liên doanh × tỷ lệ sở hữu, ghi vào lợi nhuận hợp nhất VEA (phương pháp vốn chủ sở hữu); doanh thu bán xe của liên doanh không vào doanh thu VEA. Tiền chỉ về khi liên doanh chia cổ tức. Hai số là hai dòng khác bản chất (kế toán và tiền), không cộng. Ford VN sở hữu gián tiếp qua Diesel Sông Công (công ty con 100%).`
  } : null;
  ChevronChain.mount(host, spec, {ownership, detail: false}); // 01/12/2026: bỏ bảng chi tiết công đoạn theo yêu cầu.
  const card = host.closest('.card');
  if (card && !card.querySelector(':scope>.pw-src')) {
    const mix = Object.values(DOC.dealer_mix || {}).map(m => m.source).filter(Boolean);
    card.append(make('div', 'pw-src', `Nguồn: FinSuccess tổng hợp; ${link(FSRC)}; ${link(DOC.vea?.jv_source || ['VEA · Báo cáo thường niên 2024', ''])} (tỷ lệ sở hữu, ${esc(DOC.vea?.jv_period || '')}); ${dv ? link(dv.source) + ' (cổ tức theo liên doanh)' : ''}${DOC.tmt?.source ? '; ' + link(DOC.tmt.source) : ''}; ${mix.map(link).join('; ')}; VAMA, VAMM, VinFast (ô số Bức tranh ngành)`));
    card.dataset.refreshStatus = 'loaded';
  }
}

/* ======================= Khởi động ======================= */
function init() {
  const a = document.getElementById('chAutoChain');
  try { if (a && !a.dataset.acDone) { a.dataset.acDone = '1'; chainMap(a); } } catch (e) { console.warn('auto chain', e); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
