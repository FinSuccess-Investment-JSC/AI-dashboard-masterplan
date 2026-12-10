/* Cây ngành cho thanh điều hướng bên trái (scripts/sector_package/site-sidebar.js). Một nguồn duy nhất cho mọi trang.
   key = khóa route trong site-navigation.js (DashboardSite.href). sub/hash = mở thẳng sub-tab trong trang ngành.
   icon = tên biểu tượng trong ICONS của site-sidebar.js. soon = ngành chưa có dashboard: hiện mờ, không bấm được. Thêm ngành mới: thêm một dòng ở đây. */
window.FS_SITE_NAV = {
  version: '2026-12-10',
  groups: [
    {title: 'Ngành', key: 'sectorintel', short: 'Sector Intelligence', hint: 'Sector Intelligence – sức mạnh và luân chuyển ngành', items: [
      {key: 'bank', label: 'Ngân hàng', icon: 'bank'},
      {key: 'securities', label: 'Chứng khoán', icon: 'candle'},
      {key: 'insurance', label: 'Bảo hiểm', icon: 'shield'},
      {key: 'steel', label: 'Thép', icon: 'beam'},
      {label: 'Bất động sản', icon: 'building', children: [
        {key: 'realestate', label: 'Dân dụng', icon: 'home'},
        {key: 'industrial', label: 'Khu công nghiệp', icon: 'factory'}
      ]},
      {label: 'Xây dựng - Đầu tư công', icon: 'crane', children: [
        {key: 'construction', label: 'Xây dựng', icon: 'hardhat'},
        {key: 'materials', label: 'Vật liệu xây dựng', icon: 'bricks'},
        {key: 'plastic', label: 'Nhựa', icon: 'bottle'}
      ]},
      {key: 'retail', label: 'Bán lẻ', icon: 'bag'},
      {key: 'auto', label: 'Ô tô - Xe máy', icon: 'car'},
      {key: 'power', label: 'Điện', icon: 'zap'},
      {key: 'oil', label: 'Dầu khí', icon: 'drop'},
      {label: 'Vận tải', icon: 'truck', children: [
        {key: 'port', label: 'Cảng & kho bãi', icon: 'anchor'},
        {key: 'shipping', label: 'Vận tải biển', icon: 'ship'},
        {key: 'aviation', label: 'Hàng không', icon: 'plane'}
      ]},
      {key: 'agri', label: 'Nông nghiệp', icon: 'sprout'},
      {key: 'rubber', label: 'Cao su', icon: 'leaf'},
      {key: 'textile', label: 'Dệt may', icon: 'shirt'},
      {label: 'Thủy sản', icon: 'fish', children: [
        {key: 'pangasius', label: 'Cá tra', icon: 'fish'},
        {key: 'shrimp', label: 'Tôm', icon: 'shrimp'}
      ]},
      {label: 'Hóa chất', icon: 'flask', children: [
        {key: 'fertilizer', label: 'Phân bón', icon: 'sack'},
        {key: 'chloralkali', label: 'Hóa chất', icon: 'atom'}
      ]},
      {label: 'Thực phẩm & đồ uống', icon: 'utensils', children: [
        {key: 'sugar', label: 'Đường', icon: 'cube'},
        {key: 'dairy', label: 'Sữa', icon: 'carton'},
        {key: 'beer', label: 'Bia', icon: 'beer'}
      ]},
      {key: 'livestock', label: 'Chăn nuôi', icon: 'pig'},
      {key: 'pharma', label: 'Dược & y tế', icon: 'pill'},
      {key: 'telecom', label: 'Viễn thông', icon: 'tower'}
    ]}
  ]
};
