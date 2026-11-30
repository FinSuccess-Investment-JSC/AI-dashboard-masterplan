"""Universe doanh nghiệp cho tab Tài chính ngành của dashboard Nông nghiệp (Nong-nghiep/, trồng trọt là trọng tâm).
Khoản mục BCTC dùng chung với Điện (scripts/power_fin_items.py, mã VNDirect finfo mẫu TT200).
Dùng bởi fetch_agri_financials.py và build_agri.py.

Nhóm theo công đoạn chuỗi giá trị (đề bài 30/11/2026). Nhóm trồng trọt bật mặc định; nhóm thuộc phạm vi rộng
Nông–lâm–thủy sản (chăn nuôi, thủy sản, gỗ) tắt mặc định và đã có dashboard riêng (Chăn nuôi, Cá tra, Tôm, Cao su, Đường).
Mã không có BCTC trên nguồn bị loại khi dựng (ghi trong checks.missing), không điền tay.
Loại trùng hợp nhất: PAN hợp nhất NSC, LTG? -> chưa đối chiếu báo cáo thường niên, để CONSOLIDATION rỗng và ghi rõ trên trang."""
from power_fin_items import ITEMS  # noqa: F401

GROUPS = [
    {'id': 'seed', 'label': 'Giống & vật tư', 'color': '#3f8f5a', 'default': True},
    {'id': 'rice', 'label': 'Lúa gạo', 'color': '#c98a00', 'default': True},
    {'id': 'sugar', 'label': 'Mía đường', 'color': '#861C52', 'default': True},
    {'id': 'rubber', 'label': 'Cao su', 'color': '#2a9fa3', 'default': True},
    {'id': 'fruit', 'label': 'Cây ăn trái & đa ngành', 'color': '#2938A8', 'default': True},
    {'id': 'food', 'label': 'Chế biến nông sản', 'color': '#5a6682', 'default': True},
    {'id': 'livestock', 'label': 'Chăn nuôi & thức ăn', 'color': '#b8801f', 'default': False},
    {'id': 'seafood', 'label': 'Thủy sản', 'color': '#8997D6', 'default': False},
    {'id': 'wood', 'label': 'Gỗ & lâm sản', 'color': '#3d4653', 'default': False},
]
COMPANIES = [
    {'ticker': 'NSC', 'group': 'seed', 'note': 'Giống cây trồng Trung ương: giống lúa, ngô, rau'},
    {'ticker': 'SSC', 'group': 'seed', 'note': 'Giống cây trồng Miền Nam: giống ngô, lúa, rau'},
    {'ticker': 'TAR', 'group': 'rice', 'note': 'Nông nghiệp CNC Trung An: lúa gạo ĐBSCL, xuất khẩu'},
    {'ticker': 'LTG', 'group': 'rice', 'note': 'Tập đoàn Lộc Trời: vật tư, giống, lúa gạo'},
    {'ticker': 'VSF', 'group': 'rice', 'note': 'Tổng công ty Lương thực miền Nam: thu mua, xay xát, xuất khẩu gạo'},
    {'ticker': 'SBT', 'group': 'sugar', 'note': 'Thành Thành Công – Biên Hòa: mía đường, năm tài chính kết thúc 30/6'},
    {'ticker': 'QNS', 'group': 'sugar', 'note': 'Đường Quảng Ngãi: đường, sữa đậu nành, bia'},
    {'ticker': 'LSS', 'group': 'sugar', 'note': 'Mía đường Lam Sơn (Thanh Hóa)'},
    {'ticker': 'SLS', 'group': 'sugar', 'note': 'Mía đường Sơn La'},
    {'ticker': 'GVR', 'group': 'rubber', 'note': 'Tập đoàn Công nghiệp Cao su: mủ, gỗ, KCN (hợp nhất)'},
    {'ticker': 'PHR', 'group': 'rubber', 'note': 'Cao su Phước Hòa: mủ, đền bù đất, KCN'},
    {'ticker': 'DPR', 'group': 'rubber', 'note': 'Cao su Đồng Phú: mủ, KCN'},
    {'ticker': 'TRC', 'group': 'rubber', 'note': 'Cao su Tây Ninh: mủ, vườn cây Campuchia'},
    {'ticker': 'HAG', 'group': 'fruit', 'note': 'Hoàng Anh Gia Lai: chuối, sầu riêng, heo'},
    {'ticker': 'HNG', 'group': 'fruit', 'note': 'Nông nghiệp Quốc tế HAGL: cây ăn trái'},
    {'ticker': 'PAN', 'group': 'food', 'note': 'PAN Group: giống, thực phẩm, nông sản (hợp nhất)'},
    {'ticker': 'CAP', 'group': 'food', 'note': 'Lâm nông sản Yên Bái: chế biến nông lâm sản'},
    {'ticker': 'DBC', 'group': 'livestock', 'note': 'Dabaco: thức ăn, giống, heo'},
    {'ticker': 'BAF', 'group': 'livestock', 'note': 'BAF: chăn nuôi heo khép kín'},
    {'ticker': 'MML', 'group': 'livestock', 'note': 'Masan MEATLife: chăn nuôi, chế biến thịt'},
    {'ticker': 'VHC', 'group': 'seafood', 'note': 'Vĩnh Hoàn: cá tra'},
    {'ticker': 'ANV', 'group': 'seafood', 'note': 'Nam Việt: cá tra'},
    {'ticker': 'FMC', 'group': 'seafood', 'note': 'Sao Ta: tôm'},
    {'ticker': 'MPC', 'group': 'seafood', 'note': 'Minh Phú: tôm'},
    {'ticker': 'PTB', 'group': 'wood', 'note': 'Phú Tài: gỗ, đá, ô tô (gỗ là một phân khúc)'},
]
TICKERS = [c['ticker'] for c in COMPANIES]
CONSOLIDATION = []
ASSOCIATES = []
