# Cảng biển — nghiên cứu chu kỳ và dữ liệu (scout 10/12/2026)

## Chuỗi kinh tế
Thương mại/FDI/sản xuất xuất khẩu -> khối lượng container và hàng rời qua cảng (volume) -> ASP: giá dịch vụ bốc xếp (khung giá VPA, điều chỉnh theo nấc, ít co giãn) + công suất mới (Lạch Huyện, Cái Mép, Gemalink) -> biên gộp (khấu hao cố định lớn nên đòn bẩy hoạt động cao: volume +10% làm lợi nhuận tăng nhanh hơn doanh thu) -> LNST (cộng lãi liên doanh, vốn hóa lãi vay) -> dòng tiền (capex cảng nước sâu, nợ vay) -> cổ phiếu.
Ai trả tiền: hãng tàu (phí xếp dỡ/THC), chủ hàng (lưu bãi). Tiền kiếm từ phí bốc xếp theo TEU/tấn + lưu kho bãi + logistics.
Biến đổi TRƯỚC doanh thu: kim ngạch XNK và đơn hàng xuất khẩu (dẫn 0-2 tháng), cước container/số chuyến (dẫn 0-1 tháng); đồng thời với doanh thu: sản lượng cảng (NSO/PortWatch). Cổ phiếu thường đi trước sản lượng nếu kỳ vọng công suất mới/tăng giá phí, nên chu kỳ kinh doanh (volume) khác chu kỳ lợi nhuận (còn phụ thuộc công suất mới, giá phí, lãi liên doanh, một lần) và chu kỳ giá cổ phiếu (P/E theo kỳ vọng).
Cấu trúc: tăng trưởng dài hạn bởi FDI/container hóa nên volume ít khi giảm sâu (chỉ 2020, 2023); biên động đến từ biến động tăng trưởng, không phải suy giảm tuyệt đối.

## Chỉ báo đề xuất (data/raw/cycle/port/series/*.json)
| id | vai trò | chiều | trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| customs_trade_total (customs_exports, customs_imports) | leading | + | ~7 ngày | Hải quan/NSO (repo) | 2019-01..2026-11 (imports từ 2015-01) | actual |
| nso_overseas_freight | coincident | + | ~5 ngày | NSO (repo) | 2018-05..2026-11 | actual |
| nso_sea_freight | coincident | + | ~5 ngày | NSO | 2018-05..2026-11 | actual |
| portwatch_vn_container_total (= exp+imp, formula) | coincident | + | ~10 ngày | IMF PortWatch (AIS ước tính) | 2019-01..2026-10 | proxy |
| portwatch_{haiphong,caimep,saigon}_container_tonnes/_calls | coincident | + | ~10 ngày | PortWatch | 2023-01..2026-11 (47 tháng đủ ngày) | proxy, ngắn |
| portauth_haiphong (hcm: level shift 08/2025, loại khỏi op) | coincident | + | ~10 ngày | bảng user, CHƯA xác minh, đơn vị chưa rõ | 2023-12..2026-11 | partial |
| nso_ppi_handling / nso_ppi_sea | coincident | + | ~6 ngày | NSO (đã là YoY) | 2019Q2..2026Q3 | actual, quý |
| drewry_wci_composite, fbx_global | leading | + | 0 | Drewry/Freightos | chỉ 2026-08..12 / 2026-11..12 | partial, KHÔNG đủ chu kỳ |
| bdi_sparse | leading (yếu) | + | 1 | CNBC | mẫu thưa theo quý | partial |
| fin_port7_revenue/gross/npat/gross_margin | lagging (xác nhận LN) | + | 30 ngày | VNDirect finfo | 2018Q1..2026Q3 (34 quý, 7 mã) | actual |
| fin_hah_revenue/npat | lagging (nhóm vận tải) | + | 30 ngày | VNDirect | 2018Q1..2026Q3 | actual |

## Chỉ báo điều khiển pha (op) đề xuất
Chuỗi vận hành tháng: nso_overseas_freight (hàng ngoài nước ~ container/hàng rời quốc tế qua cảng; 2018-05..2026-11 đủ dài, số chính thức) -> g = tăng trưởng 3 tháng so cùng kỳ, d = đổi g. Chuỗi phụ cho điều kiện xác nhận: customs_trade_total (dẫn) và portwatch_vn_container_total (container thuần, proxy). Khuyến nghị op = nso_overseas_freight, leading = customs_trade_total, xác nhận LN = fin_port7_*. Vì PortWatch là AIS ước tính, không nên làm op chính.

