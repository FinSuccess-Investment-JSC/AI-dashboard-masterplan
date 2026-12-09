# Vận tải biển — nghiên cứu chu kỳ (scout 10/12/2026)

## 1. Bản chất chu kỳ
- Kiếm tiền: cho thuê tàu định hạn (time charter, doanh thu ổn định, nặng ở PVT/VTO/VIP/PVP/GSP) và chạy chuyến/spot (VOS, VNA, một phần PVT; HAH container nội Á + cho thuê tàu).
- Người trả tiền: chủ hàng (dầu khí, than, quặng, nông sản, container xuất nhập khẩu), hãng tàu/trader thuê tàu.
- Chuỗi logic: tăng trưởng thương mại/nhu cầu hàng hóa + ton-mile (hành trình dài hơn: Hormuz, Mũi Hảo Vọng, Suez) → cước spot (BDI/BDTI/BCTI) và giá thuê định hạn (TC 1 năm) → doanh thu/biên (giá cước trừ nhiên liệu, khấu hao, lãi vay) → LNST → dòng tiền → cổ phiếu. Cung (đội tàu, orderbook, phá dỡ) quyết định độ nhạy giá cước với cầu; cước đổi trước doanh thu quý 0–1 quý, và giá cổ phiếu thường đi trước lợi nhuận.
- Phân biệt: chu kỳ kinh doanh = cước/ton-mile; chu kỳ lợi nhuận = LN gộp quý (độ trễ hợp đồng định hạn, tàu sở hữu/thuê, bán tàu); chu kỳ giá cổ phiếu = kỳ vọng cước + định giá (P/B ngành 185).
- Bối cảnh 2026: PortWatch cho thấy trọng tải tàu dầu qua Hormuz sụp từ ~46–57 tr DWT/tháng (đầu 2026) xuống <1 tr DWT từ 03/2026; BDTI 5.204, TC 1 năm VLCC 175 nghìn USD/ngày (Fearnleys), Brent ~99–120. Đây là cú sốc cung hành trình, không phải chu kỳ thông thường: cần ghi rõ trong UI.

## 2. Chuỗi thu được (data/raw/cycle/ship/series/*.json, 52 file)
| id | vai trò | chiều | độ trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| bdi, bci, bpi, bsi | coincident | + | 0 | Baltic qua East Money (ngày) | 2015-01 → 12/2026 | actual |
| bdti, bcti | coincident | + | 0 | Baltic qua East Money (ngày) | 2015-01 → 12/2026 | actual |
| pw_malacca_drybulk_dwt, pw_malacca_tanker_dwt, pw_hormuz_tanker_dwt | coincident | + | ~7 ngày | IMF PortWatch (AIS) | 2019-01 → 2026-11 | actual |
| pw_cape_cargo_dwt (+), pw_suez_cargo_dwt (−) | leading (ton-mile) | ± | ~7 ngày | PortWatch | 2019-01 → 2026-11 | actual |
| vn_sea_freight, vn_overseas_freight | coincident | + | ~6 ngày | NSO | 2018-05 → 2026-11 | actual |
| vn_exports, vn_imports | leading | + | ~10 ngày | Hải quan/NSO | 2019-01 (NK 2015-01) → 2026-11 | actual |
| vn_ppi_sea_yoy | coincident | + | ~6 ngày | NSO (quý, đã là YoY) | 2019Q2 → 2026Q3 | actual |
| brent_monthly | leading | ± | 1 | EIA | 2016-01 → 2026-11 | actual |
| gscpi | leading (container) | + | ~5 ngày | NY Fed | 2015-01 → 2026-11 | actual |
| pw_vn_{container,drybulk,tanker}_{exp,imp} | coincident | + | ~10 ngày | PortWatch qua Wi | 2019-01 → 2026-10 | actual |
| fearn_* (TC 1 năm, giá tàu cũ/đóng mới, VLCC sẵn sàng/fixtures) | leading/lagging | + | ~3 ngày | Fearnleys | 2024-01 → 12/2026 (~36 điểm) | partial |
| drybulk_orderbook_fleet_pct | leading | − | ~9 ngày | Breakwave | 2 điểm (11/2025, 11/2026) | partial |
| wci_composite, fbx_global | coincident | + | 0 | Drewry, Freightos | 16 tuần / 21 ảnh chụp | partial |
| fin_{tanker,bulk,container,all}_{revenue,gross,npat_parent} | lagging (xác nhận) | + | ~30 ngày (ước lượng) | VNDirect finfo | 2018Q1 → 2026Q3 | actual |

Collector tái lập: `data/raw/cycle/ship/collect_ship_series.py` (idempotent; lỗi mạng giữ file cũ).

