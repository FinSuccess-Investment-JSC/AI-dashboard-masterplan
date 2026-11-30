/* Ô tô – Xe máy · dữ liệu sơ đồ chuỗi giá trị (30/11/2026).
   Chỉ có dữ liệu (công đoạn, mũi tên, ma trận kinh tế, hậu mãi, hệ sinh thái, ma trận độ nhạy); phần vẽ ở app/value-chain-chevron.js
   (window.ChevronChain) để ngành khác tái dùng: chép file vẽ, viết một file dữ liệu cùng cấu trúc.
   Quy ước: trường thay đổi theo phân khúc là object khóa theo phân khúc ({all, car, moto, ev}); thiếu phân khúc thì lấy 'all'.
   Ma trận độ nhạy là đánh giá định tính theo cơ chế kinh tế (không chấm điểm): pos có lợi · neg bất lợi · mix hai chiều · low ít tác động trực tiếp.
   Số liệu (BCTC, tỷ lệ sở hữu, cổ tức) không viết ở đây: app/auto-chain.js đọc từ data/auto-model.js khi dựng. */
window.AUTO_CHAIN_SPEC = {
  id: 'auto',
  aria: 'Chuỗi giá trị ngành ô tô, xe máy',
  segments: [['all', 'Toàn ngành'], ['car', 'Ô tô'], ['moto', 'Xe máy'], ['ev', 'Xe điện']],
  modes: [['chain', 'Chuỗi giá trị'], ['cash', 'Dòng tiền'], ['own', 'Sở hữu vốn'], ['driver', 'Biến số lợi nhuận']],
  // Mã niêm yết: vai trò; part = chỉ một phần doanh thu gắn với ô tô, xe máy; eq = sở hữu vốn; model = mô hình kinh doanh (liên kết chỉ hiện khi trang cấp ctx.onModel).
  tickers: {
    TMT: {role: 'Lắp ráp và tự phân phối xe tải nhẹ, xe điện cỡ nhỏ (Wuling)', model: 'mfg'},
    VEA: {role: 'Sở hữu vốn Honda VN 30%, Toyota VN 20%, Ford VN 25%; mảng trực tiếp: động cơ, máy nông nghiệp, cơ khí', model: 'equity', eq: true},
    HAX: {role: 'Đại lý Mercedes-Benz, MG; hợp nhất đại lý VinFast (Tương Lai Việt) từ 3/2026', model: 'dealer'},
    SVC: {role: 'Đại lý đa hãng ô tô: bán xe, dịch vụ, phụ tùng', model: 'dealer'},
    CTF: {role: 'Đại lý ô tô (City Auto): bán xe, dịch vụ, phụ tùng', model: 'dealer'},
    DRC: {role: 'Lốp ô tô tải, xe khách (OEM, thay thế, xuất khẩu)', part: true},
    CSM: {role: 'Săm lốp ô tô, xe máy (OEM, thay thế, xuất khẩu)', part: true},
    SRC: {role: 'Săm lốp xe máy, xe đạp, chủ yếu thị trường thay thế', part: true},
    PAC: {role: 'Ắc quy khởi động ô tô, xe máy (OEM, thay thế) và ắc quy công nghiệp', part: true}
  },
  matrixRows: [['rev', 'Nguồn doanh thu'], ['profit', 'Biến số lợi nhuận'], ['cost', 'Chi phí chính'], ['kpi', 'KPI theo dõi'], ['risk', 'Rủi ro']],
  stages: [
    {id: 'parts', no: '01', icon: 'parts', t: 'Linh kiện', sens: 'parts',
      sub: {all: 'Thép, cao su, lốp, ắc quy, động cơ', car: 'Thép tấm, kính, động cơ, hộp số, lốp', moto: 'Động cơ, lốp, ắc quy, phanh', ev: 'Pin · BMS · mô-tơ điện'},
      icons: {ev: 'battery'},
      items: {all: ['Nguyên vật liệu: thép, nhựa, cao su, kính', 'Linh kiện cơ khí: động cơ, hộp số, phanh', 'Lốp, ắc quy khởi động, điện tử'], moto: ['Thép, nhựa, cao su', 'Động cơ, phanh, khung', 'Săm lốp, ắc quy'],
        ev: ['Cell pin (LFP, NMC) và gói pin', 'Hệ quản lý pin (BMS)', 'Mô-tơ điện, điện tử công suất (biến tần)', 'Bộ sạc trên xe']},
      tickers: {all: ['DRC', 'CSM', 'SRC', 'PAC'], car: ['DRC', 'CSM', 'PAC'], moto: ['CSM', 'SRC', 'PAC'], ev: []},
      m: {all: {rev: 'Bán OEM cho nhà lắp ráp, phụ tùng thay thế, xuất khẩu', profit: 'Chênh giá bán với nguyên liệu; tỷ lệ nội địa hóa', cost: 'Cao su, thép, chì; linh kiện nhập', kpi: 'Giá cao su, chì · sản lượng lắp ráp · tỷ trọng OEM/thay thế', risk: 'Linh kiện giá trị cao phần lớn nhập; xe điện giảm nhu cầu linh kiện động cơ đốt trong'},
        ev: {rev: 'Bán cell, gói pin, mô-tơ cho hãng xe điện', profit: 'Công nghệ cell, quy mô sản xuất', cost: 'Lithium, nickel, cell nhập khẩu', kpi: 'Giá pin (USD/kWh) · tỷ lệ nội địa hóa pin', risk: 'Giá pin giảm nhanh; cell chủ yếu nhập khẩu'}},
      econ: {all: 'Bán linh kiện cho nhà lắp ráp (OEM) theo hợp đồng và cho thị trường thay thế. Biên phụ thuộc giá nguyên liệu (cao su, thép, chì) và tỷ lệ nội địa hóa. Các mã niêm yết ở khâu này chỉ có một phần doanh thu gắn với xe trong nước.',
        ev: 'Pin là hạng mục chi phí lớn nhất của xe điện; cell pin chủ yếu nhập khẩu, giá theo giá lithium và công nghệ (LFP, NMC). Chưa có mã niêm yết sản xuất pin, mô-tơ xe điện quy mô lớn.'}},
    {id: 'mfg', no: '02', icon: 'factory', t: 'Sản xuất & nhập khẩu', sens: 'mfg',
      sub: {all: 'Lắp ráp CKD · nhập nguyên chiếc CBU', car: 'Toyota, Ford, Hyundai, THACO, VinFast', moto: 'Honda VN, Yamaha, Piaggio, SYM', ev: 'VinFast, Wuling (TMT), BYD nhập'},
      items: {all: ['CKD: lắp ráp trong nước từ bộ linh kiện', 'CBU: nhập nguyên chiếc (ASEAN, Trung Quốc…)', 'Hãng: Toyota, Honda, Ford, Hyundai, THACO, VinFast'], moto: ['Phần lớn sản xuất trong nước', 'CBU chủ yếu xe phân khối lớn', 'Hãng: Honda VN, Yamaha, Piaggio, Suzuki, SYM; xe máy điện VinFast, Yadea'],
        ev: ['CKD: VinFast, Wuling (TMT lắp ráp)', 'CBU: BYD và hãng nhập khác', 'Thuế TTĐB xe điện thấp hơn xe xăng']},
      tickers: {all: ['TMT', 'VEA'], car: ['TMT', 'VEA'], moto: ['VEA'], ev: ['TMT']},
      m: {all: {rev: 'Số xe × giá bán buôn', profit: 'Công suất sử dụng (hấp thụ định phí), cơ cấu dòng xe', cost: 'Bộ linh kiện CKD theo USD, khấu hao, nhân công; thuế với xe CBU', kpi: 'Sản lượng · công suất sử dụng · tồn kho thành phẩm · CAPEX', risk: 'Xe CBU giá thấp, tỷ giá, thay đổi thuế TTĐB, lệ phí trước bạ'},
        moto: {rev: 'Số xe × giá bán buôn cho HEAD', profit: 'Quy mô sản xuất, thị phần', risk: 'Hạn chế xe máy xăng ở nội đô; xe máy điện giá rẻ'},
        ev: {profit: 'Quy mô sản xuất, giá pin', cost: 'Pin là hạng mục lớn nhất; khấu hao nhà máy', kpi: 'Doanh số VinFast · xe điện CBU nhập · giá bán', risk: 'Chiến tranh giá xe điện; ưu đãi lệ phí trước bạ hết sau 2030'}},
      econ: {all: 'Doanh thu = số xe × giá bán buôn. Chi phí cố định (khấu hao, nhân công) dàn trên số xe nên biên nhạy với công suất sử dụng; giá linh kiện nhập theo tỷ giá. Xe CBU chịu thuế nhập khẩu (0% với xe ASEAN đủ xuất xứ) và thuế TTĐB.',
        moto: 'Thị trường xe máy xăng đã bão hòa, Honda VN chiếm phần lớn doanh số VAMM. Lợi nhuận đến từ quy mô sản xuất lớn và mạng HEAD rộng.',
        ev: 'Xe điện được miễn lệ phí trước bạ lần đầu đến hết 2030 (NĐ 51/2025) và chịu thuế TTĐB thấp hơn xe xăng; cạnh tranh chủ yếu bằng giá và hạ tầng sạc.'}},
    {id: 'dist', no: '03', icon: 'truck', t: 'Phân phối', sens: 'dealer',
      sub: {all: 'Giá bán buôn, chiết khấu, phân bổ', moto: 'Hãng phân bổ xe cho HEAD', ev: 'Hãng tự phân phối, đại lý ủy quyền'},
      items: {all: ['Hãng hoặc nhà phân phối phân bổ xe về đại lý', 'Quyết giá bán buôn, chiết khấu, chỉ tiêu', 'Hỗ trợ bán hàng, khuyến mãi theo tháng'], moto: ['Hãng phân bổ xe cho HEAD', 'Giá bán buôn, chỉ tiêu, thưởng'], ev: ['VinFast bán qua đại lý từ 2023', 'TMT tự bán xe Wuling', 'Giá bán buôn, hỗ trợ bán hàng']},
      tickers: {all: ['TMT'], car: ['TMT'], moto: [], ev: ['TMT']},
      m: {all: {rev: 'Giá bán buôn cho đại lý', profit: 'Chính sách giá, chiết khấu, chỉ tiêu phân bổ', cost: 'Hỗ trợ bán hàng, khuyến mãi, vận chuyển', kpi: 'Giá bán buôn · chiết khấu theo tháng · chỉ tiêu', risk: 'Hãng giảm giá đồng loạt; đổi nhà phân phối'}},
      econ: {all: 'Hãng hoặc nhà phân phối quyết giá bán buôn, chỉ tiêu, phân bổ xe, chiết khấu thương mại và hỗ trợ bán hàng: đây là nơi chính sách giá truyền xuống biên đại lý. Phần lớn do hãng hoặc nhà phân phối chưa niêm yết đảm nhận.'}},
    {id: 'dealer', no: '04', icon: 'store', t: 'Đại lý', sens: 'dealer',
      sub: {all: 'Showroom 3S/4S, HEAD', car: 'Showroom, đại lý ủy quyền 3S/4S', moto: 'HEAD, đại lý 3S (tư nhân)', ev: 'Đại lý VinFast, BYD…'},
      items: {all: ['Showroom, đại lý ủy quyền 3S/4S', 'Bán cho cá nhân và doanh nghiệp', 'Xưởng dịch vụ, phụ tùng'], moto: ['HEAD Honda, đại lý 3S', 'Phần lớn tư nhân'], ev: ['Đại lý VinFast, BYD…', 'Bán xe, lắp sạc tại nhà, dịch vụ']},
      tickers: {all: ['HAX', 'SVC', 'CTF'], car: ['HAX', 'SVC', 'CTF'], moto: [], ev: ['HAX']},
      m: {all: {rev: 'Bán xe mới, dịch vụ, phụ tùng; thưởng từ hãng', profit: 'Lãi gộp/xe, thưởng doanh số, tỷ trọng dịch vụ', cost: 'Giá nhập xe, lãi vay tài trợ tồn kho, mặt bằng', kpi: 'Số xe · biên gộp · ngày tồn kho · vay ngắn hạn', risk: 'Lãi suất, giảm giá cạnh tranh, phụ thuộc một hãng'},
        ev: {rev: 'Bán xe, lắp sạc tại nhà, dịch vụ', risk: 'Chiến tranh giá xe điện; phụ thuộc một hãng'}},
      econ: {all: 'Mua xe từ hãng, bán lẻ: lãi gộp trên xe mới mỏng, cộng thưởng doanh số (ghi ở thu nhập khác), dịch vụ và phụ tùng; tồn kho xe tài trợ bằng vay ngắn hạn nên chi phí lãi vay chạy theo số ngày tồn kho.',
        moto: 'Đại lý xe máy (HEAD, 3S) phần lớn là doanh nghiệp tư nhân: bán xe, phụ tùng và dịch vụ theo chỉ tiêu của hãng.'}},
    {id: 'buyer', no: '05', icon: 'person', t: 'Người mua cuối', sens: null,
      sub: {all: 'Tiêu dùng · đầu tư phương tiện', moto: 'Đi lại hằng ngày, giao hàng', ev: 'Cá nhân · đội taxi điện'},
      items: {all: ['Tiêu dùng: cá nhân, hộ gia đình', 'Đầu tư phương tiện: vận tải, sản xuất kinh doanh'], moto: ['Đi lại hằng ngày', 'Giao hàng, xe công nghệ'], ev: ['Cá nhân', 'Đội taxi, xe dịch vụ điện']},
      tickers: {all: []},
      labels: {rev: 'Nhu cầu đến từ', profit: 'Khả năng chi trả', cost: 'Chi phí sở hữu xe'},
      m: {all: {rev: 'Thu nhập, nhu cầu đi lại; đầu tư phương tiện của doanh nghiệp vận tải', profit: 'Lãi vay mua xe, tỷ lệ trả trước', cost: 'Giá lăn bánh: thuế TTĐB, lệ phí trước bạ, VAT; nhiên liệu', kpi: 'Doanh số VAMA, VAMM, VinFast · tín dụng', risk: 'Nhu cầu dồn vào kỳ ưu đãi rồi hụt; tín dụng thắt chặt'},
        moto: {rev: 'Thu nhập nhóm trung bình, nhu cầu đi lại, giao hàng', kpi: 'Doanh số VAMM · lương tối thiểu vùng', risk: 'Hạn chế xe máy xăng ở nội đô'},
        ev: {rev: 'Chi phí sử dụng thấp hơn xe xăng; miễn lệ phí trước bạ đến 2030', cost: 'Điện sạc, hạ tầng sạc', kpi: 'Doanh số xe điện · số cổng sạc', risk: 'Hạ tầng sạc ngoài đô thị chậm'}},
      econ: {all: 'Tiêu dùng phụ thuộc thu nhập, lãi vay mua xe, lệ phí trước bạ. Đầu tư phương tiện (xe tải, xe khách, đội xe dịch vụ) phụ thuộc cước vận tải, xây dựng, logistics và tín dụng doanh nghiệp.'}}
  ],
  // Mũi tên giữa 5 công đoạn: chain = hàng hóa (trái → phải); cash = tiền (phải → trái), nhãn theo thứ tự công đoạn i → i+1.
  edges: {
    chain: {all: ['linh kiện', 'xe xuất xưởng', 'phân bổ xe', 'giao xe'], moto: ['động cơ, lốp', 'xe máy', 'phân bổ cho HEAD', 'giao xe'], ev: ['pin, mô-tơ', 'xe điện', 'phân bổ xe', 'giao xe, lắp sạc']},
    cash: {all: ['tiền linh kiện (USD)', 'tiền xe', 'giá buôn − chiết khấu', 'giá lăn bánh'], ev: ['tiền pin, mô-tơ', 'tiền xe', 'giá buôn', 'giá lăn bánh']}
  },
  // Hậu mãi: vòng 3 nút (xe lưu hành → bảo dưỡng, sửa chữa → phụ tùng), doanh thu lặp lại suốt vòng đời xe.
  after: {t: 'Hậu mãi', sens: 'after',
    nodes: {all: [['Xe lưu hành', 'tập khách đã mua'], ['Bảo dưỡng, sửa chữa', 'xưởng dịch vụ đại lý'], ['Phụ tùng', 'lốp, ắc quy, chính hãng']],
      moto: [['Xe lưu hành', 'tập khách đã mua'], ['Bảo dưỡng, sửa chữa', 'HEAD, tiệm sửa'], ['Phụ tùng', 'săm lốp, ắc quy']],
      ev: [['Xe điện lưu hành', 'tập khách đã mua'], ['Bảo dưỡng ít hạng mục', 'không thay dầu, lọc'], ['Phụ tùng', 'lốp, phanh, pin']]},
    money: ['phí dịch vụ', 'tiền phụ tùng'],
    tickers: {all: ['HAX', 'SVC', 'CTF', 'DRC', 'CSM', 'SRC', 'PAC'], car: ['HAX', 'SVC', 'CTF', 'DRC', 'CSM', 'PAC'], moto: ['CSM', 'SRC', 'PAC'], ev: ['HAX']},
    items: {all: ['Bảo dưỡng định kỳ', 'Sửa chữa, đồng sơn', 'Phụ tùng thay thế', 'Phụ kiện'], ev: ['Bảo dưỡng ít hạng mục hơn xe xăng', 'Lốp, phanh, đồng sơn', 'Bảo hành pin']},
    m: {rev: 'Xe phục vụ × tần suất × chi tiêu mỗi lượt × tỷ lệ quay lại', kpi: 'Lượt vào xưởng · chi tiêu/lượt · tỷ lệ giữ chân · lãi gộp dịch vụ', risk: 'Xe điện ít hạng mục bảo dưỡng; garage ngoài hãng sau bảo hành'},
    econ: {all: 'Doanh thu phát sinh suốt vòng đời xe, không chỉ lúc bán xe mới. Đại lý vận hành xưởng dịch vụ; nhà sản xuất lốp, ắc quy bán phụ tùng thay thế. Biên gộp dịch vụ cao hơn bán xe mới.',
      ev: 'Xe điện không thay dầu, lọc, côn nên ít hạng mục bảo dưỡng hơn xe xăng; lốp, phanh, đồng sơn và bảo hành pin vẫn đưa xe quay lại xưởng.'}},
  // Hệ sinh thái hỗ trợ: chỉ icon + nhãn; không phải công đoạn trong chuỗi.
  eco: [
    {id: 'bank', icon: 'bank', t: 'Tín dụng', tip: 'Cho vay mua xe; cho đại lý vay tài trợ tồn kho'},
    {id: 'ins', icon: 'shield', t: 'Bảo hiểm', tip: 'Bảo hiểm vật chất, TNDS bắt buộc'},
    {id: 'fuel', icon: 'fuel', t: 'Nhiên liệu', tip: 'Giá xăng quyết định chi phí sử dụng xe xăng, hybrid'},
    {id: 'charge', icon: 'plug', t: 'Hạ tầng sạc', tip: 'Mạng trạm sạc quyết định độ tiện dụng của xe điện', seg: ['ev']}
  ],
  // Ma trận độ nhạy: cột = mô hình kinh doanh; stages = công đoạn được tô màu trên chuỗi khi chọn biến số.
  sens: {
    cols: [
      {k: 'parts', t: 'Linh kiện', tickers: ['DRC', 'CSM', 'SRC', 'PAC']},
      {k: 'mfg', t: 'Lắp ráp', tickers: ['TMT']},
      {k: 'dealer', t: 'Đại lý', tickers: ['HAX', 'SVC', 'CTF']},
      {k: 'after', t: 'Hậu mãi', tickers: ['HAX', 'SVC', 'CTF']},
      {k: 'own', t: 'Sở hữu vốn', tickers: ['VEA']}
    ],
    levels: {pos: ['Có lợi', '▲'], neg: ['Bất lợi', '▼'], mix: ['Hai chiều', '◆'], low: ['Ít tác động', '–']},
    vars: [
      {k: 'fx', t: 'USD/VND tăng', eco: [],
        cells: {parts: ['mix', 'Linh kiện nhập đắt hơn; lốp xuất khẩu có lợi'], mfg: ['neg', 'Bộ linh kiện CKD, xe CBU tính bằng USD'], dealer: ['neg', 'Giá xe nhập tăng, khó chuyển hết vào giá bán'], after: ['mix', 'Phụ tùng nhập đắt hơn, có thể chuyển vào giá'], own: ['neg', 'Biên liên doanh co lại khi linh kiện nhập đắt']},
        chain: ['USD/VND tăng', 'Giá linh kiện CKD, xe CBU tăng', 'Hãng khó tăng giá bán ngay', 'Biên gộp lắp ráp, liên doanh co lại']},
      {k: 'rate', t: 'Lãi suất tăng', eco: ['bank'],
        cells: {parts: ['low', 'Tác động gián tiếp qua sản lượng'], mfg: ['neg', 'Nhu cầu giảm, chi phí vốn tồn kho tăng'], dealer: ['neg', 'Áp lực kép: ít người vay mua xe, lãi vay tồn kho tăng'], after: ['low', 'Ít phụ thuộc vay'], own: ['mix', 'Thu lãi tiền gửi tăng; doanh số liên doanh giảm']},
        chain: ['Lãi suất tăng', 'Người mua trả góp giảm', 'Chi phí tài trợ tồn kho tăng', 'Doanh số và lợi nhuận đại lý giảm']},
      {k: 'demand', t: 'Nhu cầu xe tăng', eco: ['bank'],
        cells: {parts: ['pos', 'Sản lượng OEM tăng'], mfg: ['pos', 'Công suất sử dụng tăng, định phí dàn trên nhiều xe'], dealer: ['pos', 'Số xe bán tăng, ít phải giảm giá'], after: ['pos', 'Xe lưu hành tăng, tác động có độ trễ'], own: ['pos', 'Lãi liên doanh tăng, cổ tức tăng theo độ trễ']},
        chain: ['Nhu cầu xe tăng', 'Số xe bán tăng', 'Định phí dàn trên nhiều xe', 'Lợi nhuận tăng nhanh hơn doanh thu']},
      {k: 'raw', t: 'Giá nguyên liệu tăng', eco: [],
        cells: {parts: ['neg', 'Cao su, thép, chì tăng nhanh hơn giá bán'], mfg: ['neg', 'Giá linh kiện đầu vào tăng'], dealer: ['low', 'Tác động gián tiếp qua giá xe'], after: ['mix', 'Giá lốp, ắc quy thay thế tăng; biên nhà sản xuất co'], own: ['neg', 'Biên liên doanh co lại']},
        chain: ['Cao su, thép, chì tăng', 'Giá linh kiện tăng', 'Giá bán chậm điều chỉnh', 'Biên nhà sản xuất linh kiện, lắp ráp co lại']},
      {k: 'price', t: 'Cạnh tranh giá', eco: [],
        cells: {parts: ['mix', 'Hãng ép giá linh kiện; sản lượng có thể tăng'], mfg: ['neg', 'Xe CBU giá thấp lấy thị phần xe lắp ráp'], dealer: ['neg', 'Biên gộp co, giảm giá trị tồn kho xe cũ'], after: ['low', 'Ít liên quan giá xe mới'], own: ['neg', 'Thị phần Toyota, Ford, Honda chịu áp lực']},
        chain: ['Hãng giảm giá, xe nhập giá thấp', 'Giá bán xe giảm', 'Xe đã nhập theo giá cũ', 'Biên gộp đại lý, lắp ráp co lại']},
      {k: 'ev', t: 'Tỷ trọng xe điện tăng', eco: ['charge', 'fuel'],
        cells: {parts: ['mix', 'Pin, mô-tơ tăng; linh kiện động cơ đốt trong giảm'], mfg: ['mix', 'Có lợi với hãng có xe điện, bất lợi với CKD xe xăng'], dealer: ['mix', 'Tùy hãng phân phối: đại lý VinFast có lợi'], after: ['neg', 'Ít hạng mục bảo dưỡng hơn xe xăng'], own: ['neg', 'Liên doanh chủ yếu xe xăng, hybrid']},
        chain: ['Tỷ trọng xe điện tăng', 'Cơ cấu linh kiện và thị phần hãng đổi', 'Hậu mãi ít hạng mục hơn', 'Lợi nhuận dịch chuyển về hãng có xe điện']}
    ]
  }
};
