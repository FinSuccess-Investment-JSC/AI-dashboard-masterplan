/* Chuỗi giá trị ngành vàng bạc, đá quý & trang sức Việt Nam (01/12/2026). Dữ liệu sơ đồ, sửa tay; vẽ ở Ban-le/app/retail-jewelry-chain.js.
   lanes: luồng giá trị (màu, nút lọc). nodes: id, col (1 nguồn · 2a chế biến theo luồng · 2b chế tác kim hoàn · 3 sản phẩm · 4 phân phối), row, rows (số hàng chiếm),
   lanes, title, items (dòng nhỏ), steps (quy trình), chips (doanh nghiệp/thương hiệu: [tên, ghi chú hệ sinh thái]), tip (mô tả khi rê chuột).
   edges: [từ, tới, lanes, kiểu] — kiểu 'dash' cho vòng tái chế. Doanh nghiệp: dữ liệu khởi tạo, đã đối chiếu hiện diện tại Việt Nam (xem verify). */
window.RETAIL_JEWELRY_CHAIN = {
  title: 'Chuỗi giá trị ngành vàng bạc, đá quý & trang sức',
  cols: [['1', 'Nguồn nguyên liệu'], ['2', 'Sản xuất & chế tác'], ['3', 'Sản phẩm'], ['4', 'Phân phối & thương hiệu']],
  lanes: [
    ['gold', 'Vàng', '#B89032'], ['silver', 'Bạc', '#94A3B8'], ['nat', 'Kim cương tự nhiên', '#4B83B5'], ['lab', 'Kim cương nuôi cấy', '#8064C2'],
    ['gem', 'Đá quý', '#31958A'], ['pearl', 'Ngọc trai', '#C49AAA'], ['fashion', 'Trang sức thời trang', '#9CA3AF']],
  nodes: [
    // Cột 1 – nguồn nguyên liệu
    {id: 'a1', col: '1', row: 1, lanes: ['gold'], title: 'A. Vàng nguyên liệu', items: ['Vàng khai thác quốc tế', 'Vàng nguyên liệu nhập khẩu (hạn mức và giấy phép từng lần của NHNN)'], tip: 'Vàng nguyên liệu đầu vào cho sản xuất vàng tích trữ và trang sức'},
    {id: 'b1', col: '1', row: 2, lanes: ['silver'], title: 'B. Bạc & kim loại quý khác', items: ['Bạc nguyên liệu', 'Platinum, palladium', 'Hợp kim chế tác'], tip: 'Bạc cho bạc tích trữ và trang sức bạc; platinum, palladium, hợp kim cho chế tác'},
    {id: 'a2', col: '1', row: 3, rows: 2, lanes: ['gold'], title: 'A. Vàng trong nước', items: ['Vàng thu mua trong nước', 'Vàng tái chế từ trang sức cũ'], tip: 'Nhận vàng quay vòng từ thu mua, thu đổi trang sức cũ'},
    {id: 'c1', col: '1', row: 5, lanes: ['nat'], title: 'C. Kim cương tự nhiên', items: ['Khai thác, kim cương thô', 'Kim cương đã cắt mài', 'Trung tâm giao dịch, chế tác: Antwerp, Surat, Dubai, Hong Kong'], tip: 'Kim cương khai thác từ mỏ, giao dịch qua các trung tâm quốc tế'},
    {id: 'd1', col: '1', row: 6, lanes: ['lab'], title: 'D. Kim cương nuôi cấy', items: ['Công nghệ CVD, HPHT', 'Thô và đã cắt mài'], tip: 'Kim cương tạo trong phòng thí nghiệm; chuỗi riêng, không gộp với kim cương tự nhiên'},
    {id: 'e1', col: '1', row: 7, lanes: ['gem'], title: 'E. Đá quý', items: ['Ruby, Sapphire, Emerald', 'Jade, Tourmaline', 'Đá bán quý'], tip: 'Đá quý thiên nhiên và đá bán quý'},
    {id: 'e2', col: '1', row: 8, lanes: ['pearl'], title: 'E. Ngọc trai', items: ['Ngọc trai tự nhiên', 'Ngọc trai nuôi cấy'], tip: 'Ngọc trai tự nhiên và nuôi cấy'},
    {id: 'f1', col: '1', row: 9, lanes: ['fashion'], title: 'F. Vật liệu trang sức thời trang', items: ['Moissanite, CZ, pha lê', 'Thép không gỉ, kim loại mạ'], tip: 'Vật liệu không thuộc nhóm kim loại quý, đá quý'},
    {id: 'imp', col: '1', row: 11, lanes: ['gold', 'silver', 'nat', 'lab', 'gem', 'pearl', 'fashion'], title: 'Trang sức thành phẩm nhập khẩu', items: ['Đi thẳng vào phân phối, không qua sản xuất trong nước'], tip: 'Hàng thành phẩm nhập khẩu'},
    // Cột 2a – chế biến theo luồng
    {id: 'p1', col: '2a', row: 1, rows: 2, lanes: ['gold', 'silver'], title: 'Luồng 1 · Vàng, bạc tích trữ', steps: ['Tinh luyện', 'Kiểm định độ tinh khiết', 'Đúc, dập, tạo hình', 'Kiểm định thành phẩm'],
      items: ['Vàng miếng: sản xuất có điều kiện, NHNN cấp phép', 'Vàng nhẫn trơn 9999', 'Bạc miếng, bạc thỏi'], tip: 'Sản xuất vàng miếng phải được NHNN cấp phép (NĐ 232/2025 sửa NĐ 24/2012, bỏ độc quyền nhà nước): doanh nghiệp vốn điều lệ từ 1.000 tỷ đồng, ngân hàng từ 50.000 tỷ đồng, có giấy phép kinh doanh mua bán vàng miếng'},
    {id: 'p3', col: '2a', row: 5, lanes: ['nat'], title: 'Luồng 3 · Chế tác kim cương tự nhiên', steps: ['Phân loại', 'Cắt', 'Mài', 'Đánh bóng', 'Phân cấp', 'Kiểm định'], tip: 'Sau kiểm định: bán kim cương rời hoặc chuyển sang gắn đá'},
    {id: 'p4', col: '2a', row: 6, lanes: ['lab'], title: 'Luồng 4 · Chế tác kim cương nuôi cấy', steps: ['CVD/HPHT', 'Cắt mài', 'Đánh bóng', 'Phân cấp', 'Kiểm định'], tip: 'Sau kiểm định: bán rời hoặc gắn lên trang sức'},
    {id: 'p5', col: '2a', row: 7, rows: 2, lanes: ['gem', 'pearl'], title: 'Luồng 5 · Đá quý, ngọc trai', steps: ['Phân loại', 'Xử lý (nếu có)', 'Cắt mài hoặc khoan', 'Đánh bóng', 'Kiểm định'], tip: 'Bán đá rời hoặc gắn lên trang sức'},
    {id: 'p6', col: '2a', row: 9, lanes: ['fashion'], title: 'Luồng 6 · Trang sức thời trang', steps: ['Thiết kế', 'Tạo hình', 'Gia công', 'Mạ', 'Lắp ráp', 'Hoàn thiện'], tip: 'Sản xuất trang sức thời trang'},
    // Cột 2b – chế tác kim hoàn (nơi các luồng giao nhau)
    {id: 'p2', col: '2b', row: 3, rows: 2, lanes: ['gold', 'silver', 'nat', 'lab', 'gem', 'pearl'], title: 'Luồng 2 · Sản xuất trang sức kim hoàn',
      steps: ['Thiết kế, CAD/3D', 'Tạo mẫu, khuôn', 'Nấu, pha hợp kim', 'Đúc, tạo hình', 'Gia công kim hoàn', 'Gắn kim cương, đá quý, ngọc trai', 'Đánh bóng, hoàn thiện', 'Kiểm định'],
      chips: [['PNJ'], ['DOJI'], ['SJC'], ['Nhà máy gia công OEM/ODM'], ['Xưởng kim hoàn độc lập'], ['Nghệ nhân kim hoàn']], tip: 'Nơi kim loại quý gặp kim cương, đá quý, ngọc trai (công đoạn gắn đá)'},
    // Cột 3 – sản phẩm
    {id: 's01', col: '3', row: 1, lanes: ['gold'], title: '01 · Vàng tích trữ', items: ['Vàng miếng', 'Vàng nhẫn trơn 9999']},
    {id: 's02', col: '3', row: 2, lanes: ['silver'], title: '02 · Bạc tích trữ', items: ['Bạc miếng', 'Bạc thỏi']},
    {id: 's03', col: '3', row: 3, lanes: ['gold', 'silver'], title: '03 · Trang sức vàng & platinum', items: ['Vàng 24K, 18K, 14K, 10K', 'Platinum', 'Trang sức cưới, hồi môn']},
    {id: 's08', col: '3', row: 4, lanes: ['silver'], title: '08 · Trang sức bạc', items: ['Bạc 925', 'Nhẫn, vòng tay, dây chuyền', 'Charm, phụ kiện bạc']},
    {id: 's04', col: '3', row: 5, lanes: ['nat'], title: '04 · Kim cương tự nhiên', items: ['Kim cương rời', 'Nhẫn cầu hôn, nhẫn cưới', 'Trang sức đính kim cương']},
    {id: 's05', col: '3', row: 6, lanes: ['lab'], title: '05 · Kim cương nuôi cấy', items: ['Kim cương nuôi cấy rời', 'Trang sức đính kim cương nuôi cấy']},
    {id: 's06', col: '3', row: 7, lanes: ['gem'], title: '06 · Đá quý', items: ['Đá quý rời', 'Trang sức Ruby, Sapphire, Emerald, đá màu']},
    {id: 's07', col: '3', row: 8, lanes: ['pearl'], title: '07 · Ngọc trai', items: ['Ngọc trai rời', 'Dây chuyền, trang sức gắn ngọc trai']},
    {id: 's09', col: '3', row: 9, lanes: ['fashion'], title: '09 · Trang sức thời trang', items: ['Moissanite, CZ, pha lê', 'Kim loại mạ, phụ kiện thời trang']},
    {id: 's10', col: '3', row: 10, lanes: ['gold', 'nat', 'lab', 'gem', 'pearl'], title: 'Trang sức cao cấp & xa xỉ', items: ['Phân khúc định vị, phủ nhiều nhóm nguyên liệu; không phải quy trình riêng'], band: true},
    // Cột 4 – phân phối & thương hiệu
    {id: 'd01', col: '4', row: 1, lanes: ['gold'], title: 'Vàng tích trữ', chips: [['SJC'], ['DOJI'], ['PNJ'], ['Bảo Tín Minh Châu'], ['Bảo Tín Mạnh Hải'], ['Phú Quý'], ['Mi Hồng'], ['Tiệm vàng truyền thống']]},
    {id: 'd02', col: '4', row: 2, lanes: ['silver'], title: 'Bạc tích trữ', chips: [['Phú Quý'], ['Doanh nghiệp, đại lý kinh doanh bạc']]},
    {id: 'd03', col: '4', row: 3, lanes: ['gold'], title: 'Trang sức vàng', chips: [['PNJ'], ['DOJI'], ['SJC'], ['Huy Thanh Jewelry'], ['Bảo Tín Minh Châu'], ['Cửa hàng kim hoàn độc lập']]},
    {id: 'd08', col: '4', row: 4, lanes: ['silver'], title: 'Trang sức bạc', chips: [['PNJ'], ['Pandora'], ['Thương hiệu bạc nội địa']]},
    {id: 'd04', col: '4', row: 5, lanes: ['nat'], title: 'Kim cương tự nhiên', chips: [['PNJ'], ['DOJI'], ['Thế Giới Kim Cương', 'hệ sinh thái DOJI'], ['Tierra Diamond'], ['Lộc Phúc Fine Jewelry']]},
    {id: 'd05', col: '4', row: 6, lanes: ['lab'], title: 'Kim cương nuôi cấy', chips: [['Labdiamond'], ['HAR'], ['Clarity Diamond', 'Nobleco'], ['20Carats'], ['Thương hiệu chuyên biệt khác']]},
    {id: 'd06', col: '4', row: 7, lanes: ['gem'], title: 'Đá quý', chips: [['DOJI'], ['PNJ'], ['Nhà phân phối đá quý chuyên biệt']]},
    {id: 'd07', col: '4', row: 8, lanes: ['pearl'], title: 'Ngọc trai', chips: [['Hoàng Gia Pearl'], ['PNJ'], ['Thương hiệu ngọc trai chuyên biệt']]},
    {id: 'd09', col: '4', row: 9, lanes: ['fashion'], title: 'Trang sức thời trang', chips: [['Thương hiệu trang sức nội địa'], ['Thương hiệu phụ kiện thời trang']]},
    {id: 'd10', col: '4', row: 10, lanes: ['gold', 'nat', 'lab', 'gem', 'pearl'], title: 'Cao cấp & xa xỉ', chips: [['CAO Fine Jewellery', 'hệ sinh thái PNJ'], ['Cartier'], ['Tiffany & Co.'], ['BVLGARI'], ['Van Cleef & Arpels']]},
    {id: 'ch', col: '4', row: 11, lanes: ['gold', 'silver', 'nat', 'lab', 'gem', 'pearl', 'fashion'], title: 'Kênh đầu ra chung', chips: [['Chuỗi bán lẻ có thương hiệu'], ['Tiệm vàng truyền thống'], ['Cửa hàng chuyên biệt'], ['Boutique cao cấp'], ['Thương mại điện tử'], ['Bán sỉ B2B'], ['Xuất khẩu']]}
  ],
  edges: [
    ['a1', 'p1', ['gold']], ['a1', 'p2', ['gold']], ['a2', 'p2', ['gold']], ['a2', 'p1', ['gold']], ['b1', 'p1', ['silver']], ['b1', 'p2', ['silver']],
    ['c1', 'p3', ['nat']], ['d1', 'p4', ['lab']], ['e1', 'p5', ['gem']], ['e2', 'p5', ['pearl']], ['f1', 'p6', ['fashion']],
    ['p1', 's01', ['gold']], ['p1', 's02', ['silver']],
    ['p3', 'p2', ['nat']], ['p4', 'p2', ['lab']], ['p5', 'p2', ['gem', 'pearl']],
    ['p3', 's04', ['nat']], ['p4', 's05', ['lab']], ['p5', 's06', ['gem']], ['p5', 's07', ['pearl']], ['p6', 's09', ['fashion']],
    ['p2', 's03', ['gold', 'silver']], ['p2', 's08', ['silver']], ['p2', 's04', ['nat']], ['p2', 's05', ['lab']], ['p2', 's06', ['gem']], ['p2', 's07', ['pearl']], ['p2', 's10', ['gold', 'nat', 'lab', 'gem', 'pearl']],
    ['s01', 'd01', ['gold']], ['s02', 'd02', ['silver']], ['s03', 'd03', ['gold']], ['s08', 'd08', ['silver']], ['s04', 'd04', ['nat']], ['s05', 'd05', ['lab']],
    ['s06', 'd06', ['gem']], ['s07', 'd07', ['pearl']], ['s09', 'd09', ['fashion']], ['s10', 'd10', ['gold', 'nat', 'lab', 'gem', 'pearl']],
    ['imp', 'ch', ['gold', 'silver', 'nat', 'lab', 'gem', 'pearl', 'fashion']]
  ],
  recycle: ['Thu mua vàng cũ', 'Thu đổi trang sức', 'Tinh luyện, tái chế', 'Quay lại nguồn vàng nguyên liệu'],
  support: [['Kiểm định kim cương', 'GIA, IGI (giấy chứng nhận quốc tế), P-Lab (PNJ)'], ['Kiểm định đá quý', 'P-Lab (PNJ)'], ['Kiểm định hàm lượng kim loại', ''], ['Bảo hành, sửa chữa', ''], ['Thu mua, thu đổi', ''], ['Logistics hàng giá trị cao', '']],
  source: 'FISC tự tổng hợp; quy định: Nghị định 24/2012/NĐ-CP sửa đổi bởi Nghị định 232/2025/NĐ-CP',
  sourceUrl: 'https://tapchinganhang.gov.vn/chinh-thuc-bai-bo-quy-dinh-nha-nuoc-doc-quyen-san-xuat-vang-mieng-xuat-nhap-khau-vang-nguyen-lieu-de-san-xuat-vang-mieng-16453.html'
};
