# Nông nghiệp: nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Doanh nghiệp nông nghiệp niêm yết rất không đồng nhất: giống/vật tư (NSC, SSC; bán cho nông dân, phụ thuộc diện tích-vụ mùa-giá nông sản), lúa gạo (TAR, VSF, LTG; thương mại/xuất khẩu gạo, biên mỏng, bám giá gạo FOB và hợp đồng G2G), cây ăn trái & đa ngành (HAG: chuối/sầu riêng/bò; HNG: heo, lúa, sầu riêng), chế biến (PAN, CAP). Ai trả tiền: nông dân (giống/phân), nhà nhập khẩu (gạo, trái cây, cà phê), người tiêu dùng nội địa. Driver: thời tiết (ENSO) + giá nông sản thế giới + cầu Trung Quốc/Philippines/Indonesia + chi phí đầu vào (phân, xăng dầu) -> sản lượng x giá (ASP) -> biên gộp -> LNST (trễ 1-2 quý: tồn kho, chu kỳ vụ, G2G) -> cổ phiếu (đi trước theo kỳ vọng giá gạo/cà phê, tái cơ cấu nợ HAG/HNG).
Nông nghiệp là ngành giá hàng hóa + thời tiết, chu kỳ gắn từng nông sản (gạo ~2-3 năm, cà phê/hồ tiêu/điều 3-5 năm), KHÔNG có một chu kỳ chung; lợi nhuận niêm yết còn bị chi phối bởi yếu tố riêng (nợ, đất, tái cơ cấu). Phân biệt: chu kỳ kinh doanh (giá+sản lượng nông sản), chu kỳ lợi nhuận (trễ vụ/tồn kho), chu kỳ cổ phiếu (hay đi theo câu chuyện doanh nghiệp).

## Chỉ báo đề xuất (series/<id>.json)
| id | vai trò | chiều | trễ ước | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| exp_agri_core_usd | coincident (op đề xuất) | + | 9 ngày | Hải quan (tổng 6 nhóm: gạo, cà phê, hồ tiêu, điều, chè, rau quả; có formula) | 2019-01..2026-11 (M) | actual (tháng cuối sơ bộ) |
| exp_{rice,coffee,pepper,cashew}_qty / _unitvalue | coincident (tách volume/ASP) | + | 9 | Hải quan | 2019-01..2026-11 | actual |
| exp_{rice,coffee,pepper,cashew,tea,fruit}_usd | coincident | + | 9 | Hải quan | 2019-01..2026-11 | actual |
| rice_th5_wb, rice_vn5_wb | leading (Thái dẫn VN) / coincident | + | 3 | WB Pink Sheet | 2015-01..2026-11 | actual |
| rice5_angiang | coincident (giá trong nước) | + | 30 | FAO FPMA | 2019-01..2026-11 | actual |
| coffee_robusta_wb | coincident | + | 3 | WB | 2015-01..2026-11 | actual |
| ffpi, ffpi_cereals | leading (giá lương thực toàn cầu) | + | 5 | FAO (CSV công khai) | 2015-01..2026-11 | actual |
| noaa_oni | leading yếu (3-9 tháng) | + (El Nino giảm cung, nâng giá) | 12 | NOAA CPC (chép từ fertilizer/) | 2015-01..2026-10 | actual |
| urea_wb, dap_wb, brent_wb | input cost | - | 3 | WB | 2015-01..2026-11 | actual (brent proxy) |
| fin_core_{revenue,gross,gm,npat} | lagging (xác nhận) | + | 40 | VNDirect finfo | 2019Q1..2026Q3 (27 quý; VSF thiếu 2019Q4-2020Q3) | actual |
Công thức composite: exp_agri_core_usd = tổng 6 nhóm xuất khẩu; fin_core_* = tổng 7 mã NSC, SSC, TAR, VSF, HAG, HNG, PAN (chỉ quý cả 7 có số). Script tái lập: data/raw/cycle/agri/extract_series.py (đọc data/agri-data.json + ffpi_raw.csv).

## Điều khiển pha (op) đề xuất
Tăng trưởng 3 tháng so cùng kỳ của exp_agri_core_usd (volume x ASP xuất khẩu nông sản), hoặc chỉ số chuẩn hóa trung bình yoy3m(exp_agri_core_usd, ffpi_cereals, rice_vn5_wb). Xác nhận: fin_core_npat/gm theo quý. Kiểm nhanh (tôi chạy thử): tương quan yoy xuất khẩu core theo quý với yoy doanh thu fin_core: r=0.14 (n=20, lag0), -0.51 (lag 2Q); với yoy LNST: 0.39 (n=13, lag0) -> bằng chứng yếu, nhiều khả năng validation "weak/insufficient".

