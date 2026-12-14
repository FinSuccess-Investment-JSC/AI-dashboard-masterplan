/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
// Ô số đầu sub-tab Bức tranh ngành bị pkg-frame.js gỡ khỏi .kpi và dựng lại thành .nh-tile: đọc lại từ ô đó (nhãn đầu), không nhập tay.
const tileNum = lab => () => {
  const t = [...document.querySelectorAll('.nh-tile')].find(x => (x.querySelector('.tr-k')?.textContent || '').trim().startsWith(lab));
  if (!t) return null;
  const q = s => (t.querySelector(s)?.textContent || '').replace(/\s+/g, ' ').trim();
  const v = t.querySelector('.tr-v'), val = v ? [...v.childNodes].map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';  // số và đơn vị (small) là hai nút: nối bằng dấu cách
  return [`${q('.tr-k')}: ${val}`, q('.tr-s')].filter(Boolean).join(' · ');
};
// Số nhập khẩu hạt mới nhất: đọc từ chuỗi chu kỳ (data/cycle/plastic.js) lúc mở thẻ, không nhập tay.
function importNum() {
  const rows = window.SECTOR_CYCLE?.plastic?.views?.all?.op?.rows || [], r = rows.filter(x => x.v != null && x.g3 != null).at(-1);
  if (!r) return null;
  const f = (x, d) => x.toLocaleString('vi-VN', {maximumFractionDigits: d, minimumFractionDigits: d}), g = r.g3 * 100;
  return `Nhập khẩu hạt nhựa (suy ra) T${Number(r.p.slice(5))}/${r.p.slice(0, 4)}: ${f(r.v, 0)} nghìn tấn · 3 tháng so cùng kỳ ${g > 0 ? '+' : ''}${f(g, 1)}%`;
}
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'BLS (PPI hạt nhựa Mỹ); EIA; Hải quan Việt Nam', items: [
  {t: 'Giá hạt nhựa và giá dầu', nums: [tileNum('Giá hạt nhựa (PPI Mỹ)'), tileNum('Dầu Brent')],
   imp: 'Hạt nhựa là chi phí lớn nhất của doanh nghiệp ống nhựa và bao bì. Kiểm định ở tab Chu kỳ ngành: giá hạt (đơn giá nhập, PPI hạt nhựa Mỹ) liên hệ nghịch với biên gộp quý; Brent chỉ đi cùng doanh thu danh nghĩa, không dẫn biên.',
   next: 'PPI hạt nhựa tháng tới; giá Brent', link: '?sub=world#mt2', lab: 'Bức tranh ngành › Nhựa thế giới'},
  {t: 'Nhập khẩu hạt nhựa', nums: [importNum],
   imp: 'Việt Nam nhập phần lớn hạt nhựa; lượng nhập phản ánh nhu cầu sản xuất cộng tích trữ, đơn giá nhập là mặt bằng giá nguyên liệu doanh nghiệp đang trả. Khối lượng nhập không phải thước đo sạch của cầu: Long Sơn thay một phần nhập khẩu từ 08/2025 và có đợt tích trữ 03/2026; kiểm định ở tab Chu kỳ ngành không thấy liên hệ có ý nghĩa của khối lượng nhập với doanh thu, biên gộp hay LNST.',
   next: 'nhập khẩu chất dẻo nguyên liệu tháng tới (Hải quan)', link: '?sub=vn#mt2', lab: 'Bức tranh ngành › Nhựa Việt Nam'},
  {t: 'Xuất khẩu sản phẩm nhựa', nums: [tileNum('Xuất khẩu sản phẩm nhựa')],
   imp: 'Doanh nghiệp bao bì, túi nhựa xuất khẩu phụ thuộc đơn hàng nước ngoài và các vụ phòng vệ thương mại ở thị trường nhập khẩu.',
   next: 'xuất khẩu sản phẩm nhựa tháng tới (Hải quan)', link: '?sub=vn#mt2', lab: 'Bức tranh ngành › Nhựa Việt Nam'},
]};
