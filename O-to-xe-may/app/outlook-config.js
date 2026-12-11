/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'NSO; Hải quan; VAMM; BCTC hợp nhất quý (HAX, SVC, CTF)', items: [
  {t: 'Nguồn cung và nhập khẩu ô tô', nums: [{kpi: 'spk-car'}, {kpi: 'spk-carimp'}],
   imp: 'Doanh thu đại lý ô tô đi theo số xe bán; xe lắp ráp trong nước và xe nhập khẩu cạnh tranh trực tiếp trên cùng phân khúc.',
   next: 'ô tô sản xuất, nhập khẩu tháng tới (NSO, Hải quan)', link: '?sub=all#mt2', lab: 'Bức tranh ngành › Ô tô'},
  {t: 'Xe máy bán ra', nums: [{kpi: 'spk-vamm'}, {kpi: 'spk-moto'}],
   imp: 'Doanh nghiệp bán xe máy và phụ tùng đi theo lượng xe bán; nhóm này phụ thuộc sức mua của người thu nhập trung bình và thấp.',
   next: 'số bán VAMM quý tới; xe máy sản xuất tháng tới (NSO)', link: '?sub=moto#mt2', lab: 'Bức tranh ngành › Xe máy'},
  {t: 'Biên lợi nhuận đại lý', nums: [{kpi: 'spk-dgm'}, {kpi: 'spk-dnp'}],
   imp: 'Đại lý có biên gộp mỏng, chịu chiết khấu từ hãng và cơ cấu xe; đối chiếu với số xe bán ở Bức tranh ngành để tách tác động sản lượng.',
   next: 'biên gộp HAX, SVC, CTF trong BCTC quý tới', link: '?sub=margin#mt2', lab: 'Bức tranh ngành › Biên đại lý'},
]};