## Phân ngành + mã (nguồn data/agri-data.json mục fin, 21 mã)
Nhóm trong repo: seed (NSC, SSC), rice (TAR, LTG, VSF), fruit (HAG, HNG), food (PAN, CAP); các nhóm sugar (SBT, QNS, LSS, SLS), rubber (GVR, PHR, DPR, TRC), livestock (DBC, BAF, MML), wood (PTB) ĐÃ có ngành riêng -> không đưa vào. Không nhóm nào đạt >=3 mã dữ liệu đủ: rice còn 2 mã tài chính dùng được (LTG dừng sau 2024Q1, VNDirect). Đề xuất: MỘT view "Nông sản cốt lõi" với 9 mã hiển thị (NSC, SSC, TAR, LTG, VSF, HAG, HNG, PAN, CAP); fin_excluded: LTG (dừng 2024Q1), CAP (thiếu 2023Q3, 2026Q3).
Chế độ đề xuất: `momentum` (hoặc `cycle` một view nhưng ghi rõ độ tin cậy thấp). Lý do: rổ không thuần nhất, không có chu kỳ chung, tương quan op->lợi nhuận yếu, chỉ 7-9 mã (HAG/HNG chi phối doanh thu).

## Lỗ hổng / blocker
- Hải quan chỉ có từ 2019-01 trong repo (chưa có 2015-2018); WB/FAO có từ 2015.
- Không có chuỗi sản lượng/diện tích hằng tháng của NSO (chỉ năm/vụ; không đưa vào, không đủ tần suất).
- USDA tồn kho gạo toàn cầu chỉ 3 niên vụ trong repo -> không dùng; đáng bổ sung tồn kho/sử dụng nếu cần (USDA PSD, hàng năm).
- LTG thiếu BCTC từ 2024Q2; HAG chuyển mô hình nhiều lần (giá trị lịch sử không so sánh được).
- Tháng cuối Hải quan là số sơ bộ; known = cuối tháng + 9 ngày là ước lượng.
## Câu hỏi phương pháp
Có chấp nhận chế độ momentum cho rổ này? Có đưa 7 mã chưa thanh khoản (TAR, VSF, NSC, SSC nhỏ) vào backtest thanh khoản? Giá gạo VN FOB (WB) trùng với giá phân tích trong ngành Phân bón (exp_rice_usd) nên cần tránh đếm trùng ở cấp xếp hạng.

## Quyết định (agent cấu hình, 10/12/2026)
- Chế độ `momentum` (đã được điều phối viên chấp nhận): rổ không thuần nhất, không có chu kỳ chung, tương quan xuất khẩu -> doanh thu rổ yếu. Không gán 4 pha; không có sự kiện A/B.
- Chuỗi động lượng (op) = yoy 3 tháng của `exp_agri_core_usd` (Hải quan, 6 nhóm), lag động lượng 3 tháng, ngưỡng d = 5 điểm %. Tháng Covid-19 (2020-03..06, 2021-07..10) gắn cờ, giữ số thật. Tháng cuối sơ bộ.
- Một view 9 mã (NSC, SSC, TAR, LTG, VSF, HAG, HNG, PAN, CAP). Tổng hợp BCTC 7 mã (NSC, SSC, TAR, VSF, HAG, HNG, PAN); LTG và CAP `fin_exclude` (mở rộng builder: khóa `fin_exclude` ở view). LTG đã hủy niêm yết (giá cuối 2026-08-24), nằm trong khối survivorship.
- 7 chỉ báo: exp_agri_core_usd, exp_rice_usd, exp_fruit_usd, rice_vn5_wb (đồng thời); ffpi_cereals, noaa_oni (giả thuyết dẫn dắt); urea_wb (chi phí, chỉ kiểm định với biên gộp). Nhãn vai trò chỉ là giả thuyết; kiểm định lag thật quyết định.
- rice_vn5_wb, exp_rice_usd, urea_wb trùng bộ chỉ báo Phân bón: không cộng điểm hai lần ở cấp xếp hạng chéo ngành.
- Mã kém thanh khoản (TAR, VSF, NSC, SSC) vẫn vào backtest theo chuẩn chung; rổ liquidity-adjusted chỉ còn 3-4 mã (HAG, HNG, PAN, đôi khi VSF) nên có giai đoạn "không đại diện".
- Chưa tải thêm dữ liệu: Hải quan 2015-2018 và tồn kho/sử dụng USDA PSD vẫn là lỗ hổng.
