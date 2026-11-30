/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'NSO; SHFE, sàn quặng sắt Đại Liên; giá niêm yết Hòa Phát, Hoa Sen; Hải quan; ITC (Mỹ)', items: [
  {t: 'Spread lò cao: giá HRC so với quặng và than cốc', nums: [{kpi: 'spk-spread'}, {kpi: 'spk-hrc'}, {kpi: 'spk-ore'}],
   imp: 'Biên gộp của nhà sản xuất thép tích hợp (lò cao) đi theo chênh lệch giữa giá thép cán nóng và chi phí quặng, than cốc; quặng giảm nhanh hơn HRC thì chênh lệch nới, ngược lại thì hẹp.',
   next: 'giá HRC SHFE và quặng sắt hằng tuần; biên gộp HPG trong BCTC quý tới', link: '?sub=hrc#mt2', lab: 'Bức tranh ngành › HRC'},
  {t: 'Sản lượng và giá thép xây dựng trong nước', nums: [{kpi: 'spk-bar'}, {kpi: 'spk-rebar'}],
   imp: 'Doanh thu thép xây dựng bằng sản lượng nhân giá bán; sản lượng thép thanh đi theo xây dựng nhà ở và đầu tư công trong nước.',
   next: 'sản lượng thép thanh, góc tháng tới (NSO); các kỳ điều chỉnh giá CB300', link: '?sub=rebar#mt2', lab: 'Bức tranh ngành › Thép xây dựng'},
  {t: 'Chênh lệch tôn mạ và xuất khẩu', nums: [{kpi: 'spk-coat'}, {kpi: 'spk-exp'}, {kpi: 'spk-us7210'}],
   imp: 'Chênh tôn lạnh − HRC là phần chế biến mà nhà sản xuất tôn mạ giữ lại; lượng xuất sang Mỹ phụ thuộc các vụ thuế phòng vệ thương mại.',
   next: 'chênh tôn lạnh − HRC; số nhập khẩu HS 7210 của Mỹ hằng tháng', link: '?sub=coat#mt2', lab: 'Bức tranh ngành › Tôn mạ & ống'},
]};