## Phân ngành và mã
Mã (data/port-financials.json): cảng GMD, PHP, SGP, VSC, CDN, DVP, PDN; vận tải HAH; hàng không SCS, SGN; logistics TCL, STG.
Đề xuất MỘT view "Cảng biển" cốt lõi = 7 mã cảng (GMD, PHP, SGP, VSC, CDN, DVP, PDN). Không tách cảng cửa ngõ vs khu vực: khu vực chỉ CDN, PDN (2 mã <3). HAH, SCS, SGN, TCL, STG là nhóm khác mô hình (tàu, hàng không, kho) — nếu cần chỉ làm view mở rộng, HAH+logistics chưa đủ ≥3 mã/nhóm trong shipping. GMD/VSC có logistics, SGP/GMD có liên doanh nên LNST không thuần cảng.

## Chế độ
Đề xuất `cycle` nhưng với biên độ thấp (volume tăng cấu trúc); pha Suy giảm hiếm (2020, 2023). Nếu backtest cho thấy ít hơn 3 chu kỳ độc lập -> phương án dự phòng `momentum`. Ghi `mode_reason` nêu rõ.

## Lỗ hổng và blocker
1. Không có sản lượng container (TEU) theo cảng/VPA chính thức dài hạn trong repo. VPA/Cục Hàng hải công bố nhưng chưa tải; bảng Cảng vụ trong repo chưa xác minh, đơn vị trống, chỉ từ 12/2023, HCM có level shift (không dùng làm op).
2. Cước WCI/FBX chỉ vài tháng (trang chỉ hiện giá trị hiện tại); lịch sử Drewry/FBX 2015+ không có nguồn công khai tự động, chưa lấy. Cần Wi hoặc nguồn trả phí nếu muốn leading dài hạn.
3. PortWatch là ước tính AIS (proxy), tháng 11/2026 toàn quốc chưa có trong series quốc gia (đến 10/2026); chuỗi theo cảng đủ tới 11/2026 nhưng chỉ từ 2023.
4. BDI chỉ mẫu thưa; PPI dịch vụ NSO quý.
5. Sản lượng theo công ty (GMD Q1/2026 >1,23 triệu TEU...) chỉ có rời rạc trong data/port/manual.json (không thành chuỗi).
6. Chưa chạy WiData MCP (tiết kiệm token); nếu cần sản lượng TEU theo cảng/quý hoặc WCI dài hạn thì thử wi_capture.

## Câu hỏi phương pháp
- Ước lượng độ trễ: sản lượng -> doanh thu quý (0-1 quý) và biên -> LNST; cần test lag 0-6 tháng cho customs -> nso_overseas_freight (dự kiến 0-2).
- Nhóm 7 mã không đồng nhất (phụ thuộc công suất mới: Lạch Huyện 2020, Gemalink 2022) -> nên kiểm định trên doanh thu, đừng ép LNST (một lần, lãi liên doanh).
- PPI bốc xếp là YoY sẵn; dùng transform `level`.

## Quyết định (agent cấu hình, 10/12/2026)
- op = tổng kim ngạch XNK (customs_trade_total, yoy3m, lag 1, xác nhận 3 kỳ, 2019-01..2026-11). Lý do: kiểm định thật cho thấy kim ngạch XNK tương quan doanh thu 7 mã cảng r ~0,83 (supported, lag 0), còn nso_overseas_freight gần như không tương quan (r ~0,08, weak) nên chỉ là chỉ báo, không gán pha. Chuỗi XNK ngắn hơn (từ 2019-01) nên pha bắt đầu 2020.
- Nhãn "leading" của customs chỉ là giả thuyết: lag chọn được 0-1 tháng nên thực tế đồng pha. LNST và biên gộp: weak/không đủ bằng chứng.
- Một view (7 mã cảng, mode cycle); không tách phân ngành (khu vực chỉ 2 mã). Không dùng: WCI/FBX, BDI, Cảng vụ, PPI quý. Tháng 2025-01 thiếu ở tổng XNK (để trống, không nội suy).
- Research: pha Suy giảm 3 episode, Phục hồi 2 episode (insufficient); Mở rộng/Giảm tốc weak; chế độ up/down insufficient. Không có kết luận đầu tư.
