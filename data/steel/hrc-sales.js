/* Sản lượng bán hàng HRC toàn ngành Việt Nam (VSA): bán nội địa + xuất khẩu của nhà sản xuất HRC trong nước,
   không gồm HRC nhập khẩu. Đơn vị gốc: tấn (chia 1.000.000 khi vẽ).
   status: reported = công bố trực tiếp · derived = tính từ lũy kế · approximate = đọc từ biểu đồ hoặc số làm tròn.
   Quý và năm là hai bộ độc lập: không cộng quý để ra năm, không nội suy quý thiếu, không dự báo.
   Cập nhật: thêm dòng quý mới vào quarterly khi VSA/VietnamBiz công bố; ghi source + method nếu là số tính. */
window.STEEL_HRC_SALES = {
  updated: '2026-12-01',
  unit: 'tấn',
  sources: {
    vsa: ['Hiệp hội Thép Việt Nam (VSA)', 'https://vsa.com.vn/'],
    vnd: ['VNDIRECT · HPG 08/12/2023, Figure 10', 'https://www.vndirect.com.vn/HPG_Update_20231207.pdf'],
    vbq124: ['VietnamBiz · Thị trường thép quý I/2024', 'https://mediacdn.vietnambiz.vn/1881912202208555/files/2024/04/28/bao-cao-thi-truong-thep-quy-i-2024-1-20240428160133811.pdf'],
    vbq224: ['VietnamBiz · Thị trường thép quý II/2024', 'https://mediacdn.vietnambiz.vn/1881912202208555/files/2024/07/23/bao-cao-thi-truong-thep-quy-ii-2024-20240723153212467.pdf'],
    vby24: ['VietnamBiz · Thị trường thép năm 2024', 'https://mediacdn.vietnambiz.vn/1881912202208555/files/2025/02/10/bao-cao-thi-truong-thep-nam-2024-20250210093643171.pdf'],
    vby25: ['VietnamBiz · Thị trường thép năm 2025', 'https://mediacdn.vietnambiz.vn/1881912202208555/files/2026/02/17/bao-cao-thi-truong-thep-nam-2025-20260217142422584.pdf'],
    vbq226: ['VietnamBiz · Thị trường thép quý II/2026', 'https://mediacdn.vietnambiz.vn/1881912202208555/files/2026/08/19/bao-cao-thi-truong-thep-quy-ii-2026-final-20260819110930743.pdf'],
    vietcap: ['Vietcap', 'https://www.vietcap.com.vn/']
  },
  quarterly: [
    {period: '2022-Q1', value: 1830000, status: 'approximate', source: 'vnd'},
    {period: '2022-Q2', value: 1750000, status: 'approximate', source: 'vnd'},
    {period: '2022-Q3', value: 1154034, status: 'reported', source: 'vnd'},
    {period: '2022-Q4', value: 1440000, status: 'approximate', source: 'vnd'},
    {period: '2023-Q1', value: 1483861, status: 'reported', source: 'vnd'},
    {period: '2023-Q2', value: 1858733, status: 'reported', source: 'vnd'},
    {period: '2023-Q3', value: 1663022, status: 'reported', source: 'vnd'},
    {period: '2023-Q4', value: 1858733, status: 'derived', source: 'vsa', method: 'Cả năm 2023 6.808.337 − 9T/2023 4.949.604'},
    {period: '2024-Q1', value: 1749056, status: 'reported', source: 'vbq124'},
    {period: '2024-Q2', value: 1563619, status: 'reported', source: 'vbq224'},
    {period: '2024-Q3', value: 1803351, status: 'reported', source: 'vby24'},
    {period: '2024-Q4', value: 1482811, status: 'reported', source: 'vby24'},
    {period: '2025-Q1', value: 1909638, status: 'reported', source: 'vby25'},
    {period: '2025-Q2', value: 2065295, status: 'reported', source: 'vby25'},
    {period: '2025-Q3', value: 2015126, status: 'reported', source: 'vby25'},
    {period: '2025-Q4', value: 2538487, status: 'derived', source: 'vby25', method: 'Cả năm 2025 8.454.546 − 9T/2025 5.916.059'},
    {period: '2026-Q1', value: 2480585, status: 'derived', source: 'vbq226', method: '6T/2026 5.338.374 − Q2/2026 2.857.789; báo cáo quý I/2026 ban đầu ghi 2.360.616'},
    {period: '2026-Q2', value: 2857789, status: 'reported', source: 'vbq226'},
    {period: '2026-Q3', value: 3112000, status: 'approximate', source: 'vsa', method: '9T/2026 ≈ 8.450.000 − 6T/2026 5.338.374, làm tròn'}
  ],
  annual: [
    {period: '2017', value: 1100000, status: 'approximate', source: 'vietcap'},
    {period: '2018', value: 3300000, status: 'approximate', source: 'vietcap'},
    {period: '2019', value: 4100000, status: 'approximate', source: 'vietcap'},
    {period: '2020', value: 4300000, status: 'approximate', source: 'vietcap'},
    {period: '2021', value: 7130000, status: 'approximate', source: 'vietcap'},
    {period: '2022', value: 6190000, status: 'approximate', source: 'vietcap'},
    {period: '2023', value: 6808337, status: 'reported', source: 'vsa'},
    {period: '2024', value: 6581018, status: 'reported', source: 'vby24'},
    {period: '2025', value: 8454546, status: 'reported', source: 'vby25'}
  ],
  // Lũy kế năm đang chạy: không đưa vào chuỗi năm.
  ytd: {period: '9T/2026', value: 8450000, status: 'approximate', yoy: 42.9, source: 'vsa'}
};
