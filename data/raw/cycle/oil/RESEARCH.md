# Chu kỳ ngành Dầu khí (key `oil`, trang Dau-khi) — nghiên cứu + dữ liệu (10/12/2026)

## 1. Chuỗi kinh tế
Giá dầu/khí thế giới (cung-cầu OPEC+, tồn kho, địa chính trị) → (a) capex thượng nguồn: số giàn, giá thuê giàn, khối lượng việc → doanh thu dịch vụ khoan/kỹ thuật PVD, PVS, PVB (trễ 1-3 quý, vì hợp đồng giàn ký nhiều tháng, ngân sách E&P chốt theo giá dầu bình quân năm trước); (b) giá bán khí/condensate/LPG của GAS (công thức gắn FO/Brent, trễ 1-3 tháng), sản lượng khí nội địa suy giảm cấu trúc (6,4 → 5,9 tỷ m3/năm) bù bằng LNG nhập (giá cao hơn); (c) lọc dầu BSR (Dung Quất, 148→171 nghìn thùng/ngày): biên = crack Singapore − phần bù crude + lãi/lỗ tồn kho (giá dầu tăng = lãi tồn kho, giảm = lỗ) — biến động mạnh nhất; (d) phân phối PLX, OIL: sản lượng bán ra ổn định (tăng theo GDP, vận tải), biên bị khống chế bởi giá cơ sở + chi phí Quỹ BOG/thuế môi trường; trễ giá bán lẻ 7-10 ngày tạo lãi/lỗ tồn kho ngắn hạn; (e) vận tải dầu khí PVT, PVP: giá cước tanker/LPG, hợp đồng dài hạn.
Ai trả tiền: nhà điều hành mỏ (PVEP, JV nước ngoài) cho dịch vụ; EVN/nhà máy phân bón/hộ công nghiệp cho khí; người tiêu dùng/vận tải cho xăng dầu. Sản lượng nội địa là biến số CẤU TRÚC giảm (dầu 16,9 → 8,1 triệu tấn 2015-2025), không phải chu kỳ.
Chuỗi logic: giá dầu/khí & cung cầu toàn cầu → rig count/capex E&P, crack, giá khí → khối lượng/ASP/giá vốn → biên (lãi tồn kho, crack) → LNST quý → dòng tiền/cổ tức → cổ phiếu. Cổ phiếu dầu khí VN thường chạy TRƯỚC LNST 1-2 quý, đi theo giá dầu và kỳ vọng capex (PVD/PVS phản ứng với giá dầu + tin dự án Lô B, Block 06.1, Sao Vàng-Đại Nguyệt, Nam Du-U Minh), còn BSR/PLX đồng pha với biến động giá dầu (hiệu ứng tồn kho). Chu kỳ kinh doanh (rig/capex, 2-4 năm) khác chu kỳ lợi nhuận (crack + tồn kho, 4-8 quý) khác chu kỳ cổ phiếu (kỳ vọng, sớm hơn).

## 2. Chuỗi dữ liệu thu được (`series/*.json`, 13 chuỗi, tất cả từ file trong repo, chưa gọi WiData mới)
| id | vai trò / chiều | tần suất, phủ | nguồn | lag | status |
|---|---|---|---|---|---|
| brent_usd | LEADING +, yoy3m | M 2015-01→2026-11 | WB Pink Sheet | 3 ngày | actual |
| dubai_usd | coincident +, level | M 2015-01→2026-11 | WB Pink Sheet | 3 | actual |
| sg_crack_usd (composite) | coincident +, level | M 2015-01→2026-11 | KNOC Opinet (TB ngày) | 1 | actual |
| us_oil_rigs | LEADING +, yoy | M 2015-01→2026-10 | Baker Hughes/EIA | 5 | proxy |
| vn_crude_output | coincident +, yoy3m | M 2015-07→2026-11 | NSO | 6 | actual (tháng cuối ước tính, est=true) |
| vn_gas_output | coincident + | M 2015-07→2026-11 | NSO | 6 | actual (idem) |
| vn_fuel_output | coincident + | M 2019-01→2026-11 | NSO | 6 | actual (idem) |
| vn_crude_imports | coincident + | M 2019-01→2026-11 | Hải quan | 9 | actual |
| vn_fuel_imports | coincident ± | M 2019-01→2026-11 | Hải quan | 9 | actual |
| vn_fuel_net_supply (composite) | coincident + | M, chỉ 12 tháng 2024-08→2026-11 | NSO+Hải quan | 9 | partial (quá thưa, không dùng làm chỉ báo điều khiển) |
| lng_japan_usd | lagging +, yoy3m | M 2015-01→2026-11 | WB Pink Sheet | 3 | actual |
| ttf_usd | coincident + | M 2015-01→2026-11 | WB Pink Sheet | 3 | actual |
| pgv_domestic_gas_price | lagging + | M 2018-05→2026-10 (thiếu 3 tháng) | EVNGENCO3 bản tin | 16 | partial |
Tái lập: `python data/raw/cycle/oil/extract_series.py` (idempotent, đọc file repo). Xác nhận lợi nhuận quý: `data/oil-financials.json` (2018Q1→2026Q3, 12 mã VNDirect, có nhóm sẵn).

