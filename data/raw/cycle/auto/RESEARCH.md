# Ô tô - Xe máy — nghiên cứu chu kỳ và dữ liệu (scout 10/12/2026)

## Chuỗi kinh tế
Thu nhập hộ gia đình + tín dụng/lãi suất + chính sách thuế phí (lệ phí trước bạ, TTĐB, ưu đãi xe điện) -> cầu xe (doanh số đăng ký/giao khách) -> volume + ASP/mix (khuyến mãi, xe điện giá thấp, CBU vs CKD) -> biên gộp (đại lý mỏng 6-9%, nhà lắp ráp bị đòn bẩy hoạt động và tỷ giá, linh kiện nhập khẩu) -> LNST (cộng lãi vay tồn kho, liên doanh hạch toán vốn chủ) -> dòng tiền (tồn kho, phải thu/ trả hãng) -> cổ phiếu.
Ai trả tiền: hộ gia đình (đa số vay mua) và doanh nghiệp vận tải; đại lý ăn chênh lệch hãng/dịch vụ hậu mãi; nhà lắp ráp thuộc tập đoàn (Thaco, Toyota VN, Honda VN) hoặc liên doanh. Cầu mang tính chu kỳ tín dụng-chính sách rõ: kéo cầu trước/hụt sau mỗi đợt giảm lệ phí trước bạ (2020, 2021-12..2022-05, 2023-H2, 2024-09..11), doanh số rơi mạnh 2023 khi lãi suất cao và tăng cầu sau khi nới. Biến đổi TRƯỚC doanh thu: lãi suất/tăng trưởng tín dụng (dẫn 1-3 tháng), nhập khẩu CBU (dẫn 0-2 tháng), chính sách. Cổ phiếu thường đi trước doanh số theo kỳ vọng chính sách/lãi suất. Chu kỳ kinh doanh (volume) khác chu kỳ lợi nhuận (biên, tồn kho, một lần, VinFast chuyển phạm vi) khác chu kỳ giá cổ phiếu.
Thay đổi cấu trúc cần ghi: VinFast (thuần điện, ngoài VAMA) đã là ~40-45% thị trường từ 2025-26 (22,9 nghìn xe 2026-10 vs VAMA toàn thị trường 29,0 nghìn); doanh số VAMA một mình không còn là "thị trường". Xe máy ổn định, ít chu kỳ.

## Chỉ báo đề xuất (data/raw/cycle/auto/series/*.json)
| id | vai trò | chiều | trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| auto_vama_ckd (xe CKD lắp ráp, VAMA) | coincident | + | ~20 ngày | VAMA thư bìa + báo chí | 2014-02..2026-10, thiếu 2015-08,2017-10,2018-08,2019-04,2020-06,2023-02 | actual, nhất quán qua mốc 04/2025 |
| auto_vama_total (3 đoạn phạm vi) | coincident | + | ~20 ngày | VAMA | 2015-01..2026-10 (thiếu 2018-08) | partial: ĐỨT GÃY 2017-01 và 2025-04, không tính YoY xuyên |
| auto_car_output (NSO) | coincident | + | ~6 ngày | NSO | 2018-01..2026-11, đủ | actual, gồm VinFast/xe tải/xe khách |
| auto_car_import_usd (CBU) | leading | + | ~10 ngày | Hải quan qua Wi 92797 | 2018-01..2026-10 | actual |
| auto_retail_goods (bán lẻ hàng hóa) | coincident | + | ~6 ngày | NSO | 2018-01..2026-11 | actual, theo giá hiện hành |
| auto_deposit_rate_12m (proxy lãi vay) | leading | - | ~5 ngày | Wi (bảng 42) | 2024-06..2026-11 | proxy, quá ngắn |
| auto_credit_total | leading | + | ~30 ngày | NHNN/Wi | 2023-06..2026-09 (YoY từ 2024-06) | partial, ngắn |
| auto_regfee_cut (biến 0/1) | leading, sự kiện | + | 0 | NĐ 70/2020, 103/2021, 41/2023, 109/2024 | 2018-01..2026-10 | actual, 2025-26 chưa xác minh |
| auto_moto_output | coincident (xe máy) | + | ~6 ngày | NSO | 2018-01..2026-11 | actual |
| fin_dealer3_revenue/gross_margin/npat/inventory | lagging, xác nhận LN | + (tồn kho -) | 30 ngày | VNDirect finfo | 2019Q1..2026Q3 (31 quý) | actual; HAX đứt gãy phạm vi từ 2026Q2 |
| fin_tmt_revenue/npat, fin_vea_npat | lagging | + | 30 ngày | VNDirect | 2019Q1..2026Q3 | actual |

Kiểm nhanh (thô, không phải backtest chính thức; YoY theo quý, 2019+): tương quan với YoY doanh thu 3 đại lý cùng quý: auto_vama_ckd 0,88 (n=23), retail_goods 0,77 (n=27, nhiều khả năng do xu hướng chung), moto_output 0,55, car_import_usd 0,30, car_output 0,21; trễ 1 quý đều kém. Cần HAC và kiểm bội khi đưa vào validation.

## Chỉ báo điều khiển pha (op) đề xuất
op = auto_vama_ckd (g = YoY 3 tháng, d = đổi g): tương quan cao nhất với doanh thu đại lý, định nghĩa nhất quán dài hạn, có số gốc VAMA. Cần chấp nhận khuyết tháng đơn lẻ (6 tháng thiếu). Phương án dự phòng: auto_car_output (đủ, mới nhất 2026-11, gồm VinFast nhưng tương quan thấp). leading = auto_car_import_usd + auto_deposit_rate_12m + auto_regfee_cut (điều kiện chú thích, KHÔNG vào op). Xác nhận LN = fin_dealer3_* và fin_tmt_*. Vì VinFast ngoài VAMA, nêu rõ trên UI "op = xe lắp ráp CKD thành viên VAMA, không gồm VinFast".

