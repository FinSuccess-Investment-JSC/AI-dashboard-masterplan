/* Hàng không · 1.1 "Mỗi doanh nghiệp kiếm tiền từ đâu, biến nào quyết định biên?" (03/12/2026).
   Business Model Explorer: một khung có thanh tab chọn mô hình kinh doanh, mỗi mô hình có 3 khu vực thống nhất:
   01 Động cơ doanh thu · 02 Cấu trúc chi phí · 03 Chỉ tiêu vận hành. Một component dựng chung từ window.HK_BIZ.models.
   Chỉ mô tả cơ chế kinh tế (công thức, biến, đơn vị), không số liệu giả, không nhận định. Tooltip: định nghĩa, công thức, đơn vị, vai trò.
   Màu: xanh ngọc = sản lượng, vận hành · xanh navy = doanh thu, lợi nhuận · cam đất = chi phí · xám = biến điều chỉnh, ngoại tệ, giao dịch đặc biệt.
   Chỉ tiêu có chart tương ứng trên trang thì bấm được (href #rf-q-…); chưa có chart thì không tạo liên kết. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// Thuật ngữ trong công thức: l nhãn · d định nghĩa · u đơn vị · k kiểu (v sản lượng/vận hành, r doanh thu/lợi nhuận, c chi phí, g xám)
const T = (l, d = '', u = '', k = 'v') => ({l, d, u, k});
const R = (l, d = '', u = '') => T(l, d, u, 'r');
const G = (l, d = '', u = '') => T(l, d, u, 'g');
const MAIN = t => ({...t, main: 1});

// Thuật ngữ dùng chung
const PAX = T('Lượt hành khách', 'Số lượt khách do doanh nghiệp vận chuyển trong kỳ.', 'lượt');
const RTK = T('RTK hàng hóa', 'Tấn-km hàng hóa vận chuyển: số tấn hàng nhân số km bay.', 'tấn-km');
const CY = T('Cước/tấn-km', 'Cargo yield: doanh thu hàng hóa trên mỗi tấn-km vận chuyển.', 'đồng/tấn-km');
const ANC = T('Phụ trợ/khách', 'Doanh thu dịch vụ phụ trợ trên mỗi lượt khách.', 'đồng/khách');
const RPK_NOTE = 'ASK × hệ số sử dụng ghế = RPK (khách-km).';

const COSTS_AIR = (fuelTip, fleetTip) => [
  {n: 'Nhiên liệu', v: 'Giá Jet A1 · mức tiêu hao · tỷ giá', fx: 1, d: fuelTip},
  {n: 'Đội tàu bay', v: 'Thuê tàu · khấu hao', fx: 1, d: fleetTip},
  {n: 'Bảo dưỡng', v: 'Động cơ · phụ tùng · giờ bay', d: 'Chi phí bảo dưỡng định kỳ, động cơ và phụ tùng; một phần gắn với giá bằng USD.'},
  {n: 'Nhân công', v: 'Phi công · tiếp viên · vận hành', d: 'Lương, phụ cấp phi công, tiếp viên và nhân viên vận hành.'},
  {n: 'Phí sân bay và điều hành bay', v: 'Theo chuyến · trọng tải', d: 'Phí cất hạ cánh, phục vụ hành khách tại cảng và phí điều hành bay trả theo chuyến.'}
];

const KPI = {
  ASK: ['ASK', 'Năng lực cung ứng', 'ghế-km', 'Số ghế cung ứng nhân số km bay.', 'Số ghế × km bay', 'Mẫu số của RASK và CASK; thể hiện quy mô khai thác.'],
  RPK: ['RPK', 'Sản lượng vận chuyển hành khách', 'khách-km', 'Số khách nhân số km thực bay.', 'Số khách × km thực bay = ASK × hệ số sử dụng ghế', 'Nhân với Yield cho doanh thu vé hành khách.', '#rf-q-rpk'],
  LF: ['LF', 'Hệ số sử dụng ghế', '%', 'Tỷ lệ ghế cung ứng có khách.', 'RPK ÷ ASK', 'Cho thấy mức lấp đầy năng lực; chi phí cố định chia cho nhiều khách hơn khi hệ số cao.'],
  YIELD: ['Yield', 'Doanh thu/khách-km', 'đồng/khách-km', 'Doanh thu vận chuyển hành khách trên mỗi khách-km.', 'Doanh thu vé hành khách ÷ RPK', 'Phản ánh mức giá thực thu; chịu ảnh hưởng của hạng ghế, cơ cấu nội địa và quốc tế, độ dài chặng.'],
  RASK: ['RASK', 'Doanh thu/ghế-km', 'đồng/ghế-km', 'Doanh thu khai thác trên mỗi ghế-km cung ứng.', 'Doanh thu khai thác ÷ ASK', 'Đặt cạnh CASK để đọc biên khai thác theo đơn vị cung ứng. Khi so sánh cần cùng phạm vi hoạt động và cùng kỳ dữ liệu.'],
  CASK: ['CASK', 'Chi phí/ghế-km', 'đồng/ghế-km', 'Chi phí khai thác trên mỗi ghế-km cung ứng.', 'Chi phí khai thác ÷ ASK', 'Đặt cạnh RASK để đọc biên khai thác. Khi so sánh cần cùng phạm vi hoạt động và cùng kỳ dữ liệu.'],
  CASKX: ['CASK ex-fuel', 'Chi phí/ghế-km không gồm nhiên liệu', 'đồng/ghế-km', 'Chi phí khai thác không tính nhiên liệu trên mỗi ghế-km cung ứng.', '(Chi phí khai thác − chi phí nhiên liệu) ÷ ASK', 'Loại biến động giá nhiên liệu khi so mặt bằng chi phí vận hành giữa các kỳ hoặc giữa các hãng.'],
  FARE: ['Giá vé', 'Giá vé bình quân', 'đồng/khách', 'Doanh thu vé cơ bản bình quân trên mỗi lượt khách, chưa gồm dịch vụ phụ trợ.', 'Doanh thu vé cơ bản ÷ lượt khách', 'Cùng phụ trợ/khách tạo doanh thu bình quân trên mỗi khách.'],
  ANCK: ['Phụ trợ/khách', 'Doanh thu phụ trợ/khách', 'đồng/khách', 'Doanh thu hành lý, chọn chỗ, suất ăn và dịch vụ bổ sung trên mỗi lượt khách.', 'Doanh thu phụ trợ ÷ lượt khách', 'Phần bù cho giá vé cơ bản thấp ở mô hình chi phí thấp.'],
  UTIL: ['Giờ bay/tàu', 'Mức sử dụng tàu bay', 'giờ bay/tàu/ngày', 'Số giờ bay bình quân của một tàu bay mỗi ngày.', 'Tổng giờ bay ÷ (số tàu × số ngày)', 'Biến vận hành, không phải khoản chi phí: bay dày hơn thì chi phí cố định (thuê, khấu hao, nhân công) chia cho nhiều ghế-km hơn.']
};
const K = (key, over = {}) => { const a = KPI[key]; return {a: a[0], n: a[1], u: a[2], d: a[3], f: a[4], r: a[5], href: a[6], ...over}; };

// ----- Các mô hình: tab, revenueStreams, costDrivers, operatingMetrics, relatedCharts -----
const businessModels = [
  {id: 'hvn', tab: 'Hãng bay truyền thống', who: 'HVN',
    revenueStreams: [
      {n: 'Vé hành khách', f: [T('ASK', 'Số ghế cung ứng nhân số km bay.', 'ghế-km'), '×', T('Hệ số sử dụng ghế', 'RPK ÷ ASK: tỷ lệ ghế có khách. ' + RPK_NOTE, '%'), '×', T('Yield', 'Doanh thu hành khách trên mỗi khách-km (RPK). Cao hơn ở hạng thương gia; phụ thuộc cơ cấu nội địa, quốc tế và độ dài chặng.', 'đồng/khách-km')],
        r: R('Doanh thu vé hành khách', 'Nội địa chịu trần giá vé; quốc tế đường dài thân rộng và hạng ghế quyết định cơ cấu.')},
      {n: 'Hàng hóa', f: [RTK, '×', CY], r: R('Doanh thu hàng hóa', 'Phần lớn từ khoang bụng tàu thân rộng trên đường quốc tế.')},
      {n: 'Phụ trợ', f: [PAX, '×', T('Phụ trợ/khách', 'Doanh thu hành lý, đổi vé, chọn chỗ, phòng chờ và dịch vụ khác trên mỗi lượt khách.', 'đồng/khách')], r: R('Doanh thu phụ trợ')}
    ],
    costs: COSTS_AIR('Giá Jet A1 nhân mức tiêu hao nhiên liệu, quy đổi theo tỷ giá; khoản chi lớn nhất của hãng bay.', 'Thuê hoạt động, thuê tài chính và khấu hao tàu sở hữu; phần lớn gắn với USD.'),
    metrics: [K('ASK'), K('RPK'), K('LF'), K('YIELD'), K('RASK'), K('CASK')],
    charts: [['#rf-q-carried', 'Khách vận chuyển'], ['#rf-q-fuel', 'Nhiên liệu, tỷ giá'], ['#rf-mt14-sector', 'Doanh thu, biên HVN']]},

  {id: 'vjc', tab: 'Hãng bay chi phí thấp', who: 'VJC',
    revenueStreams: [
      {n: 'Vé cơ bản', f: [PAX, '×', T('Giá vé bình quân', 'Doanh thu vé cơ bản trên mỗi lượt khách; giá thấp, chưa gồm hành lý ký gửi và suất ăn.', 'đồng/khách')], r: R('Doanh thu vé')},
      {n: 'Phụ trợ', hot: 1, f: [PAX, '×', T('Phụ trợ/khách', 'Doanh thu dịch vụ phụ trợ trên mỗi lượt khách: phần bù cho giá vé cơ bản thấp.', 'đồng/khách')], r: R('Doanh thu phụ trợ'), tags: ['Hành lý', 'Chọn chỗ ngồi', 'Suất ăn', 'Dịch vụ bổ sung']},
      {n: 'Hàng hóa', f: [RTK, '×', CY], r: R('Doanh thu hàng hóa')},
      {n: 'Tổng', f: [R('Doanh thu vé'), '+', R('Doanh thu phụ trợ'), '+', R('Doanh thu hàng hóa'), '+', R('Doanh thu khai thác khác')], r: MAIN(R('Doanh thu khai thác', 'Cộng bốn dòng, không cộng trùng. Chưa gồm kết quả giao dịch bán và thuê lại tàu bay.'))}
    ],
    strip: {pos: 'rev', t: 'Giao dịch tàu bay · ngoài lợi nhuận khai thác cốt lõi', steps: [
      G('Tiếp nhận tàu bay', 'Tàu mới nhận từ nhà sản xuất.'),
      G('Giao dịch bán và thuê lại', 'SLB (sale and leaseback): bán tàu cho bên cho thuê rồi thuê lại để tiếp tục khai thác.'),
      G('Ghi nhận theo chuẩn mực kế toán áp dụng', 'Không mặc định toàn bộ giá trị giao dịch được ghi nhận là doanh thu hoặc lợi nhuận; thời điểm và giá trị ghi nhận theo chuẩn mực áp dụng. Không đều theo quý.'),
      G('Nghĩa vụ thuê tàu trong tương lai', 'Tiền thuê các kỳ sau giao dịch, phần lớn bằng USD; đi vào chi phí thuê tàu.')]},
    costs: COSTS_AIR('Giá Jet A1 nhân mức tiêu hao nhiên liệu, quy đổi theo tỷ giá.', 'Thuê tàu bay (gồm nghĩa vụ thuê sau giao dịch bán và thuê lại) và khấu hao tàu sở hữu; phần lớn gắn với USD.'),
    metrics: [K('LF'), K('FARE'), K('ANCK'), K('UTIL'), K('RASK'), K('CASK'), K('CASKX')],
    charts: [['#rf-q-sched', 'Lịch bay'], ['#rf-q-fleet', 'Đội tàu'], ['#rf-mt14-sector', 'Doanh thu, biên VJC']]},

  {id: 'acv', tab: 'Khai thác cảng', who: 'ACV',
    revenueStreams: [
      {g: 'Doanh thu hàng không'},
      {n: 'Phục vụ hành khách', f: [T('Lượt hành khách chịu phí', 'Lượt khách đi qua cảng thuộc diện thu phí phục vụ hành khách; tách nội địa và quốc tế vì biểu phí khác nhau.', 'lượt'), '×', T('Đơn giá dịch vụ hành khách', 'Mức phí phục vụ hành khách; hãng bay thu hộ trong giá vé rồi nộp lại, mức quốc tế cao hơn nhiều nội địa.', 'đồng/khách')], r: R('Doanh thu phục vụ hành khách')},
      {n: 'Cất hạ cánh', f: [T('Lượt cất hạ cánh', 'Số lượt chuyến bay cất hoặc hạ cánh tại cảng.', 'lượt'), '×', T('Mức phí bình quân/lượt', 'Phí cất hạ cánh bình quân trên mỗi lượt; tính theo trọng tải tàu bay.', 'đồng/lượt')], r: R('Doanh thu cất hạ cánh')},
      {n: 'Dịch vụ khác', note: 'Phí sân đỗ và các dịch vụ hàng không khác', r: R('Doanh thu dịch vụ hàng không khác', 'Các dịch vụ hàng không ngoài phục vụ hành khách và cất hạ cánh (ví dụ phí sân đỗ).')},
      {g: 'Doanh thu phi hàng không'},
      {n: 'Thương mại', f: [T('Lượt hành khách qua cảng', 'Tổng lượt khách thông qua cảng, cả đi và đến.', 'lượt'), '×', T('Phi hàng không/khách', 'Doanh thu phi hàng không bình quân trên mỗi lượt khách qua cảng. Đây là cách phân rã để phân tích, không phải cơ chế tính phí của mọi hợp đồng thương mại.', 'đồng/khách')], r: R('Doanh thu phi hàng không'), tags: ['Cho thuê mặt bằng', 'Nhượng quyền thương mại', 'Quảng cáo', 'Bãi đỗ xe', 'Dịch vụ thương mại khác']}
    ],
    costs: [
      {n: 'Khấu hao nhà ga, hạ tầng', v: 'Tài sản thuộc phạm vi doanh nghiệp', d: 'Khấu hao nhà ga và hạ tầng thuộc tài sản của doanh nghiệp; tăng khi tài sản mới đi vào vận hành.'},
      {n: 'Nhân công', v: 'Khai thác · phục vụ · an ninh', d: 'Chi phí nhân sự toàn hệ thống cảng.'},
      {n: 'Bảo trì, bảo dưỡng', v: 'Nhà ga · đường băng · thiết bị', d: 'Duy tu đường cất hạ cánh, nhà ga và hệ thống thiết bị.'},
      {n: 'Điện, nước, vận hành', v: 'Theo diện tích · lưu lượng', d: 'Điện, nước và các chi phí vận hành nhà ga.'},
      {n: 'Dịch vụ, an ninh, quản lý', v: 'Thuê ngoài · quản lý chung', d: 'Dịch vụ mua ngoài, an ninh và chi phí quản lý.'}
    ],
    strip: {pos: 'end', t: 'Truyền dẫn kinh tế khi mở rộng công suất', steps: [
      G('Mở rộng công suất', 'Đầu tư nhà ga, đường băng (Long Thành, nhà ga mới).'),
      G('Tài sản đi vào vận hành', 'Giá trị xây dựng dở dang chuyển thành tài sản cố định.'),
      G('Thay đổi sản lượng phục vụ và chi phí khấu hao', 'Không mặc định công suất mới được lấp đầy ngay; khấu hao tăng từ khi vận hành.')]},
    profitNote: 'Khi đối chiếu biên ròng: lãi tiền gửi làm tăng lợi nhuận; chênh lệch tỷ giá trên nợ vay ngoại tệ có thể làm tăng hoặc giảm.',
    metrics: [
      {a: 'Khách nội địa', n: 'Lượt khách nội địa', u: 'triệu lượt', d: 'Lượt khách nội địa thông qua cảng.', f: 'Tổng lượt khách qua cảng − khách quốc tế', r: 'Cơ sở tính phí phục vụ hành khách nội địa.', href: '#rf-q-acv'},
      {a: 'Khách quốc tế', n: 'Lượt khách quốc tế', u: 'triệu lượt', d: 'Lượt khách quốc tế thông qua cảng.', f: '—', r: 'Cơ sở tính phí phục vụ hành khách quốc tế, mức cao hơn nội địa.', href: '#rf-q-acv'},
      {a: 'Cất hạ cánh', n: 'Lượt cất hạ cánh', u: 'lượt', d: 'Số lượt chuyến bay cất hoặc hạ cánh tại cảng.', f: '—', r: 'Cơ sở tính phí cất hạ cánh.'},
      {a: 'Tỷ trọng QT', n: 'Tỷ trọng khách quốc tế', u: '%', d: 'Phần khách quốc tế trong tổng lượt khách qua cảng.', f: 'Khách quốc tế ÷ tổng lượt khách qua cảng', r: 'Quyết định cơ cấu doanh thu khi biểu phí quốc tế và nội địa khác nhau.', href: '#rf-q-acv'},
      {a: 'Công suất', n: 'Công suất nhà ga', u: 'triệu khách/năm', d: 'Số khách mỗi năm mà nhà ga được thiết kế để phục vụ.', f: '—', r: 'Trần phục vụ; công suất mới đi vào vận hành làm tăng khấu hao.', href: '#rf-q-lt'},
      {a: 'Sử dụng công suất', n: 'Tỷ lệ sử dụng công suất', u: '%', d: 'Mức lấp đầy công suất thiết kế.', f: 'Lượt khách thực tế ÷ công suất thiết kế', r: 'Cho biết công suất hiện có đang được dùng đến đâu.'},
      {a: 'Phi HK/khách', n: 'Doanh thu phi hàng không/khách', u: 'đồng/khách', d: 'Doanh thu phi hàng không trên mỗi lượt khách qua cảng.', f: 'Doanh thu phi hàng không ÷ lượt khách qua cảng', r: 'Đo sức kiếm tiền thương mại trên mỗi lượt khách.'}
    ],
    charts: [['#rf-q-acv', 'Khách qua ACV'], ['#rf-q-lt', 'Long Thành'], ['#rf-q-capex', 'Chi đầu tư ACV']]},

  {id: 'sgn', tab: 'Phục vụ mặt đất', who: 'SGN',
    revenueStreams: [
      {n: 'Dịch vụ mặt đất', f: [T('Số chuyến bay được phục vụ', 'Tổng chuyến tại sân bay nhân tỷ lệ chuyến của các hãng có hợp đồng; hợp đồng mở mới, gia hạn hoặc mất làm mở rộng hay thu hẹp phần chuyến được phục vụ.', 'chuyến'), '×', T('Đơn giá dịch vụ bình quân', 'Giá thu trên mỗi chuyến; tùy loại tàu và gói dịch vụ.', 'đồng/chuyến'), '+', T('Dịch vụ bổ sung', 'Doanh thu các dịch vụ ngoài gói phục vụ chuyến cơ bản.', 'đồng')], r: MAIN(R('Doanh thu dịch vụ mặt đất'))}
    ],
    costs: [
      {n: 'Nhân công', v: 'Phần lớn chi phí', d: 'Nhân viên phục vụ hành khách, hành lý, tàu bay.'},
      {n: 'Khấu hao thiết bị mặt đất', v: 'Xe, thiết bị chuyên dụng', d: 'Khấu hao thiết bị phục vụ mặt đất.'},
      {n: 'Nhiên liệu', v: 'Cho thiết bị mặt đất', d: 'Nhiên liệu vận hành xe và thiết bị.'},
      {n: 'Bảo trì thiết bị', v: 'Theo giờ vận hành', d: 'Sửa chữa, bảo dưỡng xe và thiết bị.'},
      {n: 'Chi phí vận hành tại sân bay', v: 'Gồm phí nhượng quyền trả chủ cảng', d: 'Chi phí hoạt động tại từng sân bay, gồm phí nhượng quyền trả chủ cảng.'}
    ],
    metrics: [
      {a: 'Chuyến phục vụ', n: 'Số chuyến bay phục vụ', u: 'chuyến', d: 'Số chuyến doanh nghiệp thực tế phục vụ tại mặt đất.', f: 'Tổng chuyến tại sân bay × tỷ lệ chuyến của hãng có hợp đồng', r: 'Sản lượng gốc của doanh thu; phụ thuộc hợp đồng với từng hãng.', href: '#rf-q-sched'},
      {a: 'Số hãng', n: 'Số hãng hàng không khách hàng', u: 'hãng', d: 'Số hãng bay có hợp đồng phục vụ mặt đất.', f: '—', r: 'Mức tập trung khách hàng quyết định rủi ro khi một hợp đồng mở hoặc đóng.'},
      {a: 'DT/chuyến', n: 'Doanh thu/chuyến', u: 'đồng/chuyến', d: 'Doanh thu dịch vụ bình quân trên mỗi chuyến được phục vụ.', f: 'Doanh thu dịch vụ ÷ số chuyến phục vụ', r: 'Phản ánh đơn giá và cơ cấu gói dịch vụ.'},
      {a: 'Sử dụng thiết bị', n: 'Mức sử dụng thiết bị', u: '%', d: 'Phần thời gian thiết bị hoạt động so với thời gian khả dụng.', f: 'Giờ thiết bị hoạt động ÷ giờ khả dụng', r: 'Quyết định hiệu quả sử dụng vốn thiết bị và khấu hao trên mỗi chuyến.'}
    ],
    charts: [['#rf-q-sched', 'Lịch bay'], ['#rf-q-svc', 'Doanh thu dịch vụ']]},

  {id: 'cargo', tab: 'Nhà ga hàng hóa', who: 'SCS · NCT',
    revenueStreams: [
      {n: 'Xử lý hàng hóa', f: [T('Sản lượng hàng hóa xử lý', 'Tấn hàng qua nhà ga, tách quốc tế và nội địa; bằng hàng qua sân bay nhân thị phần nhà ga (mỗi sân bay có nhà ga cạnh tranh, hãng chọn nhà ga theo hợp đồng).', 'tấn'), '×', T('Doanh thu dịch vụ/tấn', 'Doanh thu xử lý bình quân trên mỗi tấn; hàng quốc tế phí cao hơn nội địa.', 'đồng/tấn'), '+', T('Lưu kho và dịch vụ khác', 'Doanh thu lưu kho, bãi, dịch vụ cộng thêm nếu tính riêng.', 'đồng')], r: MAIN(R('Doanh thu nhà ga hàng hóa'))}
    ],
    costs: [
      {n: 'Nhân công', v: 'Bốc xếp · kiểm soát', d: 'Nhân viên khai thác nhà ga.'},
      {n: 'Khấu hao nhà ga hàng hóa', v: 'Chi phí cố định', d: 'Khấu hao nhà ga và kho; chi phí cố định nên biên thay đổi mạnh theo sản lượng.'},
      {n: 'Thiết bị bốc xếp', v: 'Khấu hao · bảo trì', d: 'Xe nâng, băng chuyền, thiết bị soi chiếu.'},
      {n: 'Kho bãi', v: 'Mặt bằng · nhượng quyền', d: 'Chi phí mặt bằng, nhượng quyền kho bãi.'},
      {n: 'Điện và bảo trì', v: 'Kho lạnh · hệ thống', d: 'Điện vận hành, bảo trì nhà ga.'}
    ],
    metrics: [
      {a: 'Sản lượng', n: 'Sản lượng hàng hóa', u: 'tấn', d: 'Tấn hàng xử lý tại nhà ga.', f: '—', r: 'Sản lượng gốc của doanh thu; truyền sang doanh nghiệp theo thị phần nhà ga.', href: '#rf-q-scs'},
      {a: 'Công suất', n: 'Công suất thiết kế', u: 'tấn/năm', d: 'Số tấn hàng nhà ga được thiết kế xử lý mỗi năm.', f: '—', r: 'Trần phục vụ của nhà ga.'},
      {a: 'Sử dụng công suất', n: 'Tỷ lệ sử dụng công suất', u: '%', d: 'Mức lấp đầy công suất thiết kế.', f: 'Sản lượng xử lý ÷ công suất thiết kế', r: 'Cho biết chi phí cố định đang được chia cho bao nhiêu tấn.'},
      {a: 'DT/tấn', n: 'Doanh thu/tấn hàng hóa', u: 'đồng/tấn', d: 'Doanh thu bình quân trên mỗi tấn xử lý.', f: 'Doanh thu nhà ga ÷ tổng tấn xử lý', r: 'Phản ánh biểu phí và cơ cấu hàng quốc tế, nội địa.', href: '#rf-q-scs'},
      {a: 'Cơ cấu QT/NĐ', n: 'Cơ cấu hàng quốc tế và nội địa', u: '% tấn', d: 'Tỷ trọng tấn hàng quốc tế và nội địa.', f: 'Tấn quốc tế ÷ tổng tấn', r: 'Hàng quốc tế có phí cao hơn nội địa nên cơ cấu tác động đến doanh thu/tấn.', href: '#rf-q-cargo'}
    ],
    charts: [['#rf-q-cargo', 'Hàng qua cảng'], ['#rf-q-scs', 'Sản lượng, doanh thu/tấn']]},

  {id: 'retail', tab: 'Dịch vụ thương mại sân bay', who: 'SAS · AST',
    revenueStreams: [
      {n: 'Bán lẻ', f: [T('Lượt khách tiếp cận', 'Chỉ tính khách đi qua khu vực có điểm bán, không phải toàn bộ khách của sân bay.', 'lượt'), '×', T('Tỷ lệ mua hàng', 'Phần khách tiếp cận có phát sinh giao dịch.', '%'), '×', T('Giá trị đơn hàng bình quân', 'Giá trị mỗi giao dịch; khách quốc tế chi tiêu cao hơn.', 'đồng/đơn')], r: R('Doanh thu bán lẻ')},
      {n: 'Ẩm thực, miễn thuế, phòng chờ', note: 'Dịch vụ ăn uống · cửa hàng miễn thuế · phòng chờ và dịch vụ thương mại khác', r: MAIN(R('Doanh thu dịch vụ thương mại', 'Phòng chờ thu theo lượt sử dụng, hãng bay trả cho khách hạng cao, chủ thẻ hoặc khách mua lẻ.'))}
    ],
    costs: [
      {n: 'Giá vốn hàng hóa', v: 'Hàng bán lẻ · nguyên liệu', d: 'Giá mua hàng hóa, nguyên liệu bán ra.'},
      {n: 'Thuê mặt bằng, nhượng quyền', v: 'Thường gắn doanh thu', d: 'Phí trả chủ cảng; thường tính theo tỷ lệ trên doanh thu.'},
      {n: 'Nhân công', v: 'Bán hàng · phục vụ', d: 'Nhân viên bán hàng và phục vụ.'},
      {n: 'Logistics và vận hành', v: 'Kho · vận chuyển · điểm bán', d: 'Vận chuyển, lưu kho và chi phí vận hành điểm bán.'}
    ],
    metrics: [
      {a: 'Khách qua sân bay', n: 'Lưu lượng khách qua sân bay', u: 'triệu lượt', d: 'Tổng lượt khách thông qua cảng.', f: '—', r: 'Quy mô khách tiềm năng đi qua các điểm bán.', href: '#rf-q-acv'},
      {a: 'Tỷ trọng QT', n: 'Tỷ trọng khách quốc tế', u: '%', d: 'Phần khách quốc tế trong tổng lượt khách qua cảng.', f: 'Khách quốc tế ÷ tổng lượt khách qua cảng', r: 'Khách quốc tế chi tiêu cao hơn, nhất là hàng miễn thuế.', href: '#rf-q-acv'},
      {a: 'Số điểm bán', n: 'Số điểm bán', u: 'điểm', d: 'Số cửa hàng, quầy ăn uống đang hoạt động.', f: '—', r: 'Năng lực tiếp cận khách.'},
      {a: 'DT/điểm bán', n: 'Doanh thu/điểm bán', u: 'đồng/điểm', d: 'Doanh thu bình quân mỗi điểm bán.', f: 'Doanh thu ÷ số điểm bán', r: 'Hiệu quả của từng vị trí và diện tích.'},
      {a: 'Chi tiêu/khách', n: 'Chi tiêu bình quân/khách hàng', u: 'đồng/khách', d: 'Chi tiêu bình quân của khách có mua hàng.', f: 'Doanh thu ÷ số khách mua', r: 'Cùng tỷ lệ mua hàng quyết định doanh thu trên lưu lượng.'}
    ],
    charts: [['#rf-q-acv', 'Khách qua cảng'], ['#rf-q-svc', 'Doanh thu dịch vụ']]},

  {id: 'catering', tab: 'Suất ăn hàng không', who: 'NCS · MAS',
    revenueStreams: [
      {n: 'Suất ăn', f: [T('Số suất ăn cung cấp', 'Số suất ăn đưa lên tàu bay hoặc bán cho khách hàng trong kỳ.', 'suất'), '×', T('Đơn giá bình quân/suất', 'Giá bán bình quân mỗi suất ăn.', 'đồng/suất'), '+', T('Dịch vụ khác', 'Doanh thu các dịch vụ ngoài suất ăn cho chuyến bay.', 'đồng')], r: MAIN(R('Doanh thu suất ăn hàng không'))}
    ],
    costs: [
      {n: 'Nguyên liệu thực phẩm', v: 'Giá nguyên liệu · định lượng', d: 'Thực phẩm, đồ uống và vật tư đóng gói.'},
      {n: 'Nhân công', v: 'Chế biến · đóng gói', d: 'Nhân viên bếp, đóng gói và giao nhận.'},
      {n: 'Khấu hao nhà máy, thiết bị', v: 'Chi phí cố định', d: 'Khấu hao nhà máy chế biến và thiết bị.'},
      {n: 'Logistics', v: 'Vận chuyển ra tàu bay', d: 'Vận chuyển suất ăn từ bếp ra tàu bay.'},
      {n: 'Kiểm soát chất lượng', v: 'An toàn thực phẩm', d: 'Chi phí kiểm nghiệm, đảm bảo an toàn thực phẩm theo chuẩn hàng không.'}
    ],
    metrics: [
      {a: 'Suất ăn', n: 'Số suất ăn cung cấp', u: 'suất', d: 'Số suất ăn cung cấp trong kỳ.', f: '—', r: 'Sản lượng gốc; theo số chuyến và số khách của hãng bay khách hàng.'},
      {a: 'Công suất', n: 'Công suất chế biến', u: 'suất/ngày', d: 'Số suất ăn nhà máy chế biến được mỗi ngày.', f: '—', r: 'Trần sản lượng của bếp.'},
      {a: 'Sử dụng công suất', n: 'Tỷ lệ sử dụng công suất', u: '%', d: 'Mức lấp đầy công suất chế biến.', f: 'Suất ăn thực tế ÷ công suất chế biến', r: 'Cho biết chi phí cố định đang chia cho bao nhiêu suất.'},
      {a: 'DT/suất', n: 'Doanh thu/suất ăn', u: 'đồng/suất', d: 'Doanh thu bình quân mỗi suất ăn.', f: 'Doanh thu ÷ số suất ăn', r: 'Phản ánh đơn giá và cơ cấu hạng suất ăn.'},
      {a: 'NL/suất', n: 'Chi phí nguyên liệu/suất ăn', u: 'đồng/suất', d: 'Chi phí nguyên liệu bình quân mỗi suất ăn.', f: 'Chi phí nguyên liệu ÷ số suất ăn', r: 'Biến chi phí chính của mô hình, theo giá nguyên liệu và định lượng.'}
    ],
    charts: [['#rf-q-sched', 'Lịch bay']]}
];

// ----- Dựng HTML -----
const termHtml = t => {
  if (typeof t === 'string') return `<span class="hkx-op" aria-hidden="true">${esc(t)}</span>`;
  const tip = t.d || t.u;
  return `<span class="hkx-t hkx-${t.k}${t.main ? ' hkx-main' : ''}"${tip ? ` tabindex="0" data-tt="${esc(t.l)}" data-d="${esc(t.d)}" data-u="${esc(t.u)}"` : ''}>${esc(t.l)}</span>`;
};
// Toán tử luôn đi liền thuật ngữ đứng sau để khi xuống hàng không bị bỏ lại cuối dòng.
const seqHtml = arr => { const out = []; for (let i = 0; i < arr.length; i++) { const x = arr[i]; if (typeof x === 'string' && i + 1 < arr.length && typeof arr[i + 1] !== 'string') { out.push(`<span class="hkx-u">${termHtml(x)}${termHtml(arr[i + 1])}</span>`); i++; } else out.push(termHtml(x)); } return out.join(''); };
const rowHtml = s => {
  if (s.g) return `<p class="hkx-grp">${esc(s.g)}</p>`;
  const mid = s.f ? `<div class="hkx-f">${seqHtml(s.f)}</div>` : `<div class="hkx-f hkx-note">${esc(s.note || '')}</div>`;
  return `<div class="hkx-row${s.hot ? ' hkx-hot' : ''}"><span class="hkx-rn">${esc(s.n)}</span><div class="hkx-mid">${mid}${s.tags ? `<p class="hkx-tags">${s.tags.map(esc).join(' · ')}</p>` : ''}</div><div class="hkx-res">${s.f ? '<span class="hkx-op" aria-hidden="true">=</span>' : ''}${termHtml(s.r)}</div></div>`;
};
const stripHtml = s => `<div class="hkx-strip"><p>${esc(s.t)}</p><div>${s.steps.map((x, i) => `${i ? '<span class="hkx-arr" aria-hidden="true">→</span>' : ''}${termHtml(x)}`).join('')}</div></div>`;
const costHtml = c => `<div class="hkx-cc"${c.d ? ` tabindex="0" data-tt="${esc(c.n)}" data-d="${esc(c.d)}"` : ''}><b>${esc(c.n)}</b><span>${esc(c.v)}</span>${c.fx ? '<i class="hkx-fx">gắn USD</i>' : ''}</div>`;
const kpiHtml = m => {
  const attrs = `data-tt="${esc(m.a === m.n ? m.n : m.a + ' · ' + m.n)}" data-d="${esc(m.d)}" data-f="${esc(m.f && m.f !== '—' ? m.f : '')}" data-u="${esc(m.u)}" data-r="${esc(m.r)}"`;
  const inner = `<b>${esc(m.a)}</b><span>${esc(m.n)}</span><small>${esc(m.u)}</small>`;
  return m.href ? `<a class="hkx-k hkx-link" href="${esc(m.href)}" ${attrs}>${inner}</a>` : `<div class="hkx-k" tabindex="0" ${attrs}>${inner}</div>`;
};
const panelHtml = i => {
  const m = businessModels[i];
  const sh = n => `<h5 class="hkx-h"><i>${n}</i>`;
  const profit = `<div class="hkx-pf"><div class="hkx-f">${seqHtml([R('Doanh thu khai thác'), '−', T('Chi phí khai thác', '', '', 'c'), '=', MAIN(R('Lợi nhuận khai thác', 'Kết quả hoạt động cốt lõi. Chưa gồm kết quả giao dịch tàu bay, chênh lệch tỷ giá và thu nhập bất thường.' + (m.profitNote ? ' ' + m.profitNote : '')))])}</div>
      <div class="hkx-f">${seqHtml([R('Biên lợi nhuận khai thác', 'Tỷ lệ lợi nhuận khai thác trên doanh thu khai thác.', '%'), '=', R('Lợi nhuận khai thác'), '÷', R('Doanh thu khai thác')])}</div></div>`;
  return `<section class="hkx-sec">${sh('01')}Động cơ doanh thu</h5>${m.revenueStreams.map(rowHtml).join('')}${m.strip && m.strip.pos === 'rev' ? stripHtml(m.strip) : ''}</section>
    <section class="hkx-sec">${sh('02')}Cấu trúc chi phí</h5><div class="hkx-costs">${m.costs.map(costHtml).join('')}</div>${profit}</section>
    <section class="hkx-sec">${sh('03')}Chỉ tiêu vận hành</h5><div class="hkx-kpis">${m.metrics.map(kpiHtml).join('')}</div>${m.strip && m.strip.pos === 'end' ? stripHtml(m.strip) : ''}</section>
    <nav class="hkx-nav"><span>Theo dõi dữ liệu:</span>${m.charts.map(([h, l]) => `<a href="${esc(h)}">${esc(l)} ›</a>`).join('')}</nav>`;
};
const html = () => `<div class="hkx" id="hkBizExplorer">
  <div class="hkx-legend" aria-hidden="true"><span class="hkx-v">Sản lượng, vận hành</span><span class="hkx-r">Doanh thu, lợi nhuận</span><span class="hkx-c">Chi phí</span><span class="hkx-g">Biến điều chỉnh, ngoại tệ, giao dịch đặc biệt</span></div>
  <div class="hkx-tabs" role="tablist" aria-label="Mô hình kinh doanh ngành hàng không">${businessModels.map((m, i) => `<button type="button" role="tab" class="hkx-tab${i ? '' : ' on'}" aria-selected="${i ? 'false' : 'true'}" data-i="${i}" tabindex="${i ? -1 : 0}"><b>${esc(m.tab)}</b><span>${esc(m.who)}</span></button>`).join('')}</div>
  <div class="hkx-panel" role="tabpanel" aria-live="polite">${panelHtml(0)}</div>
  <div class="hkx-tip" role="tooltip" hidden></div>
</div>`;

// ----- Tương tác (ủy quyền sự kiện, gắn một lần) -----
function select(root, i, focus) {
  const tabs = [...root.querySelectorAll('.hkx-tab')], panel = root.querySelector('.hkx-panel'); if (!tabs[i] || tabs[i].classList.contains('on')) return;
  tabs.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
  hideTip(root);
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swap = () => { panel.innerHTML = panelHtml(i); panel.classList.remove('hkx-out'); };
  if (still) swap(); else { panel.classList.add('hkx-out'); setTimeout(swap, 120); }
  if (focus) tabs[i].focus({preventScroll: true});
}
function showTip(root, el) {
  const tip = root.querySelector('.hkx-tip'); if (!tip || !el.dataset.tt) return;
  const parts = [`<b>${esc(el.dataset.tt)}</b>`];
  if (el.dataset.d) parts.push(`<p>${esc(el.dataset.d)}</p>`);
  if (el.dataset.f) parts.push(`<p><i>Công thức</i> ${esc(el.dataset.f)}</p>`);
  if (el.dataset.u) parts.push(`<p><i>Đơn vị</i> ${esc(el.dataset.u)}</p>`);
  if (el.dataset.r) parts.push(`<p><i>Vai trò</i> ${esc(el.dataset.r)}</p>`);
  tip.innerHTML = parts.join(''); tip.hidden = false;
  const rr = root.getBoundingClientRect(), er = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let left = er.left - rr.left + er.width / 2 - tw / 2; left = Math.max(4, Math.min(left, rr.width - tw - 4));
  let top = er.top - rr.top - th - 8; if (er.top - th - 8 < 0) top = er.bottom - rr.top + 8; // thiếu chỗ phía trên thì hiện bên dưới
  tip.style.left = left + 'px'; tip.style.top = top + 'px';
}
function hideTip(root) { const tip = root && root.querySelector('.hkx-tip'); if (tip) tip.hidden = true; }
const target = e => e.target && e.target.closest ? e.target.closest('.hkx [data-tt]') : null;
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.hkx-tab'); if (b) { select(b.closest('.hkx'), +b.dataset.i); return; }
  const t = target(e); if (t) { const root = t.closest('.hkx'); if (!t.classList.contains('hkx-link')) showTip(root, t); } else document.querySelectorAll('.hkx-tip').forEach(x => { x.hidden = true; });
});
document.addEventListener('mouseover', e => { const t = target(e); if (t) showTip(t.closest('.hkx'), t); });
document.addEventListener('mouseout', e => { const t = target(e); if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) hideTip(t.closest('.hkx')); });
document.addEventListener('focusin', e => { const t = target(e); if (t) showTip(t.closest('.hkx'), t); });
document.addEventListener('focusout', e => { const t = target(e); if (t) hideTip(t.closest('.hkx')); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.hkx-tip').forEach(x => { x.hidden = true; });
  const b = e.target.closest && e.target.closest('.hkx-tab'); if (!b || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const root = b.closest('.hkx'), n = businessModels.length; let i = +b.dataset.i;
  i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
  e.preventDefault(); select(root, i, true);
});
window.addEventListener('scroll', () => document.querySelectorAll('.hkx-tip').forEach(x => { x.hidden = true; }), {passive: true});

window.HK_BIZ = {businessModels, html};
})();