## 3. Đề xuất chỉ báo điều khiển pha (op)
Op = composite hai thành phần chuẩn hóa: (1) **brent_usd yoy3m** (hướng thay đổi d dẫn) và (2) **us_oil_rigs yoy** làm xác nhận capex; ghép sg_crack_usd riêng cho view hạ nguồn. Lý do: giá dầu là biến dẫn dắt duy nhất có độ phủ đầy đủ và công bố sớm nhất (3 ngày); rig count là kênh sang capex dịch vụ. Sản lượng nội địa KHÔNG làm op (xu hướng giảm cấu trúc, ít biến thiên theo chu kỳ). Kiểm sơ bộ (tương quan doanh thu YoY theo quý, n≈30, chưa hiệu chỉnh HAC): BSR~Brent lag0 0,86; PLX~Brent 0,80; GAS~Brent 0,57 (lag 0, giá chuyển ngay); PVD~rig lag1-2Q 0,33, PVD~Brent lag2Q 0,25; PVS không tương quan ổn định (-0,44 đồng thời, do dự án EPC/FSO ghi nhận theo tiến độ) → yếu, cần lag riêng; PVT~crack lag0-1Q 0,4.

## 4. Phân ngành + mã (data/oil-financials.json)
Chỉ upstream có đủ 3 mã: PVS, PVD, PVB. Gas (GAS, CNG), vận tải (PVT, PVP), phân phối (PLX, OIL), lọc dầu (BSR), khác (PLC, PET) <3 mã. Đề xuất 3 view: **Toàn ngành** (12 mã); **Dịch vụ thượng nguồn** (PVS, PVD, PVB; op=rig+Brent); **Lọc hóa & phân phối** (BSR, PLX, OIL, PLC, PET = 5 mã; op=Brent + crack). GAS/CNG/PVT/PVP chỉ ở view Toàn ngành. Chưa có PVC/PVE/PGS... trong dữ liệu tài chính; thêm cần chạy lại fetch_oil_financials. Chế độ: **cycle** (hàng hóa, pha rõ), không momentum.

