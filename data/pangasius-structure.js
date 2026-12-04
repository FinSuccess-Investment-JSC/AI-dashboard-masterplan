/* Cá tra · Tổng quan ngành · mục 0.2 (cơ cấu thị trường xuất khẩu) và 0.3 (cơ cấu giá thành nuôi). Nhập tay từ VASEP / Funan (04/12/2026).
   Dữ liệu tách khỏi component (app/pang-structure.js): cập nhật bằng cách thêm kỳ mới vào exports.periods hoặc sửa cost.
   Mỗi bộ có: period, publication_date, source_url (+ sources), unit, scope, data_status, calculation_note. Số thiếu = null, hiển thị "—".
   Tần suất cập nhật: exports hàng tháng (VASEP, Hải quan); prices hàng tuần (VASEP); cost khi có khảo sát hoặc báo cáo ngành mới. */
window.PANG_STRUCTURE = {
  updated: '2026-12-04',
  colors: {CN: '#1D2678', US: '#5b8def', BR: '#27af95', UK: '#c29100', MX: '#861C52', JP: '#e08a2e', NL: '#9aa5d8', IN: '#59C5C8', OTH: '#b5bcc9'},
  exports: {
    default: '2026-10',
    periods: [
      {
        key: '2026-10', label: '10T/2026', period: '2026-01 → 2026-10 (lũy kế 10 tháng)', publication_date: '2026-12-03',
        source_url: 'https://vasep.com.vn/san-pham-xuat-khau/ca-tra/xuat-nhap-khau/xuat-khau-ca-tra-sang-brazil-giu-da-tang-thang-10-dat-muc-cao-nhat-tu-dau-nam-38909.html',
        sources: [
          {name: 'VASEP, 23/11/2026', url: 'https://vasep.com.vn/amp/xuat-khau-ca-tra-tien-sat-moc-2-ty-usd-du-trung-quoc-va-my-giam-trong-thang-10-38864.html'},
          {name: 'VASEP, 03/12/2026', url: 'https://vasep.com.vn/san-pham-xuat-khau/ca-tra/xuat-nhap-khau/xuat-khau-ca-tra-sang-brazil-giu-da-tang-thang-10-dat-muc-cao-nhat-tu-dau-nam-38909.html'}],
        unit: 'triệu USD', scope: 'Kim ngạch xuất khẩu cá tra toàn ngành, lũy kế từ đầu năm', data_status: 'Số công bố của VASEP (theo Hải quan), chưa kiểm toán',
        calculation_note: 'Khác = tổng trừ Trung Quốc, Hồng Kông, Mỹ, Brazil. Hồng Kông không có YoY công bố. Nhóm Trung Quốc – Hồng Kông cộng hai thị trường (571), tăng trưởng 21% theo công bố.',
        total: 1964, total_yoy: 10,
        items: [
          {key: 'CN', label: 'Trung Quốc – Hồng Kông', value: 571, yoy: 21, children: [{label: 'Trung Quốc', value: 545, yoy: 23}, {label: 'Hồng Kông', value: 26, yoy: null}]},
          {key: 'US', label: 'Mỹ', value: 249, yoy: -13},
          {key: 'BR', label: 'Brazil', value: 167, yoy: 19},
          {key: 'OTH', label: 'Khác', value: 977, yoy: null}
        ],
        insight: 'Trung Quốc – Hồng Kông chiếm 29,1% kim ngạch xuất khẩu. Brazil tăng 19% YoY, trong khi Mỹ giảm 13%, cho thấy động lực tăng trưởng đang dịch chuyển giữa các thị trường.'
      },
      {
        key: '2026-09', label: '9T/2026', period: '2026-01 → 2026-09 (lũy kế 9 tháng)', publication_date: null,
        source_url: 'https://vasep.com.vn/ban-tin-bao-cao/bao-cao-xkts-viet-nam/bao-cao-xuat-khau-thuy-san-viet-nam-quy-iii-2026-27191.html',
        sources: [
          {name: 'VASEP, báo cáo quý III/2026', url: 'https://vasep.com.vn/ban-tin-bao-cao/bao-cao-xkts-viet-nam/bao-cao-xuat-khau-thuy-san-viet-nam-quy-iii-2026-27191.html'},
          {name: 'VASEP Seafood (tiếng Anh)', url: 'https://seafood.vasep.com.vn/amp/vietnam-s-pangasius-exports-look-to-the-uk-japan-and-eu-for-new-growth-momentum-38571.html'}],
        unit: 'triệu USD', scope: 'Kim ngạch xuất khẩu cá tra toàn ngành, lũy kế từ đầu năm; chi tiết theo quốc gia', data_status: 'Số công bố của VASEP; tổng 1.730 là số làm tròn theo báo cáo quý III',
        calculation_note: 'Khác = 1.730 trừ tám thị trường nêu tên (phần chênh lệch tính toán). Không chia số 9 tháng của một quốc gia cho tổng 10 tháng.',
        total: 1730, total_yoy: 10.5,
        items: [
          {key: 'CN', label: 'Trung Quốc', value: 480, yoy: 28},
          {key: 'US', label: 'Mỹ', value: 225, yoy: -13},
          {key: 'BR', label: 'Brazil', value: 144, yoy: 15},
          {key: 'UK', label: 'Anh', value: 57, yoy: 28},
          {key: 'MX', label: 'Mexico', value: 57, yoy: 5},
          {key: 'JP', label: 'Nhật Bản', value: 41, yoy: 20},
          {key: 'NL', label: 'Hà Lan', value: 36, yoy: 2},
          {key: 'IN', label: 'Ấn Độ', value: 18, yoy: 27},
          {key: 'OTH', label: 'Khác', value: 672, yoy: null}
        ]
      }
    ]
  },
  cost: {
    label: 'Cơ cấu tham chiếu, công bố tháng 5/2026',
    period: 'Cơ cấu tham chiếu (không phải số thực tế tháng 11/2026)', publication_date: '2026-05-11',
    source_url: 'https://funan.com.vn/upload/media/LocalNews/11052026/VHC_Bao%20cao%20phan%20tich%20CTCP%20V%C4%A9nh%20Ho%C3%A0n%20Final.pdf#page=6',
    source_name: 'VASEP, Funan Research, báo cáo phân tích Vĩnh Hoàn tháng 5/2026, trang 6',
    unit: '% giá thành nuôi', scope: 'Giá thành khâu nuôi cá tra thương phẩm; không phải giá vốn khâu chế biến và xuất khẩu', data_status: 'Cơ cấu tham chiếu từ báo cáo phân tích',
    calculation_note: 'Không điều chỉnh tỷ trọng theo biến động giá giống vì chưa có đủ dữ liệu các khoản mục chi phí cùng kỳ.',
    items: [
      {key: 'feed', label: 'Thức ăn', share: 84, color: '#1D2678'},
      {key: 'fry', label: 'Cá giống', share: 10, color: '#d9822b'},
      {key: 'other', label: 'Thuốc, nhân công, khấu hao và khác', share: 6, color: '#b5bcc9'}
    ],
    drivers: [
      ['Thức ăn', 'Giá khô đậu tương, cám gạo, tỷ giá USD/VND, hệ số chuyển đổi thức ăn (FCR)'],
      ['Cá giống', 'Giá con giống, tỷ lệ sống, chất lượng giống, nguồn cung'],
      ['Chi phí khác', 'Nhân công, thuốc, xử lý môi trường, khấu hao vùng nuôi']
    ],
    prices: {
      period: '21–27/11/2026', area: 'Đồng Tháp', publication_date: null, unit: 'VND/kg',
      source_url: 'https://vasep.com.vn/gia-thuy-san/gia-trong-nuoc/gia-nguyen-lieu-thuy-san-tai-dong-thap-tu-21-11-27-11-2026-27235.html',
      data_status: 'Khoảng giá tuần theo VASEP', calculation_note: 'Khoảng min–max theo kích cỡ; không phải bình quân.',
      rows: [
        {label: 'Cá tra giống', spec: '30–35 con/kg', min: 50000, max: 58000},
        {label: 'Cá tra nguyên liệu', spec: '0,7–1 kg/con', min: 35000, max: 38500}
      ]
    },
    insight: 'Thức ăn là yếu tố chi phối giá thành nuôi trong điều kiện thông thường. Tuy nhiên, tình trạng thiếu giống và tỷ lệ hao hụt cao trong năm 2026 đang làm tăng áp lực chi phí và hạn chế khả năng mở rộng nguồn cung cá nguyên liệu.'
  }
};