## Phân ngành và mã
Mã trong data/auto-financials.json chỉ 5: HAX, SVC, CTF (đại lý), TMT (lắp ráp), VEA (sở hữu liên doanh). Chỉ nhóm đại lý đủ 3 mã. Đề xuất MỘT view "Ô tô" gồm 5 mã (đại lý là lõi; TMT và VEA ghi chú nhóm), không tách phân ngành. Cần kiểm thanh khoản backtest: HAX/CTF/TMT/SVC khả năng thấp; VEA (UPCoM, cổ phiếu Nhà nước nắm đa số) khả năng không khả thi đầu tư -> loại khỏi rổ khả thi nếu GTGD <1 tỷ. Chưa có mã phụ tùng/lốp trong bộ dữ liệu (DRC, CSM, SRC thuộc ngành Cao su; HTL, các mã phụ tùng khác chưa kiểm).

## Chế độ
Đề xuất `cycle` (chu kỳ tín dụng-chính sách rõ: 2020, 2022-23, 2024-25), nhưng bằng chứng backtest hạn chế (5 mã, 1-3 chu kỳ). Nếu `n chu kỳ độc lập` <3 hoặc thanh khoản không đạt -> "Chưa đủ bằng chứng", không tạo win rate; xe máy (không có mã niêm yết) chỉ làm chỉ báo phụ.

## Lỗ hổng và blocker
1. Không có chuỗi lãi suất cho vay mua xe/lãi suất tiêu dùng, chỉ có proxy huy động 12 tháng từ 2024-06 và lãi suất điều hành (đứng 4,5% từ 06/2023); FRED bị chặn trong phiên scout nên chưa lấy lịch sử dài. Cần wi_capture hoặc SBV.
2. Tăng trưởng tín dụng chỉ từ 2023-06 (YoY từ 2024-06); chưa có dư nợ cho vay mua ô tô/tiêu dùng.
3. VinFast (doanh số 2021-02..2026-10, 41 tháng, nhiều khoảng trống) và Hyundai Thành Công (76 tháng rời rạc) chỉ có báo chí, không đủ chuỗi liên tục; chưa có số đăng ký (Cục Đăng kiểm) theo tháng.
4. Tồn kho/ASP ngành, giá khuyến mãi: không có chuỗi công khai; chỉ tồn kho đại lý theo quý.
5. VAMA 11/2026 chưa công bố tới ngày scout (mới nhất 2026-10); không ghép NSO 2026-11 vào VAMA.
6. NK CBU: Wi (2018-01..2026-10) khác customs-monthly vài triệu USD ở một số tháng nên không ghép; số lượng chiếc chỉ 47 tháng rời rạc (báo chí).
7. Chưa xác minh đợt giảm lệ phí trước bạ 2025-26 (xe điện 0% là chính sách riêng) và các mốc TTĐB 2026; cần đối chiếu văn bản.
8. WiData MCP chưa dùng (tiết kiệm token); các số Wi đã có trong repo.

## Câu hỏi phương pháp
- Dùng quý (op CKD có khuyết) hay chuỗi tháng có điền khuyết "không nội suy"? Đề xuất yêu cầu ≥2/3 tháng có số cho g quý, nêu rõ trong data_quality.
- Biến chính sách 0/1: dùng như điều kiện loại nhiễu (làm mờ g trong tháng hết hạn) thay vì một chỉ báo trong validation.
- Đặt VinFast trong hay ngoài định nghĩa thị trường: hiện đề xuất ngoài, nhưng cần ghi lên UI.

## Quyết định (agent cấu hình 10/12/2026)
- op = auto_vama_ckd (YoY 3 tháng, lag 1, confirm 3, band_g 0,05, band_d 0,02); chế độ `cycle`. Dự phòng auto_car_output chỉ là cấu hình phụ (op `auto_car_output`, chưa gắn view).
- Không gồm VinFast (~40-45% thị trường 2025-26) và Hyundai Thành Công: ghi ở op.scope/op.note, meta.notes, CONFIG.notes.
- 6 tháng khuyết VAMA CKD (2015-08, 2017-10, 2018-08, 2019-04, 2020-06, 2023-02) để trống; builder bắt đủ 3 tháng nên g3 trống tại cửa sổ chứa tháng đó và cùng cửa sổ năm sau (không nội suy). Không dùng quy tắc "≥2/3 tháng".
- auto_vama_total chỉ dùng đoạn 2018-01..2025-03 (cùng phạm vi), dừng ở mốc 2025-04 (không YoY xuyên 2017-01/2025-04), cờ ở dòng 2025-03.
- Biến chính sách (auto_regfee_cut) KHÔNG là chỉ báo/op: chỉ gắn cờ rows[].flag trên op ở 21 tháng giảm lệ phí trước bạ + CONFIG.regime_flags (không loại khỏi backtest/validation).
- Chỉ báo: auto_vama_ckd, auto_vama_total, auto_car_output, auto_car_import_usd, auto_retail_goods, auto_moto_output, auto_credit_total, auto_deposit_rate_12m (role là giả thuyết; validation quyết). Lag 0-3 tháng.
- Một view `all` 5 mã HAX, SVC, CTF, TMT, VEA (không tách phân ngành, nhóm đại lý mới đủ 3 mã). HAX đứt gãy phạm vi từ 2026Q2 (ghi ở CONFIG.notes/regime_flags).
- Không tải thêm dữ liệu: các lỗ hổng 1-4, 6-7 của scout vẫn mở (lãi suất vay mua xe, dư nợ tiêu dùng, VinFast/HTC chuỗi, tồn kho/ASP).