## 5. Lỗ hổng / blocker
- Giá thuê giàn (day rate) và hiệu suất giàn của PVD chỉ có 2 điểm rời rạc (88.000 USD/ngày không kỳ; 91% Q3/2026) trong data/oil/manual.json; chưa có chuỗi → không đưa vào. Cần báo cáo PVD hàng quý hoặc Fearnley/Westwood (không công khai).
- Rig count quốc tế/châu Á (Baker Hughes international, Offshore Jack-up Asia) không thu được công khai; dùng Mỹ là proxy.
- Capex upstream PVN/PVEP, tiến độ dự án: chỉ có dạng sự kiện (data/oil-projects/projects.json, data/oil/evidence.json), chưa thành chuỗi số.
- Tồn kho dầu toàn cầu/cân bằng cung-cầu STEO chỉ từ 2022-01 (oil-crude.json) → chưa đưa vào; JODI (oil-jodi.json) có tồn kho theo nước từ 2015 nếu cần (chưa chuẩn hóa).
- vn_fuel_net_supply chỉ 12 tháng; chuỗi giá bán lẻ Petrolimex theo kỳ điều hành chưa chuẩn hóa (data/fuel-tracker.json retail, scripts/petrolimex_prices.py) — chỉ báo hữu ích cho PLX.
- Báo cáo tài chính chỉ từ 2018Q1 → backtest <32 quý, ~1 chu kỳ lớn (2020 sập, 2022 sốc, 2026 sốc); verdict nhiều khả năng "insufficient"; nên backtest cổ phiếu theo ngày bằng giá (từ 2015) thay vì quý.
- Số liệu 2026 trong repo (Brent 125 USD tháng 10/2026, 95,3 tháng 11) có sốc rất lớn: kiểm outlier trước khi dựng pha; không có dữ liệu sai rõ nhưng cần ghi chú sự kiện (Hormuz/geo-eia.json).

## 6. Câu hỏi phương pháp
1. Lag chỉ báo dẫn dắt riêng từng nhóm (PVD 1-2Q; BSR/PLX 0Q; GAS 0-1Q) hay một lag chung?
2. BSR/PLX: lãi tồn kho là hiệu ứng thay đổi Brent (đạo hàm), nên op cho view hạ nguồn dùng yoy3m của Brent hay chênh Brent hiện tại so với TB 2 tháng trước?
3. Tháng cuối của NSO là ước tính (flag est=true): builder nên loại khỏi tính pha hay giữ với cảnh báo?

## 7. Quyết định (agent cấu hình, 10/12/2026) - scripts/cycle_configs/oil.py
- Chế độ `cycle`, phase: yoy3m, lag 1, confirm 3 (confirm 2 cho 23 sự kiện rung lắc quanh Brent; confirm 3 còn 17), band_g 5%, band_d 3 điểm.
- Op: view Toàn ngành và Lọc hóa & phân phối = Brent (WB Pink Sheet); view Thượng nguồn = số giàn khoan dầu Mỹ (proxy, ghi rõ). Không ghép hai chuỗi thành một chỉ số tổng hợp vì không có công thức chuẩn hóa tái lập được và khác định nghĩa. Sản lượng nội địa KHÔNG làm op (giảm cấu trúc).
- 7 chỉ báo: brent_usd, us_oil_rigs, sg_crack (diff3m), vn_crude_output, vn_fuel_output, lng_japan, pgv_gas_price. Nhãn role chỉ là giả thuyết; kiểm định lag chọn lag riêng. Bỏ: dubai (trùng Brent), ttf, vn_crude_imports, vn_fuel_imports, vn_fuel_net_supply (12 tháng).
- Ngoại lệ: Covid (3-6/2020) và cú sốc 2026 (Brent 103,7 -> 120,4 -> 125 -> 95,3; Brent - Dubai nới 12-28 USD trong khi mức thường dưới 5) gắn cờ ở chuỗi và chú thích, không xóa, không nội suy. Tháng cuối NSO (est) giữ, gắn cờ ước tính.
- Phân ngành: Toàn ngành 12 mã (9 mã BCTC sau loại CNG/PVP/PLC trùng công ty mẹ), Dịch vụ thượng nguồn PVS/PVD/PVB, Lọc hóa & phân phối BSR/PLX/OIL/PLC/PET (PLC gộp trong PLX).
- Kết quả kiểm định (39 cặp, n 23-31 quý): 7 supported, 32 weak. Brent đồng pha (lag 0) với doanh thu hạ nguồn, KHÔNG dẫn dắt. Doanh thu theo giá nên tương quan cao là hiển nhiên, LNST/biên yếu. Thượng nguồn: không chỉ báo nào đạt. Sản lượng dầu thô "supported" với doanh thu/LNST toàn ngành là tương quan chung xu hướng, không nên diễn giải nhân quả.
- Backtest: engine dùng giá ngày từ 2016 (phase_backtest); toàn bộ ô weak hoặc insufficient (thượng nguồn thiếu số tập độc lập), không có ô nào supported/investable.
