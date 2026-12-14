/* Ô tô – Xe máy · dữ liệu sơ đồ "Chuỗi giá trị ngành ô tô – xe máy Việt Nam" (oto-01). 02/12/2026, người dùng yêu cầu:
   bỏ bảng chữ 5 hàng (nguồn doanh thu, biến số lợi nhuận, chi phí, KPI, rủi ro) và chế độ Biến số lợi nhuận; thay bằng sơ đồ 3 tầng
   (chuỗi 5 công đoạn · dải hậu mãi và vòng đời phương tiện · sở hữu vốn VEA + hệ sinh thái). Phần vẽ: app/auto-chain.js.
   Quy ước: trường đổi theo phân khúc là object khóa {all, car, moto, ev}; thiếu khóa thì lấy 'all'. Mảng seg = phân khúc hiển thị nút.
   Nội dung chỉ lấy lại từ bản sơ đồ trước (30/11/2026) và ô vai trò mã niêm yết; không thêm số. Cơ chế doanh thu, chi phí giữ ở tooltip (tip).
   Số liệu (tỷ lệ sở hữu, lãi liên doanh, cổ tức) không viết ở đây: app/auto-chain.js đọc từ data/auto-model.js. */
window.AUTO_CHAIN_SPEC = {
  segments: [['all', 'Toàn ngành'], ['car', 'Ô tô'], ['moto', 'Xe máy'], ['ev', 'Xe điện']],
  modes: [['chain', 'Chuỗi giá trị'], ['cash', 'Dòng tiền'], ['own', 'Sở hữu vốn']],
  // Vai trò mã niêm yết (tooltip). rep = trong khâu linh kiện chủ yếu bán thị trường thay thế (chip viền nét đứt).
  tickers: {
    TMT: 'TMT · lắp ráp và tự phân phối xe tải nhẹ, xe điện cỡ nhỏ (Wuling)',
    VEA: 'VEA · sở hữu vốn Honda VN 30%, Toyota VN 20%, Ford VN 25%; mảng trực tiếp: động cơ, máy nông nghiệp, cơ khí',
    HAX: 'HAX · đại lý Mercedes-Benz, MG; hợp nhất đại lý VinFast (Tương Lai Việt) từ 3/2026',
    SVC: 'SVC · đại lý đa hãng ô tô: bán xe, dịch vụ, phụ tùng',
    CTF: 'CTF · đại lý ô tô (City Auto): bán xe, dịch vụ, phụ tùng',
    DRC: 'DRC · lốp ô tô tải, xe khách (OEM, thay thế, xuất khẩu); chỉ một phần doanh thu gắn với xe trong nước · chưa có số tài chính trong rổ theo dõi (rổ gồm HAX, SVC, CTF, TMT, VEA)',
    CSM: 'CSM · săm lốp ô tô, xe máy (OEM, thay thế, xuất khẩu); chỉ một phần doanh thu gắn với xe trong nước · chưa có số tài chính trong rổ theo dõi (rổ gồm HAX, SVC, CTF, TMT, VEA)',
    SRC: 'SRC · săm lốp xe máy, xe đạp, chủ yếu thị trường thay thế · chưa có số tài chính trong rổ theo dõi (rổ gồm HAX, SVC, CTF, TMT, VEA)',
    PAC: 'PAC · ắc quy khởi động ô tô, xe máy (OEM, thay thế) và ắc quy công nghiệp · chưa có số tài chính trong rổ theo dõi (rổ gồm HAX, SVC, CTF, TMT, VEA)'
  },
  rep: ['SRC'],
  heads: [['parts', '01', 'parts', 'Linh kiện'], ['mfg', '02', 'factory', 'Sản xuất & nhập khẩu'], ['dist', '03', 'truck', 'Phân phối'], ['dealer', '04', 'store', 'Đại lý'], ['buyer', '05', 'person', 'Người mua cuối']],
  headIcons: {ev: {parts: 'battery'}},
  /* Tầng 1. Dòng "Bán trực tiếp của hãng" đứng đầu cột đại lý để đường vòng rãnh trên không cắt mũi tên phân phối → đại lý.
     Nhóm (g) có nhiều dòng (rows: [id, tên, phụ đề, mã]); nút đơn (n) có kicker, tên, phụ đề, nhãn hãng (tags), mã. */
  nodes: [
    {id: 'parts', col: 1, g: true,
      tip: {all: 'Doanh thu: bán OEM cho nhà lắp ráp, phụ tùng thay thế, xuất khẩu\nChi phí chính: cao su, thép, chì; linh kiện nhập', ev: 'Doanh thu: bán cell, gói pin, mô-tơ cho hãng xe điện\nChi phí chính: lithium, nickel, cell nhập khẩu'},
      rows: {
        all: [['p-mat', 'Thép, nhôm, nhựa', 'nguyên vật liệu'], ['p-tire', 'Lốp xe, cao su', '', ['DRC', 'CSM', 'SRC']], ['p-bat', 'Ắc quy', '', ['PAC']], ['p-eng', 'Động cơ, hộp số'], ['p-elec', 'Linh kiện điện tử'], ['p-ev', 'Pin, truyền động điện', 'xe điện']],
        car: [['p-mat', 'Thép tấm, nhôm, nhựa, kính', 'nguyên vật liệu'], ['p-tire', 'Lốp ô tô', '', ['DRC', 'CSM']], ['p-bat', 'Ắc quy', '', ['PAC']], ['p-eng', 'Động cơ, hộp số'], ['p-elec', 'Linh kiện điện tử']],
        moto: [['p-mat', 'Thép, nhựa, cao su', 'nguyên vật liệu'], ['p-tire', 'Săm lốp xe máy', '', ['CSM', 'SRC']], ['p-bat', 'Ắc quy', '', ['PAC']], ['p-eng', 'Động cơ, phanh, khung']],
        ev: [['p-cell', 'Cell pin, bộ pin', 'LFP, NMC · chủ yếu nhập khẩu'], ['p-motor', 'Động cơ điện', 'mô-tơ, biến tần'], ['p-bms', 'Hệ thống điều khiển', 'quản lý pin (BMS), bộ sạc trên xe']]}},
    {id: 'ckd', col: 2, kick: 'Tuyến sản xuất nội địa', t: 'Lắp ráp CKD, sản xuất trong nước',
      s: {all: 'linh kiện → lắp ráp → xe thành phẩm', moto: 'phần lớn xe máy sản xuất trong nước', ev: 'ô tô điện, xe máy điện lắp ráp trong nước'},
      tags: {all: ['Toyota', 'Honda', 'Ford', 'Hyundai', 'THACO', 'VinFast'], car: ['Toyota', 'Ford', 'Hyundai', 'THACO', 'VinFast'], moto: ['Honda VN', 'Yamaha', 'Piaggio', 'Suzuki', 'SYM'], ev: ['VinFast', 'Wuling (TMT)', 'Yadea']},
      tk: {all: ['TMT'], car: ['TMT'], moto: [], ev: ['TMT']},
      tip: {all: 'Doanh thu: số xe × giá bán buôn\nChi phí chính: bộ linh kiện CKD theo USD, khấu hao, nhân công', ev: 'Doanh thu: số xe × giá bán buôn\nChi phí chính: pin là hạng mục lớn nhất; khấu hao nhà máy'}},
    {id: 'cbu', col: 2, kick: 'Tuyến nhập khẩu', t: 'Nhập khẩu xe nguyên chiếc CBU',
      s: {all: 'từ nhà sản xuất nước ngoài: ASEAN, Trung Quốc…', moto: 'chủ yếu xe phân khối lớn', ev: 'từ nhà sản xuất nước ngoài'},
      tags: {ev: ['BYD']},
      tip: {all: 'Doanh thu: số xe nhập × giá bán buôn\nChi phí chính: giá xe nhập, thuế nhập khẩu (0% với xe ASEAN đủ xuất xứ), thuế TTĐB'}},
    {id: 'dist', col: 3, g: true,
      tip: {all: 'Doanh thu: giá bán buôn cho đại lý\nChi phí chính: hỗ trợ bán hàng, khuyến mãi, vận chuyển'},
      rows: {
        all: [['d-oem', 'Nhà phân phối chính hãng', 'hãng hoặc công ty phân phối của hãng', ['TMT']], ['d-imp', 'Nhà nhập khẩu và phân phối', 'xe nhập nguyên chiếc'], ['d-whs', 'Bán buôn phương tiện', 'giá buôn, chiết khấu, phân bổ chỉ tiêu']],
        moto: [['d-oem', 'Hãng phân bổ xe cho HEAD', 'giá buôn, chỉ tiêu, thưởng'], ['d-imp', 'Nhà nhập khẩu xe phân khối lớn']],
        ev: [['d-oem', 'Hãng tự phân phối', 'VinFast; TMT tự bán xe Wuling', ['TMT']], ['d-imp', 'Nhà nhập khẩu và phân phối', 'BYD và hãng nhập khác'], ['d-whs', 'Bán buôn phương tiện', 'giá buôn, hỗ trợ bán hàng']]}},
    {id: 'dealer', col: 4, g: true,
      tip: {all: 'Doanh thu: bán xe mới, dịch vụ, phụ tùng; thưởng từ hãng\nChi phí chính: giá nhập xe, lãi vay tài trợ tồn kho, mặt bằng'},
      rows: {
        all: [['r-direct', 'Bán trực tiếp của hãng', 'showroom của hãng'], ['r-car', 'Showroom, đại lý 3S/4S ô tô', '', ['HAX', 'SVC', 'CTF']], ['r-head', 'HEAD, đại lý xe máy', 'phần lớn tư nhân']],
        car: [['r-direct', 'Bán trực tiếp của hãng', 'showroom của hãng'], ['r-car', 'Showroom, đại lý ủy quyền 3S/4S', 'bán xe, dịch vụ, phụ tùng', ['HAX', 'SVC', 'CTF']]],
        moto: [['r-head', 'HEAD, đại lý 3S', 'phần lớn tư nhân'], ['r-retail', 'Cửa hàng bán lẻ xe máy', 'đa hãng, tư nhân']],
        ev: [['r-direct', 'Bán trực tiếp của hãng', 'showroom của hãng'], ['r-ev', 'Đại lý xe điện', 'VinFast, BYD… · bán xe, lắp sạc tại nhà', ['HAX']]]}},
    {id: 'buyer', col: 5, g: true,
      tip: {all: 'Nhu cầu: thu nhập, lãi vay mua xe, tỷ lệ trả trước\nChi phí sở hữu: giá lăn bánh (thuế TTĐB, lệ phí trước bạ, VAT), nhiên liệu', ev: 'Nhu cầu: chi phí sử dụng thấp hơn xe xăng; miễn lệ phí trước bạ lần đầu đến hết 2030\nChi phí sở hữu: điện sạc, hạ tầng sạc'},
      rows: {
        all: [['b-ind', 'Khách hàng cá nhân', 'tiêu dùng, hộ gia đình'], ['b-biz', 'Doanh nghiệp và vận tải', 'đội xe, logistics, sản xuất kinh doanh']],
        moto: [['b-ind', 'Khách hàng cá nhân', 'đi lại hằng ngày'], ['b-biz', 'Giao hàng, xe công nghệ', 'đội xe dịch vụ']],
        ev: [['b-ind', 'Khách hàng cá nhân', 'tiêu dùng, hộ gia đình'], ['b-biz', 'Doanh nghiệp và vận tải', 'đội taxi, xe dịch vụ điện']]},
      cash: 'giá lăn bánh gồm thuế TTĐB, VAT, lệ phí trước bạ'}
  ],
  /* Tầng 2: hậu mãi và vòng đời phương tiện (cột lưới như tầng 1; span = số cột chiếm). */
  after: [
    {id: 'a-cons', col: 1, t: {all: 'Lốp xe, ắc quy, vật tư tiêu hao', ev: 'Lốp, phanh, vật tư tiêu hao'}, s: {all: 'thị trường thay thế'},
      tk: {all: ['DRC', 'CSM', 'SRC', 'PAC'], car: ['DRC', 'CSM', 'PAC'], moto: ['CSM', 'SRC', 'PAC'], ev: []}},
    {id: 'a-parts', col: 2, span: 2, t: {all: 'Phụ tùng thay thế', ev: 'Phụ tùng, pin thay thế'}, s: {all: 'chính hãng qua hãng, nhà phân phối; phụ tùng ngoài hãng'}},
    {id: 'a-svc', col: 4, t: {all: 'Bảo dưỡng, sửa chữa', ev: 'Bảo dưỡng, bảo hành pin'}, s: {all: 'xưởng dịch vụ đại lý, garage', moto: 'HEAD, tiệm sửa xe', ev: 'ít hạng mục: không thay dầu, lọc'},
      tk: {all: ['HAX', 'SVC', 'CTF'], car: ['HAX', 'SVC', 'CTF'], moto: [], ev: ['HAX']},
      tip: {all: 'Doanh thu: xe phục vụ × tần suất × chi tiêu mỗi lượt\nBiên gộp dịch vụ cao hơn bán xe mới'}},
    {id: 'a-park', col: 5, t: {all: 'Xe đang lưu hành', ev: 'Xe điện đang lưu hành'}, s: {all: 'tạo nhu cầu bảo dưỡng, thay thế suốt vòng đời xe'}}
  ],
  /* Đường nối. k: h = ngang · top = vòng qua rãnh trên (bỏ qua cột phân phối) · v = dọc xuống tầng hậu mãi.
     t: new = bán xe mới · after = hậu mãi · link = nối hai tầng. l = nhãn {chain, cash}; cash rỗng = không có dòng tiền riêng trên đường này. */
  edges: [
    {a: 'parts', b: 'ckd', t: 'new', k: 'h', l: {chain: {all: 'OEM', ev: 'pin, mô-tơ'}, cash: 'tiền linh kiện'}},
    {a: 'ckd', b: 'd-oem', t: 'new', k: 'h', l: {chain: 'xe thành phẩm', cash: 'tiền xe'}},
    {a: 'cbu', b: 'd-imp', t: 'new', k: 'h', l: {chain: 'xe nhập', cash: 'tiền xe'}},
    {a: 'ckd', b: 'r-direct', t: 'new', k: 'top', dash: true, seg: ['all', 'car', 'ev'], l: {chain: 'bán trực tiếp, không qua nhà phân phối', cash: 'tiền xe'}},
    {a: 'dist', b: 'dealer', t: 'new', k: 'h', l: {chain: {all: 'phân bổ xe', moto: 'phân bổ cho HEAD'}, cash: 'giá buôn − chiết khấu'}},
    {a: 'dealer', b: 'buyer', t: 'new', k: 'h', l: {chain: 'giao xe', cash: 'giá lăn bánh'}},
    {a: 'parts', b: 'a-cons', t: 'link', k: 'v', l: {chain: 'bán thị trường thay thế', cash: ''}},
    {a: 'dealer', b: 'a-svc', t: 'link', k: 'v', l: {chain: 'xưởng dịch vụ của đại lý', cash: ''}},
    {a: 'buyer', b: 'a-park', t: 'link', k: 'v', l: {chain: 'xe bán ra bổ sung số lưu hành', cash: ''}},
    {a: 'a-cons', b: 'a-parts', t: 'after', k: 'h', l: {chain: {all: 'lốp, ắc quy', ev: 'lốp, phanh'}, cash: 'tiền hàng'}},
    {a: 'a-parts', b: 'a-svc', t: 'after', k: 'h', l: {chain: 'phụ tùng', cash: 'tiền phụ tùng'}},
    {a: 'a-svc', b: 'a-park', t: 'after', k: 'h', l: {chain: 'dịch vụ', cash: 'phí dịch vụ, phụ tùng'}}
  ],
  /* Tầng 3: hệ sinh thái hỗ trợ (icon nhỏ + nhóm + công đoạn liên quan). seg = phân khúc liên quan; hit = nút sáng khi rê chuột. */
  eco: [
    {id: 'bank', icon: 'bank', t: 'Tín dụng', s: 'Tài trợ mua xe, vốn tồn kho đại lý', cash: 'Người mua trả lãi vay mua xe; đại lý trả lãi vay tồn kho', hit: ['dealer', 'buyer']},
    {id: 'ins', icon: 'shield', t: 'Bảo hiểm', s: 'Mua và sử dụng phương tiện', cash: 'Chủ xe trả phí bảo hiểm vật chất, TNDS bắt buộc', hit: ['buyer', 'a-park']},
    {id: 'fuel', icon: 'fuel', t: 'Nhiên liệu', s: 'Vận hành xe động cơ đốt trong', cash: 'Chủ xe trả tiền xăng, dầu', hit: ['a-park'], seg: ['all', 'car', 'moto']},
    {id: 'charge', icon: 'plug', t: 'Hạ tầng sạc', s: 'Vận hành xe điện', cash: 'Chủ xe trả phí sạc', hit: ['a-park', 'buyer'], seg: ['all', 'ev']}
  ],
  /* Chế độ Sở hữu vốn: nhãn quan hệ sở hữu đã xác nhận, gắn vào nút trên chuỗi (liên doanh VEA đọc từ data/auto-model.js). */
  ownTags: [{at: 'r-car', seg: ['all', 'car'], t: 'HAX hợp nhất Tương Lai Việt (đại lý VinFast) từ 3/2026'}, {at: 'r-ev', seg: ['ev'], t: 'HAX hợp nhất Tương Lai Việt (đại lý VinFast) từ 3/2026'}]
};