## 3. Chỉ báo điều khiển pha (op) đề xuất
- Nhóm tanker: bdti + bcti (trung bình tháng, YoY 3 tháng); phụ trợ Hormuz/Malacca tanker. Kiểm tra sơ bộ (YoY quý, 31 quý): bcti→LN gộp tanker r≈0,55 (lag 0 và 1), bdti r≈0,51.
- Nhóm hàng rời: bsi hoặc bdi (YoY 3 tháng). Sơ bộ: bsi→LN gộp bulk r≈0,78–0,79 (n=21), bdi r≈0,66–0,72; doanh thu bulk lag 1 quý r≈0,45–0,49. Chỉ 2 mã nên chỉ có giá trị minh họa.
- Container (HAH): bdi/gscpi/ PortWatch container VN; bsi→LN gộp HAH lag 1 r≈0,63, nhưng 1 mã, không đủ để làm nhóm.
- Cầu nội địa: vn_overseas_freight (tháng) và vn_imports/exports là chỉ báo dẫn/đồng thời phụ; xác nhận bằng fin_*_gross.

## 4. Phân ngành và mã (data/ship-financials.json)
- tanker: PVT, VTO, VIP, PVP, GSP (5 mã, đủ). PVT hợp nhất PVP (consolidation); tổng nhóm đã loại PVP; GSP cần đối chiếu có bị PVT hợp nhất không.
- bulk: VOS, VNA (2 mã, VNA thiếu 1 quý) — dưới ngưỡng ≥3 mã.
- container: HAH (1 mã) — dưới ngưỡng.
- Đề xuất: một view "Toàn ngành" (8 mã) + view "Tàu dầu" (5 mã); bulk/container chỉ hiển thị chỉ báo tham chiếu, không backtest riêng. Mode: `cycle` (cước biến động mạnh, mean-revert).

## 5. Lỗ hổng / blocker
- Container: không có SCFI/CCFI, WCI/FBX chỉ 16 tuần/21 ảnh chụp (Wi không có SCFI; FRED và Drewry không truy cập được từ máy này).
- TC 1 năm/giá tàu Fearnleys chỉ từ 01/2024; Compass (BDTI/BCTI/MR) 2026 ít điểm — không đủ kiểm định thống kê.
- Orderbook/đội tàu: chỉ 2 điểm hàng rời; không có tanker/container lịch sử miễn phí; không có phá dỡ.
- Ngày công bố BCTC quý chỉ là ước lượng (cuối quý + 30 ngày). Chưa có BHSI.
- PortWatch bị hiệu chỉnh hồi tố; Hormuz sụp từ 03/2026 làm chuỗi tanker bất thường (cần xử lý outlier/regime).
- Số quý hợp lệ ~31–35: kiểm định cần HAC và p hiệu chỉnh; nhiều khả năng "chưa đủ bằng chứng" cho bulk/container.

## 6. Câu hỏi phương pháp
- Xử lý cú sốc Hormuz 2026 (chuỗi cước/ton-mile ngoại lệ) khi tính pha: giữ nguyên hay cờ regime?
- Nhóm tanker gồm PVT hỗn hợp (FSO/FPSO, hàng rời) — có nên loại PVT khỏi nhóm thuần cước spot?
- Chỉ báo giá cước (spot) so với doanh thu định hạn lệch pha: dùng TC 1 năm (ngắn) hay chấp nhận độ trễ 1–2 quý?

## 7. Quyết định (agent cấu hình, 10/12/2026)
- Mode `cycle` (cước hồi về trung bình, lợi nhuận đổi dấu nhiều lần). Phân ngành: view Toàn ngành (8 mã, op = BDI) + Tàu dầu (PVT, VTO, VIP, GSP; PVP bị loại khỏi tổng hợp BCTC vì hợp nhất vào PVT). Hàng rời (VOS, VNA) và container (HAH) dưới 3 mã: không view/backtest riêng.
- Op tàu dầu = BDTI + BCTI (trung bình tháng) -> YoY 3 tháng; op Toàn ngành = BDI. Pha: lag 1, confirm 3, band_g 5%, band_d 3%.
- Hormuz từ 03/2026: gắn cờ regime trên op/chỉ báo tàu dầu và PortWatch Hormuz; giữ số thật, không loại, không nội suy.
- Chỉ báo (8): bdti, bcti, bdi, bsi, pw_hormuz_tanker, vn_overseas_freight, vn_imports, gscpi. Nhãn vai trò là giả thuyết; lag riêng chọn trong 0-4 tháng, do builder kiểm định quyết định. Không dùng Fearnleys/WCI/FBX/orderbook (quá ngắn).
- Ngày công bố BCTC chỉ là ước lượng/hạn quy định; kết quả A/B dựa trên đó.
- Kết quả: Toàn ngành pha hiện tại Giảm tốc (11/2026), Tàu dầu Mở rộng (11/2026, YoY 3 tháng +319%, do cú sốc Hormuz). Validation: nhiều cặp "weak"; một số cặp gm_chg "supported" (bdi, bsi, vn_imports, gscpi) cần thận trọng vì biên gộp tổng hợp 8 mã nhiễu và n nhỏ (29-31 quý).
